const STATUS = {
  empty: 400,
  invalid: 400,
  forbidden: 403,
  tooLarge: 413,
  busy: 429,
  failed: 502,
  unavailable: 503,
} as const;

export type ErrorCode = keyof typeof STATUS;

export const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === 'string' && Object.hasOwn(STATUS, value);

export const errorResponse = (code: ErrorCode) =>
  Response.json({ error: code }, { status: STATUS[code], headers: { 'Cache-Control': 'no-store' } });
