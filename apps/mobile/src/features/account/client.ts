import { Platform } from 'react-native';

// Only the public web origin belongs in the bundle. Next owns the session cookie.
const offlineInternal = process.env.EXPO_PUBLIC_ONUSBITS_INTERNAL_OFFLINE === '1';
const configured = offlineInternal ? undefined : process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, '');
export const webOrigin =
  configured &&
  (/^https:\/\/[^/?#@]+$/.test(configured) ||
    (__DEV__ && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(configured)))
    ? configured
    : '';
export const accountEnabled =
  !!webOrigin &&
  (Platform.OS !== 'web' || (typeof window !== 'undefined' && window.location.origin === webOrigin));
export async function request<T>(
  action: 'me' | 'login' | 'register' | 'reset' | 'logout' | 'rounds' | 'recovery' | 'delete',
  body?: object,
): Promise<T> {
  return webRequest<T>(`account/${action}`, body);
}
export async function webRequest<T>(
  path:
    | 'questions'
    | 'learn'
    | 'courses'
    | `courses/${string}`
    | 'status'
    | 'interviewer'
    | 'report'
    | `account/${string}`,
  body?: object,
  accessCode = '',
) {
  if (!accountEnabled) throw Error('Connect the OnusBits web server first.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 75000);
  try {
    const res = await fetch(webOrigin + '/api/' + path, {
      credentials: 'include',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(accessCode ? { 'x-access-code': encodeURIComponent(accessCode) } : {}),
      },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    }).catch(() => {
      throw Error('Cannot reach OnusBits. Check your connection and try again.');
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data)
      throw Error(
        typeof data?.error === 'string' ? data.error : 'The server could not complete this request.',
      );
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}
