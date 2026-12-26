import { errorResponse } from './errors';

const MAX_BODY = 64 * 1024;
const WINDOW = 60_000;
const MAX_REQUESTS = 15;
const MAX_VISITORS = 5_000;

const visits = new Map<string, number[]>();

// Kept in memory, so each server instance counts on its own. It stops simple
// abuse; the provider's own limit is the final stop.
export function allowVisit(visitor: string, now = Date.now()) {
  const recent = (visits.get(visitor) ?? []).filter((time) => now - time < WINDOW);
  if (recent.length >= MAX_REQUESTS) return false;

  // Move the visitor to the end, so the oldest are dropped first
  visits.delete(visitor);
  visits.set(visitor, [...recent, now]);
  if (visits.size > MAX_VISITORS) visits.delete(visits.keys().next().value!);
  return true;
}

// Other websites must not spend this app's AI quota through a visitor's browser
function fromAnotherSite(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get('host');
  } catch {
    return true;
  }
}

type Body = Record<string, unknown> & { text: string };

// Checks everything about a request before any AI call is made
export async function readRequest(request: Request): Promise<{ body: Body } | { refused: Response }> {
  if (fromAnotherSite(request)) return { refused: errorResponse('forbidden') };
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return { refused: errorResponse('invalid') };
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) return { refused: errorResponse('tooLarge') };

  const visitor =
    request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  if (!allowVisit(visitor)) return { refused: errorResponse('busy') };

  const raw = await request.text();
  if (raw.length > MAX_BODY) return { refused: errorResponse('tooLarge') };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { refused: errorResponse('invalid') };
  }
  if (!data || typeof data !== 'object') return { refused: errorResponse('invalid') };

  const { text } = data as Record<string, unknown>;
  if (typeof text !== 'string' || !text.trim()) return { refused: errorResponse('empty') };
  return { body: { ...data, text: text.trim() } };
}
