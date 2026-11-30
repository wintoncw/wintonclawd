import { NextResponse } from 'next/server';

// The API reference now lives in the user manual.
export function GET(request: Request) {
  return NextResponse.redirect(new URL('/manual#api-reference', request.url), 307);
}
