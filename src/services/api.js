// src/services/api.js
// Gunakan 10.0.2.2 untuk Android Emulator agar terhubung ke localhost komputer.
// Untuk perangkat fisik Android, ubah ke IP LAN komputer (misal: http://192.168.1.10:3000/api).
let baseUrl = 'http://10.0.2.2:3000/api';

export function getBaseUrl() {
  return baseUrl;
}

export function setBaseUrl(newUrl) {
  const cleaned = (newUrl || '').trim().replace(/\/+$/, '');
  if (cleaned) {
    baseUrl = cleaned;
  }
}

async function request(path, options = {}) {
  const url = `${baseUrl}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request gagal (${response.status})`);
  }
  return data;
}

export function checkHealth() {
  return request('/health');
}

export function getItems(search = '') {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return request(`/items${query}`);
}

export function createItem(payload) {
  return request('/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateItem(id, payload) {
  return request(`/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteItem(id) {
  return request(`/items/${id}`, {
    method: 'DELETE',
  });
}

export function updateStock(id, payload) {
  return request(`/items/${id}/stock`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getTransactions() {
  return request('/transactions');
}
