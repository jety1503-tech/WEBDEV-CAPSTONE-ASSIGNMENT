// Tiny Fetch API wrapper. Adds the JWT, parses JSON and throws readable errors.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '') + '/api';

export const getToken = () => localStorage.getItem('hostelease_token');
export const setToken = (t) => (t ? localStorage.setItem('hostelease_token', t) : localStorage.removeItem('hostelease_token'));

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }

  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== '' && v !== undefined && v !== null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};
