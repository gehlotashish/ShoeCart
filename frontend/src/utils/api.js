const TOKEN_KEY = 'shoekart_token';
const RAW_API_URL = String(import.meta.env?.VITE_API_URL || '').trim();
const BASE_URL = RAW_API_URL.replace(/\/+$/, '');

if (import.meta.env?.PROD) {
  if (!BASE_URL) {
    console.warn('[ShoeKart API] VITE_API_URL is not set in production; requests will target same-origin /api.');
  } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(BASE_URL)) {
    console.error('[ShoeKart API] VITE_API_URL points to localhost in a production build:', BASE_URL);
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/**
 * Resolve a normalized API URL without duplicate slashes.
 */
export function buildApiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
}

function createNetworkError() {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const err = new Error(
    offline
      ? 'Network connection failed. Please check your internet connection.'
      : 'Backend unavailable. Unable to reach the server — please check server status or CORS settings.'
  );
  err.code = offline ? 'NETWORK_ERROR' : 'BACKEND_UNAVAILABLE';
  return err;
}

async function parseApiResponse(res, path) {
  const contentType = res.headers?.get?.('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const isAuthPath = path.startsWith('/api/auth');
    let message = data?.message;
    if (!message) {
      if (res.status === 404) {
        message = isAuthPath
          ? 'Authentication endpoint not found (404). Please verify the backend API URL.'
          : 'Requested API endpoint not found (404).';
      } else if (res.status === 401) {
        message = 'Invalid credentials.';
      } else if (res.status === 403) {
        message = 'Access denied.';
      } else if (res.status === 502 || res.status === 503 || res.status === 504) {
        message = 'Backend unavailable. The server is temporarily down or starting up.';
      } else if (res.status >= 500) {
        message = 'Server error occurred while processing your request.';
      } else {
        message = `Request failed (${res.status}).`;
      }
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (contentType.includes('text/html')) {
    const err = new Error(
      path.startsWith('/api/auth')
        ? 'Authentication endpoint not found — received HTML instead of JSON. Check VITE_API_URL.'
        : 'Backend endpoint returned HTML instead of JSON. Check VITE_API_URL.'
    );
    err.status = 404;
    throw err;
  }

  return data ?? {};
}

/**
 * Perform a JSON HTTP request against the ShoeKart backend API.
 */
export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(buildApiUrl(path), {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw createNetworkError();
  }

  return parseApiResponse(res, path);
}

/**
 * Upload a single image or .glb file using multipart/form-data.
 */
export async function apiUpload(path, file) {
  const token = getToken();
  const formData = new FormData();
  formData.append('file', file);

  let res;
  try {
    res = await fetch(buildApiUrl(path), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
  } catch {
    throw createNetworkError();
  }

  return parseApiResponse(res, path);
}
