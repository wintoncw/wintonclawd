import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateRequest } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}

// POST /api/tasks - Create a new task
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
    const body = await request.json();

    // Validate required fields
    if (!body.title || typeof body.title !== 'string' || body.title.trim() === '') {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate status if provided
    const validStatuses = ['todo', 'in-progress', 'done'];
    if (body.status && !validStatuses.includes(body.status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate priority if provided
    const validPriorities = ['none', 'low', 'medium', 'high'];
    if (body.priority && !validPriorities.includes(body.priority)) {
      return NextResponse.json(
        { error: `Invalid priority. Must be one of: ${validPriorities.join(', ')}` },
        { status: 400, headers: corsHeaders }
      );
    }

    const supabase = createAdminClient();
    const now = new Date().toISOString();
    const status = body.status || 'todo';

    // Get current max order for the status column
    const { data: maxOrderData } = await supabase
      .from('tasks')
      .select('order')
      .eq('user_id', userId)
      .eq('status', status)
      .is('archived_at', null)
      .order('order', { ascending: false })
      .limit(1) as { data: { order: number }[] | null };

    const nextOrder = maxOrderData && maxOrderData.length > 0 ? maxOrderData[0].order + 1 : 0;

    // Create the task
    const taskData = {
      user_id: userId,
      title: body.title.trim(),
      description: body.description?.trim() || null,
      status: status,
      priority: body.priority || 'none',
      due_date: body.dueDate || null,
      order: nextOrder,
      created_at: now,
      updated_at: now,
    };

    // Note: as any cast needed until Supabase types are regenerated
    const { data: createdTask, error } = await (supabase as any)
      .from('tasks')
      .insert(taskData)
      .select()
      .single();

    if (error) {
      console.error('Failed to create task:', error);
      return NextResponse.json(
        { error: 'Failed to create task' },
        { status: 500, headers: corsHeaders }
      );
    }

    await logApiUsage(request, auth.userId!, 201);
    return NextResponse.json(
      {
        success: true,
        task: createdTask,
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Create task error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

// GET /api/tasks - List all tasks (alternative to /api/tasks/status)
export async function GET(request: NextRequest) {
  try {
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

    const { data: tasks, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .is('archived_at', null)
      .order('order', { ascending: true });

    if (error) {
      console.error('Failed to fetch tasks:', error);
      return NextResponse.json(
        { error: 'Failed to fetch tasks' },
        { status: 500, headers: corsHeaders }
      );
    }

    await logApiUsage(request, auth.userId!, 200);
    return NextResponse.json(
      { tasks: tasks || [] },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('List tasks error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
