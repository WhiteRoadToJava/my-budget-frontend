import axios from 'axios';
import { outboxAdapter } from '../utils/pwa/outboxAdapter';
import { clearAccessToken, getAccessToken, setAccessToken, withRefreshLock } from './session';

if (import.meta.env.DEV && !import.meta.env.VITE_API_URL) {
  console.warn(
    '[axios] VITE_API_URL is not set. Copy .env.example to .env.local and set it, or requests will fail.'
  );
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// a new income, expense, transfer or sale waits in the outbox when there is no internet
// (PWA phase 3), and is sent once with its Idempotency-Key
api.defaults.adapter = outboxAdapter(axios.getAdapter(axios.defaults.adapter));
// the header /api/auth/refresh asks for: another site can't send it (CSRF)
export const CSRF_HEADER = { 'X-Requested-With': 'MyBudget' };

// requests that must never start a refresh themselves
const AUTH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/verify-device', '/auth/resend-device-code']; const isAuthRequest = (config) => AUTH_PATHS.some((path) => config?.url?.includes(path));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// One refresh at a time in this tab (and, with the lock, across tabs): every request that
// got a 401 waits for the same new token. 409 = another tab refreshed at the same moment;
// its new cookie is ours too, so try once more.
let refreshing = null;
const askForToken = async (retried = false) => {
  try {
    const response = await api.post('/auth/refresh', null, { headers: CSRF_HEADER });
    setAccessToken(response.data?.jwtToken);
    return response.data;
  } catch (error) {
    if (error.response?.status === 409 && !retried) {
      await wait(300);
      return askForToken(true);
    }
    throw error;
  }
};

export const refreshAccessToken = () => {
  if (!refreshing) {
    refreshing = withRefreshLock(() => askForToken()).finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

const signedOutRedirect = () => {
  // the sign-in pages and a worker's invitation link are open to signed-out visitors
  const path = window.location.pathname;
  const isOnLoginPage = path.startsWith('/auth/') || path.startsWith('/login') || path.startsWith('/join/');
  clearAccessToken();
  localStorage.removeItem('token');
  localStorage.removeItem('profiles');
  // لا نعيد التوجيه إذا كان المستخدم في صفحة تسجيل الدخول أصلاً، لتفادي حلقة إعادة توجيه
  if (!isOnLoginPage) window.location.href = '/auth/login';
};

// 1. the access token (from memory) on every request
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. answers: 401 = the access token expired, get a new one and send the request again
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // read-only mode: the subscription has ended; the banner listens and shows why
    if (error.response?.status === 402) {
      window.dispatchEvent(new CustomEvent("subscription-expired"));
    }
    const status = error.response?.status;
    const config = error.config;

    if (status === 401 && config && !config._retried && !isAuthRequest(config)) {
      config._retried = true;
      try {
        await refreshAccessToken();
      } catch (refreshError) {
        // no internet: not a sign that the login ended, keep it
        if (refreshError.response) signedOutRedirect();
        return Promise.reject(error);
      }
      config.headers.Authorization = `Bearer ${getAccessToken()}`;
      return api(config);
    }

    // still refused after a new token, or not allowed (403): the login ended
    if ((status === 401 || status === 403) && !isAuthRequest(config)
      && !config?.url?.includes('/auth/check')) {
      signedOutRedirect();
    }
    return Promise.reject(error);
  }
);

export default api;