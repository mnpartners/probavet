import { NextResponse } from 'next/server';
import { getMatches } from '@/lib/odds-api';

export async function GET() {
  const matches = await getMatches();
  return NextResponse.json(matches);
}
