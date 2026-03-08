const API_BASE = 'http://localhost:3001/api';

export async function getAuthToken() {
  const result = await chrome.storage.local.get('authToken');
  return result.authToken || null;
}

export async function setAuthToken(token) {
  await chrome.storage.local.set({ authToken: token });
}

export async function apiRequest(endpoint, options = {}) {
  const token = await getAuthToken();
  if (!token) {
    throw new Error('Not authenticated. Please log in to JobFit first.');
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    await chrome.storage.local.remove('authToken');
    throw new Error('Session expired. Please log in again.');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function sendJobToApp(jobData) {
  return apiRequest('/sync/extension/job', {
    method: 'POST',
    body: JSON.stringify(jobData),
  });
}

export async function checkJobExists(sourceUrl) {
  try {
    return await apiRequest(`/sync/extension/status?url=${encodeURIComponent(sourceUrl)}`);
  } catch {
    return null;
  }
}
