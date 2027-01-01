import createFetchClient, { type Middleware } from "openapi-fetch";
import createClient from "openapi-react-query";

import type { ApiErrorBody, TokenPair } from "@/types/api";
import type { paths } from "@/types/api.generated";
import { ApiClientError } from "@/utils/api-errors";
import { tokenStorage } from "@/utils/token-storage";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:4000";

let onAuthExpiredListener: (() => void) | null = null;
let activeRefreshPromise: Promise<TokenPair | null> | null = null;

export function setOnAuthExpiredListener(listener: (() => void) | null) {
  onAuthExpiredListener = listener;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  isFormData?: boolean;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function parseErrorBody(
  status: number,
  data: unknown,
): ApiClientError {
  if (data && typeof data === "object" && "error" in data) {
    const body = data as Partial<ApiErrorBody>;
    if (body.error?.code) {
      return new ApiClientError(
        body.error.code,
        status,
        body.error.message ?? `HTTP ${status}`,
        body.error.details,
      );
    }
  }
  return new ApiClientError(
    status === 401 ? "UNAUTHORIZED" : "INTERNAL_SERVER_ERROR",
    status,
    `HTTP ${status}`,
  );
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const data = (await response.json()) as unknown;
    return parseErrorBody(response.status, data);
  } catch {
    // Response is not JSON
  }
  return new ApiClientError(
    response.status === 401 ? "UNAUTHORIZED" : "INTERNAL_SERVER_ERROR",
    response.status,
    `HTTP ${response.status}`,
  );
}

async function refreshAccessToken(): Promise<TokenPair | null> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const { refreshToken } = await tokenStorage.getTokens();
      if (!refreshToken) {
        return null;
      }

      const response = await fetch(buildUrl("/api/v1/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await tokenStorage.clearTokens();
        return null;
      }

      const pair = (await response.json()) as TokenPair;
      if (!pair.accessToken || !pair.refreshToken) {
        await tokenStorage.clearTokens();
        return null;
      }

      await tokenStorage.setTokens(pair.accessToken, pair.refreshToken);
      return pair;
    } catch {
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

const NON_REFRESHABLE_AUTH_CODES = new Set([
  "REFRESH_REVOKED",
  "TOKEN_REVOKED",
  "SESSION_INVALIDATED",
]);

const PUBLIC_ENDPOINT_PREFIXES = [
  "/health",
  "/api/v1/app-settings",
  "/api/v1/geo/",
  "/api/v1/auth/customer/",
  "/api/v1/auth/refresh",
  "/api/v1/customer/delivery-areas",
  "/api/v1/customer/banners",
  "/api/v1/customer/categories",
  "/api/v1/customer/home",
  "/api/v1/customer/stores",
  "/api/v1/customer/products",
] as const;

function isPublicRequestPath(url: string): boolean {
  try {
    const pathname = new URL(url).pathname;
    return PUBLIC_ENDPOINT_PREFIXES.some((prefix) =>
      pathname.startsWith(prefix),
    );
  } catch {
    return false;
  }
}

const retryRequestMap = new WeakMap<Request, Request>();

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (isPublicRequestPath(request.url)) {
      return request;
    }

    const { accessToken } = await tokenStorage.getTokens();
    if (accessToken && !request.headers.has("Authorization")) {
      request.headers.set("Authorization", `Bearer ${accessToken}`);
    }

    try {
      retryRequestMap.set(request, request.clone());
    } catch {
      // Request cloning may be unsupported for certain body types
    }

    return request;
  },

  async onResponse({ request, response }) {
    if (response.status !== 401 || isPublicRequestPath(request.url)) {
      return response;
    }

    try {
      const initialErr = await parseErrorResponse(response.clone());
      if (NON_REFRESHABLE_AUTH_CODES.has(initialErr.code)) {
        await tokenStorage.clearTokens();
        onAuthExpiredListener?.();
        return response;
      }
    } catch {
      // Proceed to refresh attempt if cloning fails
    }

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      await tokenStorage.clearTokens();
      onAuthExpiredListener?.();
      return response;
    }

    const retryBase = retryRequestMap.get(request);
    retryRequestMap.delete(request);

    const retryHeaders = new Headers(
      retryBase ? retryBase.headers : request.headers,
    );
    retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);

    const retried = await fetch(
      retryBase
        ? new Request(retryBase, { headers: retryHeaders })
        : new Request(request.url, {
            method: request.method,
            headers: retryHeaders,
          }),
    );

    if (retried.status === 401) {
      await tokenStorage.clearTokens();
      onAuthExpiredListener?.();
    }

    return retried;
  },
};

export const apiFetchClient = createFetchClient<paths>({
  baseUrl: API_BASE_URL,
  headers: {
    Accept: "application/json",
  },
});

apiFetchClient.use(authMiddleware);

export const $api = createClient(apiFetchClient);

export function unwrapApiResult<T>(result: {
  data?: T;
  error?: unknown;
  response: Response;
}): T {
  if (result.error !== undefined || !result.response.ok) {
    throw parseErrorBody(result.response.status, result.error);
  }
  return result.data as T;
}

function sendFormDataXhr(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: FormData,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    xhr.onload = () => {
      const responseText = xhr.responseText ?? "";
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        json: async () => JSON.parse(responseText) as unknown,
      } as Response);
    };
    xhr.onerror = () => {
      reject(new TypeError("Network request failed"));
    };
    xhr.ontimeout = () => {
      reject(new TypeError("Network request failed"));
    };
    xhr.send(body);
  });
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    auth = true,
    isFormData = false,
  } = options;
  const url = buildUrl(path, query);

  const execute = async (tokenOverride?: string | null): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (!isFormData && body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      const token =
        tokenOverride ?? (await tokenStorage.getTokens()).accessToken;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    if (isFormData && body instanceof FormData) {
      return sendFormDataXhr(url, method, headers, body);
    }

    return fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };

  let response = await execute();

  if (response.status === 401 && auth) {
    const initialErr = await parseErrorResponse(response);
    if (NON_REFRESHABLE_AUTH_CODES.has(initialErr.code)) {
      await tokenStorage.clearTokens();
      onAuthExpiredListener?.();
      throw initialErr;
    }

    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await execute(refreshed.accessToken);
    } else {
      await tokenStorage.clearTokens();
      onAuthExpiredListener?.();
      throw initialErr;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      await tokenStorage.clearTokens();
      onAuthExpiredListener?.();
    }
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
