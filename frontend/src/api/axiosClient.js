import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const TOKEN_STORAGE_KEY = 'lms_access_token';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error?.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function extractErrorMessage(error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại.') {
  if (error?.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Yêu cầu tới máy chủ bị quá thời gian chờ. Vui lòng thử lại.';
  }
  if (error?.request && !error?.response) {
    return `Không thể kết nối đến máy chủ LMS (${API_BASE_URL}). Vui lòng kiểm tra backend đã khởi động chưa.`;
  }
  return fallback;
}

/**
 * Fetches every page from a paginated API endpoint capped at 50 items per request.
 */
export async function fetchAllPages(fetchPageApi, params = {}) {
  const firstRes = await fetchPageApi({ ...params, page: 1, limit: 50 });
  const firstItems = firstRes?.data || [];
  const totalPages = Math.max(1, Number(firstRes?.meta?.totalPages) || 1);
  if (totalPages === 1) {
    return firstItems;
  }

  const remainingRequests = Array.from({ length: totalPages - 1 }, (_, index) =>
    fetchPageApi({ ...params, page: index + 2, limit: 50 }),
  );
  const restResponses = await Promise.all(remainingRequests);
  return firstItems.concat(...restResponses.map((res) => res?.data || []));
}
