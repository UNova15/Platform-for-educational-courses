export const AUTH_EVENT = 'auth-change';

const SESSION_FLAG = 'sessionActive';
const AUTH_KEYS = ['accessToken', 'token', 'userLogin', 'userEmail'];

const notify = () => window.dispatchEvent(new Event(AUTH_EVENT));

export function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getTokenExpiry(token) {
  const exp = parseJwt(token)?.exp;
  return typeof exp === 'number' ? exp * 1000 : null;
}

export function isTokenExpired(token) {
  const expiry = getTokenExpiry(token);
  return expiry !== null && expiry <= Date.now();
}

function removeAuthData() {
  AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
}

(function initSession() {
  const isNewSession = !sessionStorage.getItem(SESSION_FLAG);
  const stored =
    localStorage.getItem('accessToken') || localStorage.getItem('token');

  if (isNewSession || (stored && isTokenExpired(stored))) {
    removeAuthData();
  }
  sessionStorage.setItem(SESSION_FLAG, '1');
})();

export function getToken() {
  const token =
    localStorage.getItem('accessToken') || localStorage.getItem('token');
  if (!token || isTokenExpired(token)) return null;
  return token;
}

export function saveSession({ token, login, email }) {
  if (login) localStorage.setItem('userLogin', login);
  else localStorage.removeItem('userLogin');

  if (email) localStorage.setItem('userEmail', email);

  localStorage.setItem('accessToken', token);
  notify();
}

export function clearSession() {
  removeAuthData();
  notify();
}

export function getUserFromToken(token) {
  const payload = parseJwt(token) || {};
  const sub = String(payload.sub ?? '');

  const email =
    payload.email ||
    localStorage.getItem('userEmail') ||
    (sub.includes('@') ? sub : '');

  const login =
    localStorage.getItem('userLogin') ||
    payload.login ||
    payload.username ||
    payload.name ||
    (email ? email.split('@')[0] : '') ||
    (/^\d+$/.test(sub) ? '' : sub);

  return { login: login || 'Профиль', email };
}