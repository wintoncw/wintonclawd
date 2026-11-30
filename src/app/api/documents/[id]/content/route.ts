import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { authenticateApiOrSession } from '@/lib/api/auth';
import { logApiUsage } from '@/lib/api/usage';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

// MIME types that should be displayed inline
const INLINE_MIME_TYPES = [
  'text/plain',
  'text/markdown',
  'text/html',
  'text/css',
  'text/javascript',
  'application/json',
  'application/xml',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/svg+xml',
  'image/webp',
];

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

    // Get document metadata
    const { data: docData, error: fetchError } = await supabase
      .from('documents')
      .select('storage_path, filename, mime_type')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !docData) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    const doc = docData as { storage_path: string; filename: string; mime_type: string };

    // Download from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(doc.storage_path);

    if (downloadError || !fileData) {
      console.error('Storage download error:', downloadError);
      return NextResponse.json(
        { error: 'Failed to retrieve file' },
        { status: 500, headers: corsHeaders }
      );
    }

    // Determine content disposition
    const isInline = INLINE_MIME_TYPES.some(
      (type) => doc.mime_type.startsWith(type.split('/')[0]) || doc.mime_type === type
    );
    const disposition = isInline ? 'inline' : `attachment; filename="${doc.filename}"`;

    await logApiUsage(request, userId, 200);
    return new NextResponse(fileData, {
      headers: {
        ...corsHeaders,
        'Content-Type': doc.mime_type,
        'Content-Disposition': disposition,
      },
    });
  } catch (error) {
    console.error('Content fetch error:', error);
    await logApiUsage(request, null, 500);
    return NextResponse.json(
      { error: 'Server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
