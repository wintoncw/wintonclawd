import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateRequest } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';
import type { Tables, TablesInsert } from '@/lib/supabase/database.types';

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
    const { workerId, workerName, taskId, message } = body;

    if (!workerId || !workerName || !taskId) {
      return NextResponse.json(
        { error: 'Missing required fields: workerId, workerName, taskId' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Verify task exists, belongs to user, and is not archived
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select('id, title')
      .eq('id', taskId)
      .eq('user_id', userId)
      .is('archived_at', null)
      .single();

    if (taskError || !task) {
      return NextResponse.json(
        { error: `Task not found: ${taskId}` },
        { status: 404, headers: corsHeaders }
      );
    }

    const now = new Date().toISOString();

    // Check if worker exists
    const { data: existingWorker } = await supabase
      .from('workers')
      .select('id, worker_id, task_ids')
      .eq('user_id', userId)
      .eq('worker_id', workerId)
      .single();

    let workerDbId: string;

    if (!existingWorker) {
      // Get color - find first unused color or cycle
      const { data: existingWorkers } = await supabase
        .from('workers')
        .select('color')
        .eq('user_id', userId);

      const usedColors = new Set((existingWorkers as { color: string }[] || []).map(w => w.color));
      const colors = [
        '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
        '#06b6d4', '#f97316', '#6366f1', '#14b8a6', '#e11d48',
      ];
      const color = colors.find(c => !usedColors.has(c)) || colors[0];

      // Create new worker
      const newWorkerData: TablesInsert<'workers'> = {
        user_id: userId,
        worker_id: workerId,
        worker_name: workerName,
        color,
        task_ids: [taskId],
        checked_in_at: now,
        last_heartbeat: now,
        is_stale: false,
      };

      const { data: newWorker, error: createError } = await (supabase as any)
        .from('workers')
        .insert(newWorkerData)
        .select('id')
        .single();

      if (createError || !newWorker) {
        return NextResponse.json(
          { error: 'Failed to create worker' },
          { status: 500, headers: corsHeaders }
        );
      }
      workerDbId = (newWorker as { id: string }).id;
    } else {
      const existing = existingWorker as Tables<'workers'>;
      workerDbId = existing.id;
      // Update worker's task_ids
      const updatedTaskIds = [...new Set([...(existing.task_ids || []), taskId])];
      await (supabase as any)
        .from('workers')
        .update({
          task_ids: updatedTaskIds,
          last_heartbeat: now,
        })
        .eq('id', workerDbId);
    }

    // Create task_worker assignment
    const taskWorkerData: TablesInsert<'task_workers'> = {
      user_id: userId,
      task_id: taskId,
      worker_id: workerDbId,
      checked_in_at: now,
      last_heartbeat: now,
    };
    await (supabase as any).from('task_workers').insert(taskWorkerData);

    // Update task status to in-progress
    await (supabase as any)
      .from('tasks')
      .update({ status: 'in-progress', updated_at: now })
      .eq('id', taskId)
      .eq('user_id', userId);

    // Log history entry
    const historyEntry: TablesInsert<'work_history'> = {
      user_id: userId,
      type: 'checkin',
      task_id: taskId,
      task_title: (task as { title: string }).title,
      worker_id: workerId,
      worker_name: workerName,
      message: message || `Checked in to: ${(task as { title: string }).title}`,
      created_at: now,
    };
    await (supabase as any).from('work_history').insert(historyEntry);

    // Get updated worker data
    const { data: worker } = await supabase
      .from('workers')
      .select('*')
      .eq('id', workerDbId)
      .single();

    await logApiUsage(request, auth.userId!, 200);
    return NextResponse.json(
      { success: true, worker },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Checkin error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: corsHeaders }
    );
  }
}
