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
    const { workerId, taskId, message } = body;
    const files = body.files as Array<{
      filename: string;
      content: string; // base64
      mimeType: string;
    }> | undefined;

    if (!workerId || !taskId) {
      return NextResponse.json(
        { error: 'Missing required fields: workerId, taskId' },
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

    // Get task
    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('title')
      .eq('id', taskId)
      .eq('user_id', userId)
      .single();

    if (taskError || !taskData) {
      return NextResponse.json(
        { error: `Task not found: ${taskId}` },
        { status: 404, headers: corsHeaders }
      );
    }

    const task = taskData as { title: string };

    const now = new Date().toISOString();
    const durationMs = Date.now() - new Date(worker.checked_in_at || now).getTime();

    // Remove task_worker assignment
    await (supabase as any)
      .from('task_workers')
      .delete()
      .eq('task_id', taskId)
      .eq('worker_id', worker.id);

    // Update worker's task_ids
    const updatedTaskIds = (worker.task_ids || []).filter((id: string) => id !== taskId);
    await (supabase as any)
      .from('workers')
      .update({ task_ids: updatedTaskIds })
      .eq('id', worker.id);

    // Update task status to done
    await (supabase as any)
      .from('tasks')
      .update({ status: 'done', updated_at: now })
      .eq('id', taskId)
      .eq('user_id', userId);

    // Log completion
    const historyEntry: TablesInsert<'work_history'> = {
      user_id: userId,
      type: 'complete',
      task_id: taskId,
      task_title: task.title,
      worker_id: workerId,
      worker_name: worker.worker_name,
      message: message || `Completed: ${task.title}`,
      duration_ms: durationMs,
      created_at: now,
    };
    await (supabase as any).from('work_history').insert(historyEntry);

    // Delete worker if no more tasks
    if (updatedTaskIds.length === 0) {
      await (supabase as any).from('workers').delete().eq('id', worker.id);
    }

    // Handle file uploads if provided
    const uploadedDocuments: Array<{ id: string; filename: string }> = [];
    if (files && Array.isArray(files)) {
      for (const file of files) {
        if (!file.filename || !file.content) continue;

        try {
          const buffer = Buffer.from(file.content, 'base64');
          const documentId = crypto.randomUUID();
          const storagePath = `${userId}/${documentId}/${file.filename}`;
          const mimeType = file.mimeType || 'application/octet-stream';

          // Upload to storage
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(storagePath, buffer, {
              contentType: mimeType,
              upsert: false,
            });

          if (uploadError) {
            console.error('File upload error:', uploadError);
            continue;
          }

          // Insert metadata
          const documentData: TablesInsert<'documents'> = {
            id: documentId,
            user_id: userId,
            task_id: taskId,
            filename: file.filename,
            storage_path: storagePath,
            mime_type: mimeType,
            size_bytes: buffer.length,
            uploaded_by_worker_id: workerId,
            uploaded_by_worker_name: worker.worker_name,
          };

          const { data: docData } = await (supabase as any)
            .from('documents')
            .insert(documentData)
            .select('id, filename')
            .single();

          if (docData) {
            const doc = docData as { id: string; filename: string };
            uploadedDocuments.push({ id: doc.id, filename: doc.filename });
          }
        } catch (err) {
          console.error('File processing error:', err);
        }
      }
    }

    await logApiUsage(request, auth.userId!, 200);
    return NextResponse.json(
      { success: true, durationMs, documents: uploadedDocuments },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Complete error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400, headers: corsHeaders }
    );
  }
}
