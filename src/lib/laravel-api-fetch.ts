import { buildLaravelApiUrl } from "@/lib/laravel-api-url";

export type LaravelApiFetchOptions = Omit<RequestInit, "cache"> & {
  backendBaseUrl?: string;
  fetcher?: typeof fetch;
};

export class LaravelApiError extends Error {
  constructor(readonly status: number) {
    super(`Laravel API request failed with status ${status}.`);
    this.name = "LaravelApiError";
  }
}

export async function fetchLaravelApiJson<T>(
  pathname: string,
  options: LaravelApiFetchOptions = {},
): Promise<T | null> {
  const url = buildLaravelApiUrl(pathname, options.backendBaseUrl);
  if (!url) return null;

  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  const { fetcher = fetch, ...requestInit } = options;
  delete requestInit.backendBaseUrl;
  const response = await fetcher(url, {
    ...requestInit,
    cache: "no-store",
    headers,
  });

  if (!response.ok) {
    throw new LaravelApiError(response.status);
  }

  return (await response.json()) as T;
}
