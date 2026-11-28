import type { ApiConfigResponse, SearchApiResponse, UserProfile } from '@deal/domain';

/** 本地 API 地址：真机调试时改成电脑局域网 IP（如 http://192.168.1.10:8787） */
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:8787';

async function request<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal });
    const text = await response.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!response.ok) {
      const message =
        (json as { error?: string } | null)?.error ??
        `API ${response.status} ${response.statusText}`;
      throw new Error(message);
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

/** 真实搜索：调用本地 API（联盟适配层 / mock 回退） */
export function fetchSearch(query: string, profile: UserProfile): Promise<SearchApiResponse> {
  return request<SearchApiResponse>(
    '/api/search',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, profile }),
    },
    25_000,
  );
}

/** 查看后端配置：哪些平台/LLM 已配置 */
export function fetchApiConfig(): Promise<ApiConfigResponse> {
  return request<ApiConfigResponse>('/api/config', {}, 4_000);
}
