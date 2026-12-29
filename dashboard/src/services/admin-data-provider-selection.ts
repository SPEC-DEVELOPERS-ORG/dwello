export type AdminDataProviderMode = 'mock' | 'api';

export function selectAdminDataProvider(
  configuredMode: string | undefined,
  isProduction: boolean,
): AdminDataProviderMode {
  if (configuredMode && configuredMode !== 'mock' && configuredMode !== 'api') {
    throw new Error('VITE_ADMIN_DATA_MODE must be either "mock" or "api".');
  }
  if (isProduction && configuredMode === 'mock') {
    throw new Error('Mock dashboard data is disabled in production.');
  }
  if (configuredMode === 'mock' || configuredMode === 'api') return configuredMode;
  return isProduction ? 'api' : 'mock';
}

export const adminDataProviderMode = selectAdminDataProvider(
  import.meta.env.VITE_ADMIN_DATA_MODE,
  import.meta.env.PROD,
);
