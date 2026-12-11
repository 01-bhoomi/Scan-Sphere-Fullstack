import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// safe localStorage helpers (they never crash the app)
export const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      // ignore
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      // ignore
    }
  },
};

export const api = axios.create({ baseURL: `${API_URL}/api` });

// 1) every request carries the access token
api.interceptors.request.use((config) => {
  const token = storage.get("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 2) if the access token expired (401), get a new one with the refresh token and retry once
let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response && error.response.status;
    const url = (original && original.url) || "";
    const isAuthCall =
      url.includes("/auth/login") ||
      url.includes("/auth/signup") ||
      url.includes("/auth/refresh") ||
      url.includes("/public/");
    const refreshToken = storage.get("refreshToken");

    if (status === 401 && original && !original._retry && !isAuthCall && refreshToken) {
      original._retry = true;
      try {
        if (!refreshing) {
          refreshing = axios
            .post(`${API_URL}/api/auth/refresh`, { refreshToken })
            .finally(() => {
              refreshing = null;
            });
        }
        const { data } = await refreshing;
        storage.set("accessToken", data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        storage.remove("accessToken");
        storage.remove("refreshToken");
        window.dispatchEvent(new Event("auth:logout"));
      }
    }
    return Promise.reject(error);
  }
);

// turns any error into a short message for the user
export const getErrorMessage = (error) =>
  (error.response && error.response.data && error.response.data.message) ||
  "Cannot reach the server. Is the backend running?";