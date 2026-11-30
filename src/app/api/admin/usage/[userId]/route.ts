import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ApiUsageLogRow } from '@/lib/supabase/database.types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = (page - 1) * limit;

    const supabase = createAdminClient();

    // Get total count
    const { count } = await supabase
      .from('api_usage_log')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', decodeURIComponent(userId));

    // Get paginated results
    const { data: logs, error } = await supabase
      .from('api_usage_log')
      .select('*')
      .eq('user_id', decodeURIComponent(userId))
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      logs: (logs || []) as ApiUsageLogRow[],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Get user usage detail error:', error);
    return NextResponse.json({ error: 'Failed to get usage details' }, { status: 500 });
  }
}
