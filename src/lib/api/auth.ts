export async function prepareSanctumCsrf(fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetcher("/sanctum/csrf-cookie", {
      credentials: "same-origin",
      cache: "no-store",
    });

    return response.ok;
  } catch {
    return false;
  }
}

export async function fetchWithSanctumCsrf(
  input: RequestInfo | URL,
  init: RequestInit,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  await prepareSanctumCsrf(fetcher);
  return fetcher(input, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
  });
}
