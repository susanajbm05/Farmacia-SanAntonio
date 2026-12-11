
const TOKEN_KEY = 'farmacia_token';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '')
  .replace(/\/$/, '');

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (t) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;

  let res;

  try {
    res = await fetch(`${API_BASE_URL}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(data?.message || 'Ocurrió un error inesperado');
    err.status = res.status;
    throw err;
  }

  return data;
}
