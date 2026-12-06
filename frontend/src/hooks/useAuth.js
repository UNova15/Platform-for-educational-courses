import { useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  AUTH_EVENT,
  clearSession,
  getToken,
  getTokenExpiry,
  getUserFromToken,
} from '../utils/auth';

const MAX_TIMEOUT = 2147483647;

function subscribe(callback) {
  window.addEventListener(AUTH_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(AUTH_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export function useAuth() {
  const token = useSyncExternalStore(subscribe, getToken, () => null);
  const user = useMemo(() => (token ? getUserFromToken(token) : null), [token]);

  useEffect(() => {
    if (!token) return undefined;

    const expiry = getTokenExpiry(token);
    if (expiry === null) return undefined;

    const delay = Math.min(Math.max(expiry - Date.now(), 0), MAX_TIMEOUT);
    const timerId = setTimeout(clearSession, delay);

    return () => clearTimeout(timerId);
  }, [token]);

  return { isAuth: Boolean(token), token, user };
}
