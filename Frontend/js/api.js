(() => {
  const API_BASE_URL = 'http://localhost:3000/api/v1';
  const SESSION_KEY = '@VirtualBet:session';
  const TOKEN_KEY = '@VirtualBet:token';

  async function request(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    if (response.status === 204) return null;

    let json;
    try {
      json = await response.json();
    } catch {
      throw new Error('O servidor retornou uma resposta inválida.');
    }

    if (!response.ok || !json.success) {
      if (response.status === 401 && !endpoint.startsWith('/auth/')) {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(TOKEN_KEY);
        window.location.replace('login2.html');
      }
      throw new Error(json.message || 'Erro na requisição.');
    }

    return json.data;
  }

  window.virtualBetApi = { request };
})();
