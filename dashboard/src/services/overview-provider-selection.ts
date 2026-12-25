export type OverviewProviderMode = 'mock' | 'api';

export function selectOverviewProvider(
  configuredMode: string | undefined,
  isProduction: boolean,
): OverviewProviderMode {
  if (configuredMode !== undefined && configuredMode !== '' && configuredMode !== 'mock' && configuredMode !== 'api') {
    throw new Error('VITE_DATA_PROVIDER must be either "mock" or "api".');
  }

  if (isProduction && configuredMode === 'mock') {
    throw new Error('Mock overview data is disabled in production.');
  }

  if (configuredMode === 'mock' || configuredMode === 'api') return configuredMode;
  return isProduction ? 'api' : 'mock';
}
