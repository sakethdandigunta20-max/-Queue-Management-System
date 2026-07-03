const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getToken() {
  return localStorage.getItem('qm_token');
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    // no body
  }

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('qm_token');
      localStorage.removeItem('qm_manager');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  register: (username, password) => request('/auth/register', { method: 'POST', body: { username, password } }),
  login: (username, password) => request('/auth/login', { method: 'POST', body: { username, password } }),

  listQueues: () => request('/queues'),
  createQueue: (name) => request('/queues', { method: 'POST', body: { name } }),
  getQueue: (id) => request(`/queues/${id}`),
  deleteQueue: (id) => request(`/queues/${id}`, { method: 'DELETE' }),

  addToken: (queueId, name, note) => request(`/queues/${queueId}/tokens`, { method: 'POST', body: { name, note } }),
  moveToken: (queueId, tokenId, direction) =>
    request(`/queues/${queueId}/tokens/${tokenId}/move`, { method: 'PATCH', body: { direction } }),
  assignToken: (queueId, tokenId) =>
    request(`/queues/${queueId}/tokens/${tokenId}/assign`, { method: 'PATCH' }),
  completeToken: (queueId, tokenId) =>
    request(`/queues/${queueId}/tokens/${tokenId}/complete`, { method: 'PATCH' }),
  cancelToken: (queueId, tokenId) =>
    request(`/queues/${queueId}/tokens/${tokenId}/cancel`, { method: 'PATCH' }),

  analyticsOverview: () => request('/analytics/overview'),
  analyticsForQueue: (id) => request(`/analytics/queues/${id}`),
};

export { getToken };
