const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

export const getToken = () => localStorage.getItem('token');
export const setToken = (t) =>
  t ? localStorage.setItem('token', t) : localStorage.removeItem('token');

async function request(path, { method = 'GET', body, auth = true, raw = false } = {}) {
  const headers = {};
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Cannot reach server. (Free server may be waking up, try again in a minute)');
  }

  if (raw && res.ok) return res;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
      window.dispatchEvent(new Event('auth:logout'));
    }
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    const err = new Error(msg || 'Request failed');
    err.errors = data?.errors;
    err.code = data?.code; // e.g. EMAIL_NOT_VERIFIED
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p, o) => request(p, o),
  post: (p, body, o) => request(p, { method: 'POST', body, ...o }),
  patch: (p, body, o) => request(p, { method: 'PATCH', body, ...o }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload: (p, file, o) => {
    const fd = new FormData();
    fd.append('file', file);
    return request(p, { method: 'POST', body: fd, ...o });
  },
  async download(path, filename) {
    const res = await request(path, { raw: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};
