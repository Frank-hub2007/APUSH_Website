// Tiny fetch helpers used by client components to read/write the API. All
// requests ride the session cookie set by /api/auth/login, so no tokens here.
export async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const apiGet = (p) => api(p);
export const apiPost = (p, body) => api(p, { method: "POST", body: JSON.stringify(body) });
export const apiPatch = (p, body) => api(p, { method: "PATCH", body: JSON.stringify(body) });
export const apiDelete = (p) => api(p, { method: "DELETE" });
