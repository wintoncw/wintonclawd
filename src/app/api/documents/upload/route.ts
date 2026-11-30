import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateRequest } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';
import type { TablesInsert } from '@/lib/supabase/database.types';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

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

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const taskId = formData.get('taskId') as string | null;
    const workerId = formData.get('workerId') as string | null;
    const workerName = formData.get('workerName') as string | null;
    const filenameOverride = formData.get('filename') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Missing required field: file' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400, headers: corsHeaders }
      );
    }

    const filename = filenameOverride || file.name;
    const documentId = crypto.randomUUID();
    const storagePath = `${userId}/${documentId}/${filename}`;

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500, headers: corsHeaders }
      );
    }

    // Insert metadata
    const documentData: TablesInsert<'documents'> = {
      id: documentId,
      user_id: userId,
      task_id: taskId || null,
      filename,
      storage_path: storagePath,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
      uploaded_by_worker_id: workerId || null,
      uploaded_by_worker_name: workerName || null,
    };

    const { data, error: insertError } = await (supabase as any)
      .from('documents')
      .insert(documentData)
      .select()
      .single();

    if (insertError) {
      // Cleanup storage on metadata failure
      await supabase.storage.from('documents').remove([storagePath]);
      console.error('Document insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to save document metadata' },
        { status: 500, headers: corsHeaders }
      );
    }

    await logApiUsage(request, auth.userId!, 201);
    return NextResponse.json(
      {
        success: true,
        document: {
          id: data.id,
          filename: data.filename,
          mime_type: data.mime_type,
          size_bytes: data.size_bytes,
          task_id: data.task_id,
          created_at: data.created_at,
        },
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Upload error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400, headers: corsHeaders }
    );
  }
}
