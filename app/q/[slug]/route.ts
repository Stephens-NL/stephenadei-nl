import { NextRequest, NextResponse } from 'next/server';
import { appendFile, mkdir } from 'fs/promises';
import { scanRecord, target as lookup } from '@/lib/qr';

// QR redirect seam: go.stephenadei.nl/<slug> lands here (nginx rewrites to
// /q/<slug>). Printed QR codes never change; the mounted registry does (`qr set`).
export const dynamic = 'force-dynamic';

const SCAN_LOG_DIR = process.env.QR_SCAN_LOG_DIR || '/app/qr-data';

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  const target = await lookup(params.slug);
  // fire-and-forget scan log; a full log dir must never break the redirect
  void (async () => {
    try {
      await mkdir(SCAN_LOG_DIR, { recursive: true });
      await appendFile(
        `${SCAN_LOG_DIR}/scans.jsonl`,
        JSON.stringify(scanRecord(params.slug, Boolean(target), req.headers)) + '\n',
      );
    } catch (e) { console.error('qr scan log failed:', e); } // best-effort, but visible
  })();
  if (!target) return NextResponse.redirect('https://stephenadei.nl', 302);
  return NextResponse.redirect(target, { status: 302, headers: { 'cache-control': 'no-store' } });
}
