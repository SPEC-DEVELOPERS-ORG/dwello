import { axiosInstance } from './axios-instance.ts';
import { installAuthInterceptors } from './auth-interceptors.ts';

installAuthInterceptors(axiosInstance);

export { axiosInstance as apiClient } from './axios-instance.ts';
export { refreshStoredSession, setAuthUserUpdateHandler } from './auth-interceptors.ts';
export { ApiError, normalizeApiError } from './api-errors.ts';
