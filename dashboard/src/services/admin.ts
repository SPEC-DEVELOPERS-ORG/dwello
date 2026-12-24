import { ApiError } from '../lib/api/api-errors.ts';

export class AdminIntegrationUnavailableError extends ApiError {
  constructor() {
    super(
      501,
      'ADMIN_INTEGRATION_UNAVAILABLE',
      'Administrative data endpoints are not available in the backend.',
    );
  }
}

export const adminService = {
  async getOverview(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async listProperties(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async getProperty(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async approveProperty(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async rejectProperty(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async listUsers(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async getUser(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async listReports(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async getReport(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
  async updateReportStatus(): Promise<never> {
    throw new AdminIntegrationUnavailableError();
  },
};
