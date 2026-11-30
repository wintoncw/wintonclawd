import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Log an API request to the api_usage_log table.
 * Call this after authenticating and processing the request.
 */
export async function logApiUsage(
  request: NextRequest,
  userId: string | null,
  statusCode: number
): Promise<void> {
  try {
    const supabase = createAdminClient();
    const url = new URL(request.url);

    await supabase
      .from('api_usage_log')
      .insert({
        user_id: userId,
        endpoint: url.pathname,
        method: request.method,
        status_code: statusCode,
      });
  } catch (error) {
    // Don't let logging failures break the API
    console.error('Failed to log API usage:', error);
  }
}
