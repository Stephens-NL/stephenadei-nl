import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// go.stephenadei.nl registry + scan record. Registry is a mounted file (written by `qr new/set`
// in myworkspace), read per request so a retarget needs no deploy.
export const LINKS_FILE = process.env.QR_LINKS_FILE || '/app/qr-links/links.json';

export async function target(slug: string, file = LINKS_FILE): Promise<string | undefined> {
  try {
    const links = JSON.parse(await readFile(file, 'utf8')) as Record<string, string>;
    return slug.startsWith('_') ? undefined : links[slug];
  } catch (e) {
    console.error('qr links unreadable:', e);
    return undefined;
  }
}

export function device(ua: string): string {
  if (/bot|crawl|spider|curl|wget|preview|headless/i.test(ua)) return 'bot';
  if (/iphone|ipad/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return ua ? 'desktop' : 'unknown';
}

export function refHost(ref: string | null): string {
  try { return ref ? new URL(ref).hostname : ''; } catch { return ''; }
}

// ponytail: salt lives in process memory only (never on disk), so a container restart
// mid-day starts a new salt and that day's uniques count a returning visitor twice.
let salt = { day: '', value: '' };
function dailySalt(day: string): string {
  if (salt.day !== day) salt = { day, value: randomBytes(16).toString('hex') };
  return salt.value;
}

type Headers = { get(name: string): string | null };

// One JSONL row. Never the IP, the user agent or the referrer path/query.
export function scanRecord(slug: string, hit: boolean, h: Headers, now = new Date()) {
  const ts = now.toISOString();
  const ua = h.get('user-agent') ?? '';
  const ip = h.get('cf-connecting-ip') ?? h.get('x-real-ip') ?? '';
  return {
    ts,
    slug,
    hit,
    ref: refHost(h.get('referer')),
    country: h.get('cf-ipcountry') ?? '',
    city: h.get('cf-ipcity') ?? '',
    device: device(ua),
    visitor: ip
      ? createHash('sha256').update(`${dailySalt(ts.slice(0, 10))}|${ip}|${ua}`).digest('hex').slice(0, 16)
      : '',
  };
}
