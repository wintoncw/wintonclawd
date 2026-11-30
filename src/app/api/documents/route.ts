import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateApiOrSession } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';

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
    // API key auth first (a blocked key returns its 403), then session auth
    const auth = await authenticateApiOrSession(request);
    if (!auth.ok) {
      await logApiUsage(request, null, auth.statusCode);
      return NextResponse.json(
        { error: auth.error },
        { status: auth.statusCode, headers: corsHeaders }
      );
    }
    const userId = auth.userId;

    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('documents')
      .select('id, filename, mime_type, size_bytes, task_id, uploaded_by_worker_name, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Documents list error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch documents' },
        { status: 500, headers: corsHeaders }
      );
    }

    await logApiUsage(request, userId, 200);
    return NextResponse.json({ documents: data || [] }, { headers: corsHeaders });
  } catch (error) {
    console.error('Documents list error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
