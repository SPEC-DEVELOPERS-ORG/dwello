import type { UserStatistics } from '../../types/admin.ts';

const statistics: UserStatistics = {
  totalUsers: 100,
  owners: 30,
  renters: 65,
  administrators: 5,
  removedAccounts: 8,
};

export async function getMockUserStatistics(): Promise<UserStatistics> {
  return { ...statistics };
}
