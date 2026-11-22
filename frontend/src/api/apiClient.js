const API_BASE_URL = '/api';

export async function request(path, options = {}) {
  const token = localStorage.getItem('accessToken');

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    let backendMessage = '';
    try {
      const errorData = await response.json();
      
      backendMessage =
        errorData?.message || errorData?.detail || errorData?.error || '';
    } catch {

    }

    const error = new Error(`Статус ${response.status}`);
    error.status = response.status;
    error.backendMessage = backendMessage;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}