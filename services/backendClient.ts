const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'qore_access_token';

export const getApiUrl = (path: string): string => `${API_BASE}${path}`;

export const getAccessToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export const setAccessToken = (token: string | null): void => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(getApiUrl(path), {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach backend server on port 8000. Start FastAPI (backend/main.py) and try again.',
      0
    );
  }

  if (!response.ok) {
    let detail = '';
    const rawText = await response.text().catch(() => '');
    if (rawText) {
      try {
        const body = JSON.parse(rawText);
        detail = body.detail || body.message || '';
      } catch {
        detail = '';
      }
    }

    if (!detail && response.status >= 500) {
      detail =
        'Backend server is unreachable or encountered an error (port 8000). Ensure FastAPI is running.';
    } else if (!detail) {
      detail = `Request failed (${response.status})`;
    }

    throw new ApiError(detail, response.status);
  }

  return response.json() as Promise<T>;
}

export async function aiGenerateText(params: {
  prompt: string;
  model?: string;
  jsonMode?: boolean;
  systemInstruction?: string;
}): Promise<string | null> {
  try {
    const res = await apiFetch<{ text: string }>('/api/ai/generate', {
      method: 'POST',
      body: JSON.stringify({
        prompt: params.prompt,
        model: params.model || 'gemini-2.0-flash',
        json_mode: Boolean(params.jsonMode),
        system_instruction: params.systemInstruction,
      }),
    });
    return res.text || null;
  } catch {
    return null;
  }
}
