import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateRequest } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/supabase/database.types';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate via API key
    const auth = await authenticateRequest(request);
    if (!auth.success) {
      await logApiUsage(request, null, auth.statusCode || 401);
      return NextResponse.json(
        { error: auth.error },
        { status: auth.statusCode || 401, headers: corsHeaders }
      );
    }

    const userId = auth.userId!;
    const supabase = createAdminClient();

    const body = await request.json();
    const { workerId, taskId, message } = body;

    if (!workerId) {
      return NextResponse.json(
        { error: 'Missing required field: workerId' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Get worker
    const { data: workerData, error: workerError } = await supabase
      .from('workers')
      .select('*')
      .eq('user_id', userId)
      .eq('worker_id', workerId)
      .single();

    if (workerError || !workerData) {
      return NextResponse.json(
        { error: `Worker not found: ${workerId}` },
        { status: 404, headers: corsHeaders }
      );
    }

    const worker = workerData as Tables<'workers'>;
    const now = new Date().toISOString();
    const durationMs = Date.now() - new Date(worker.checked_in_at || now).getTime();

    // Determine tasks to abandon
    const taskIdsToAbandon: string[] = taskId ? [taskId] : (worker.task_ids || []);

    // Collect history entries to insert
    const historyEntries: TablesInsert<'work_history'>[] = [];

    // Process each task
    for (const tid of taskIdsToAbandon) {
      // Get task title
      const { data: taskData } = await supabase
        .from('tasks')
        .select('title')
        .eq('id', tid)
        .single();

      const taskTitle = (taskData as { title: string } | null)?.title || 'Unknown';

      // Remove task_worker assignment
      await supabase
        .from('task_workers')
        .delete()
        .eq('task_id', tid)
        .eq('worker_id', worker.id);

      // Update task status back to todo
      await (supabase as any)
        .from('tasks')
        .update({ status: 'todo', updated_at: now })
        .eq('id', tid)
        .eq('user_id', userId);

      // Collect history entry
      historyEntries.push({
        user_id: userId,
        type: 'abandon',
        task_id: tid,
        task_title: taskTitle,
        worker_id: workerId as string,
        worker_name: worker.worker_name,
        message: message || 'Task abandoned',
        duration_ms: durationMs,
        created_at: now,
      });
    }

    // Insert all history entries at once
    if (historyEntries.length > 0) {
      await (supabase as any).from('work_history').insert(historyEntries);
    }

    // Update worker's task_ids
    const remainingTaskIds = (worker.task_ids || []).filter((id: string) => !taskIdsToAbandon.includes(id));

    if (remainingTaskIds.length === 0) {
      // Delete worker if no more tasks
      await supabase.from('workers').delete().eq('id', worker.id);
    } else {
      const workerUpdate: TablesUpdate<'workers'> = { task_ids: remainingTaskIds };
      await (supabase as any).from('workers').update(workerUpdate).eq('id', worker.id);
    }

    await logApiUsage(request, auth.userId!, 200);
    return NextResponse.json(
      { success: true, durationMs, abandonedTasks: taskIdsToAbandon },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Abandon error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: corsHeaders }
    );
  }
}
