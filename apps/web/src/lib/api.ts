import axios from "axios";


export const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});


let accessToken: string | null = null;

let refreshPromise: Promise<string> | null = null;

let isRefreshing = false;

let resolveRefresh: ((token: string) => void) | null = null;

let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];


const AUTH_CHANNEL = "otk_auth";

const tokenChannel: BroadcastChannel | null =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel(AUTH_CHANNEL)
    : null;


export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}


function broadcastToken(token: string) {
  tokenChannel?.postMessage({ type: "token", token });
}

export function broadcastLogout() {
  tokenChannel?.postMessage({ type: "logout" });
}

function handleChannelMessage(event: MessageEvent) {
  const message = event.data as { type?: string; token?: unknown } | null;
  if (!message || typeof message !== "object") return;

  if (message.type === "token" && typeof message.token === "string") {
    setAccessToken(message.token);
    if (resolveRefresh) {
      resolveRefresh(message.token);
      resolveRefresh = null;
    }
  } else if (message.type === "logout") {
    setAccessToken(null);
    window.location.href = "/login";
  }
}

tokenChannel?.addEventListener("message", handleChannelMessage);


export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    setAccessToken(null);
    refreshPromise = new Promise<string>((resolve, reject) => {
      resolveRefresh = resolve;
      axios
        .post("/api/auth/refresh", {}, { withCredentials: true })
        .then(({ data }) => {
          const token = data.data.token as string;
          setAccessToken(token);
          broadcastToken(token);
          resolve(token);
        })
        .catch(reject)
        .finally(() => {
          refreshPromise = null;
          resolveRefresh = null;
        });
    });
  }
  return refreshPromise;
}


function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((promise) => {
    if (token) {
      promise.resolve(token);
    } else {
      promise.reject(error);
    }
  });

  failedQueue = [];
}


const NO_RETRY_AUTH = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/2fa/verify",
];


api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});


api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.data?.error) {
      error.message = error.response.data.error;
    }

    const originalRequest = error.config;

    const url = originalRequest?.url ?? "";

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !NO_RETRY_AUTH.some((suffix) => url.includes(suffix))
    ) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }


      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();

        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        processQueue(null, newToken);

        return api(originalRequest);
      } catch (refreshError) {
        if (accessToken) {
          // Another tab rotated the session while we refreshed; adopt its token.
          processQueue(null, accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }

        processQueue(refreshError, null);

        setAccessToken(null);

        window.location.href = "/login";

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }


    return Promise.reject(error);
  },
);
