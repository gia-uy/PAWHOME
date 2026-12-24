import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import type { ApiResult, AuthData } from "@/types/auth";

export const apiClient = axios.create({ baseURL: "/api", withCredentials: true, timeout: 20_000 });
export const directApiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")}/api` : undefined,
  withCredentials: false,
  timeout: 20_000,
});
let accessToken: string | null = null;
let refreshHandler: (() => Promise<ApiResult<AuthData>>) | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

export function setApiRefreshHandler(handler: (() => Promise<ApiResult<AuthData>>) | null) {
  refreshHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  if (accessToken && !config.url?.startsWith("/auth/")) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

directApiClient.interceptors.request.use((config) => {
  if (!directApiClient.defaults.baseURL) throw new Error("Địa chỉ API trực tiếp chưa được cấu hình.");
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!(error instanceof AxiosError) || !error.config || error.response?.status !== 401 || !refreshHandler) throw error;
  const code = error.response.data?.code;
  const config = error.config as typeof error.config & { _authRetried?: boolean };
  if (config._authRetried || config.url?.startsWith("/auth/") || !["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(code)) throw error;
  config._authRetried = true;
  const refreshed = await refreshHandler();
  if (!refreshed.success) throw error;
  config.headers.set("Authorization", `Bearer ${refreshed.data.accessToken}`);
  return apiClient.request(config);
});

function apiError<T>(error: unknown): ApiResult<T> {
  if (error instanceof AxiosError) {
    const body = error.response?.data;
    if (body && typeof body === "object" && body.success === false && typeof body.code === "string" && typeof body.message === "string") {
      return { success: false, data: null, code: body.code, message: body.message,
        errors: Array.isArray(body.errors) ? body.errors : [] };
    }
  }
  return { success: false, data: null, code: "NETWORK_ERROR", message: "Không thể kết nối. Kiểm tra đường truyền rồi thử lại.", errors: [] };
}

export async function requestApi<T>(path: string, data: unknown): Promise<ApiResult<T>> {
  try {
    const response = await apiClient.post<ApiResult<T>>(path, data);
    return response.data;
  } catch (error) {
    return apiError(error);
  }
}

export async function getApi<T>(path: string, skipAuthRetry = false): Promise<ApiResult<T>> {
  try { return (await apiClient.get<ApiResult<T>>(path, skipAuthRetry ? { _authRetried: true } as AxiosRequestConfig : undefined)).data; }
  catch (error) { return apiError(error); }
}

export async function patchApi<T>(path: string, data: unknown): Promise<ApiResult<T>> {
  try { return (await apiClient.patch<ApiResult<T>>(path, data)).data; }
  catch (error) { return apiError(error); }
}

export async function deleteApi<T>(path: string): Promise<ApiResult<T>> {
  try { return (await apiClient.delete<ApiResult<T>>(path)).data; }
  catch (error) { return apiError(error); }
}
