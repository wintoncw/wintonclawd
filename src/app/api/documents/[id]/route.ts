import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateApiOrSession } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

export async function OPTIONS() {
  return NextResponse.json(null, { headers: corsHeaders });
}


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateApiOrSession(request);
    if (!auth.ok) {
      await logApiUsage(request, null, auth.statusCode);
      return NextResponse.json(
        { error: auth.error },
        { status: auth.statusCode, headers: corsHeaders }
      );
    }
    const userId = auth.userId;

    const { id } = await params;
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    await logApiUsage(request, userId, 200);
    return NextResponse.json({ document: data }, { headers: corsHeaders });
  } catch (error) {
    console.error('Document get error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateApiOrSession(request);
    if (!auth.ok) {
      await logApiUsage(request, null, auth.statusCode);
      return NextResponse.json(
        { error: auth.error },
        { status: auth.statusCode, headers: corsHeaders }
      );
    }
    const userId = auth.userId;

    const { id } = await params;
    const supabase = createAdminClient();

    // Get document first to get storage path
    const { data: docData, error: fetchError } = await supabase
      .from('documents')
      .select('storage_path')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !docData) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    const doc = docData as { storage_path: string };

    // Delete from storage
    await supabase.storage.from('documents').remove([doc.storage_path]);

    // Delete metadata
    const { error: deleteError } = await supabase
      .from('documents')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (deleteError) {
      console.error('Document delete error:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete document' },
        { status: 500, headers: corsHeaders }
      );
    }

    await logApiUsage(request, userId, 200);
    return NextResponse.json({ success: true }, { headers: corsHeaders });
  } catch (error) {
    console.error('Document delete error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
