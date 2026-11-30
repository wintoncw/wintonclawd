import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ApiUsageLogRow } from '@/lib/supabase/database.types';

export async function GET(request: NextRequest) {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createAdminClient();

    // Fetch all usage logs with optional date filters
    const { data, error } = await supabase
      .from('api_usage_log')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const logs = (data || []) as ApiUsageLogRow[];

    // Apply date filters in JS (avoids Supabase query builder type issues with let reassignment)
    const filtered = logs.filter((log) => {
      if (startDate && log.created_at < startDate) return false;
      if (endDate && log.created_at > endDate) return false;
      return true;
    });

    // Aggregate per user
    const userMap: Record<string, {
      userId: string;
      totalRequests: number;
      endpointCounts: Record<string, number>;
      lastActive: string;
    }> = {};

    for (const log of filtered) {
      const uid = log.user_id || 'unknown';
      if (!userMap[uid]) {
        userMap[uid] = {
          userId: uid,
          totalRequests: 0,
          endpointCounts: {},
          lastActive: log.created_at,
        };
      }
      userMap[uid].totalRequests++;
      userMap[uid].endpointCounts[log.endpoint] = (userMap[uid].endpointCounts[log.endpoint] || 0) + 1;
      if (log.created_at > userMap[uid].lastActive) {
        userMap[uid].lastActive = log.created_at;
      }
    }

    const summary = Object.values(userMap).sort((a, b) => b.totalRequests - a.totalRequests);

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('Get usage summary error:', error);
    return NextResponse.json({ error: 'Failed to get usage summary' }, { status: 500 });
  }
}
