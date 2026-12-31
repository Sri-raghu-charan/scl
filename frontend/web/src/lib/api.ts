export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | undefined,
    message: string,
    public readonly requestId?: string,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { csrfToken?: string } = {},
): Promise<T> {
  const { csrfToken, headers, ...rest } = init;
  const res = await fetch(`/api/v1${path}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      ...(headers ?? {}),
    },
  });

  if (!res.ok) {
    let title = res.statusText || "Request failed";
    let code: string | undefined;
    let requestId: string | undefined;
    try {
      const body = (await res.json()) as {
        title?: string;
        detail?: string;
        code?: string;
        requestId?: string;
      };
      title = body.detail ?? body.title ?? title;
      code = body.code;
      requestId = body.requestId;
    } catch {
      // Keep status text fallback
    }
    throw new ApiError(res.status, code, title, requestId);
  }

  return (await res.json()) as T;
}
