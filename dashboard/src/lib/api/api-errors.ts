import axios from 'axios';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function readErrorBody(body: unknown): unknown {
  if (typeof body !== 'string' || !body.trim()) return body;

  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

export function normalizeApiError(error: unknown): Error {
  if (error instanceof ApiError) return error;
  if (axios.isCancel(error)) return error;

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const body = readErrorBody(error.response.data);
      if (body !== null && typeof body === 'object' && 'error' in body) {
        const standard = body.error;
        if (standard !== null && typeof standard === 'object' && 'code' in standard && 'message' in standard) {
          const apiError = standard as { code: unknown; message: unknown; details?: unknown };
          if (typeof apiError.code === 'string' && typeof apiError.message === 'string') {
            return new ApiError(
              error.response.status,
              apiError.code,
              apiError.message,
              apiError.details,
            );
          }
        }
      }

      if (typeof body === 'string' && body.trim()) {
        return new ApiError(
          error.response.status,
          'INVALID_RESPONSE',
          'The server returned an invalid response.',
        );
      }

      return new ApiError(
        error.response.status,
        'REQUEST_FAILED',
        'The request could not be completed.',
      );
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError(0, 'TIMEOUT_ERROR', 'The request timed out. Please try again.');
    }

    return new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the Dwello server.');
  }

  if (error instanceof Error) return new ApiError(0, 'REQUEST_FAILED', error.message);
  return new ApiError(0, 'REQUEST_FAILED', 'The request could not be completed.');
}
