export type PropertiesProviderMode = 'mock' | 'api';

export function selectPropertiesProvider(
  configuredMode: string | undefined,
  isProduction: boolean,
): PropertiesProviderMode {
  if (configuredMode && configuredMode !== 'mock' && configuredMode !== 'api') {
    throw new Error('VITE_ADMIN_DATA_MODE must be either "mock" or "api".');
  }
  if (isProduction && configuredMode === 'mock') {
    throw new Error('Mock administrative data is disabled in production.');
  }
  if (configuredMode === 'mock' || configuredMode === 'api') return configuredMode;
  return isProduction ? 'api' : 'mock';
}
