import { isErrorCode, type ErrorCode } from './errors';

export type RequestError = ErrorCode | 'offline';

export async function post<T>(url: string, body: object): Promise<{ data: T } | { error: RequestError }> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data) return { data };
    return { error: isErrorCode(data?.error) ? data.error : 'failed' };
  } catch {
    return { error: 'offline' };
  }
}
