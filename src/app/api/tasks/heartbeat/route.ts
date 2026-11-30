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
    const { workerId, status, message } = body;

    if (!workerId) {
      return NextResponse.json(
        { error: 'Missing required field: workerId' },
        { status: 400, headers: corsHeaders }
      );
    }

    const now = new Date().toISOString();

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

    // Update worker heartbeat
    await (supabase as any)
      .from('workers')
      .update({
        last_heartbeat: now,
        is_stale: false,
        ...(status !== undefined && { current_status: status }),
      })
      .eq('id', worker.id);

    // Update task_workers heartbeats
    await (supabase as any)
      .from('task_workers')
      .update({ last_heartbeat: now, ...(status !== undefined && { status }) })
      .eq('worker_id', worker.id);

    // Log heartbeat for first assigned task if any
    if (worker.task_ids && worker.task_ids.length > 0) {
      const { data: taskData } = await supabase
        .from('tasks')
        .select('title')
        .eq('id', worker.task_ids[0])
        .single();

      const historyEntry: TablesInsert<'work_history'> = {
        user_id: userId,
        type: 'heartbeat',
        task_id: worker.task_ids[0],
        task_title: (taskData as { title: string } | null)?.title || 'Unknown',
        worker_id: workerId,
        worker_name: worker.worker_name,
        message: message || status || 'Heartbeat',
        created_at: now,
      };
      await (supabase as any).from('work_history').insert(historyEntry);
    }

    // Get updated worker
    const { data: updatedWorker } = await supabase
      .from('workers')
      .select('*')
      .eq('id', worker.id)
      .single();

    await logApiUsage(request, auth.userId!, 200);
    return NextResponse.json(
      { success: true, worker: updatedWorker },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Heartbeat error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: corsHeaders }
    );
  }
}
