import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateRequest } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';
import type { Tables } from '@/lib/supabase/database.types';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

export async function GET(request: NextRequest) {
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

    // Get workers
    const { data: workersData } = await supabase
      .from('workers')
      .select('*')
      .eq('user_id', userId);

    const workers = workersData as Tables<'workers'>[] | null;

    // Get tasks with assigned workers
    const { data: tasksWithWorkers } = await supabase
      .from('tasks')
      .select(`
        id,
        assigned_workers:task_workers(
          worker:workers(worker_id, worker_name)
        )
      `)
      .eq('user_id', userId)
      .is('archived_at', null);

    type TaskWithWorkers = {
      id: string;
      assigned_workers: { worker: { worker_id: string; worker_name: string } | null }[] | null;
    };

    const activeTaskCount = (tasksWithWorkers as TaskWithWorkers[] | null)?.filter(t =>
      t.assigned_workers && t.assigned_workers.length > 0
    ).length || 0;

    // Get total tasks
    const { count: totalTasks } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('archived_at', null);

    // Get all tasks for bot to pick from
    const { data: allTasks } = await supabase
      .from('tasks')
      .select('id, title, description, status, order')
      .eq('user_id', userId)
      .is('archived_at', null)
      .order('order', { ascending: true });

    // Get recent history
    const { data: recentHistoryData } = await supabase
      .from('work_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    const recentHistory = recentHistoryData as Tables<'work_history'>[] | null;

    // Determine activity state
    let activityState = 'idle';
    const now = Date.now();
    const hasActiveWorkers = workers?.some(w => {
      const lastHeartbeat = new Date(w.last_heartbeat).getTime();
      return now - lastHeartbeat < 30 * 60 * 1000; // 30 minutes
    });

    if (hasActiveWorkers) {
      activityState = 'active';
    }

    await logApiUsage(request, userId, 200);
    return NextResponse.json(
      {
        userId,
        activityState,
        workers: workers || [],
        activeTaskCount,
        totalTasks: totalTasks || 0,
        tasks: allTasks || [],
        recentHistory: recentHistory || [],
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Status error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
