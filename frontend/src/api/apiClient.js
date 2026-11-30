const API_BASE_URL = '/api';

export async function request(path, options = {}) {
  const token = localStorage.getItem('accessToken');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await response.text();

  if (!response.ok) {
    let backendMessage;
    try {
      const data = JSON.parse(body);
      backendMessage = data?.detail || data?.message || data?.error || '';
    } catch {
      backendMessage = '';
    }

    const error = new Error(
      backendMessage ||
        (response.status === 409
          ? 'Действие сейчас недоступно. Обновите страницу и попробуйте снова.'
          : `Запрос завершился ошибкой (${response.status}).`)
    );
    error.status = response.status;
    error.backendMessage = backendMessage;
    throw error;
  }

  return body ? JSON.parse(body) : null;
}
