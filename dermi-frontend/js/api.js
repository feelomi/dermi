export class NetworkError extends Error {
  constructor() {
    super('Сервер недоступний. Перевірте, чи запущений бекенд на порту 8000.');
    this.name = 'NetworkError';
  }
}

export class ApiError extends Error {
  constructor(status, detail) {
    super(detail || `HTTP ${status}`);
    this.name  = 'ApiError';
    this.status = status;
  }
}

export class ApiClient {
  #onUnauthorized;

  constructor({ onUnauthorized } = {}) {
    this.#onUnauthorized = onUnauthorized ?? (() => {});
  }

  #token() {
    return localStorage.getItem('access_token');
  }

  #authHeaders() {
    const token = this.#token();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async #handleResponse(response) {
    if (response.status === 401) {
      alert('Ваша сесія закінчилася. Будь ласка, увійдіть знову.');

      this.#onUnauthorized();
      
      throw new ApiError(401, 'Сесія завершена. Увійдіть повторно.');
    }
    
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      
      throw new ApiError(response.status, body.detail);
    }

    return response.json();
  }

  async #request(url, options) {
    try {
      const response = await fetch(url, options);
      return await this.#handleResponse(response);
    } catch (err) {
      if (err instanceof TypeError) throw new NetworkError();
      throw err;
    }
  }

  get(url) {
    return this.#request(url, {headers: { ...this.#authHeaders() }});
  }

  post(url, body) {
    return this.#request(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', ...this.#authHeaders() },
      body:    JSON.stringify(body),
    });
  }

  postMultipart(url, formData) {
    return this.#request(url, {
      method:  'POST',
      headers: { ...this.#authHeaders() },
      body:    formData,
    });
  }

  postForm(url, params) {
    return this.#request(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    new URLSearchParams(params),
    });
  }
}
