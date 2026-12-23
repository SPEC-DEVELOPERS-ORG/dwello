import { Building2, Flag, LayoutDashboard, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavigationItem {
  label: string;
  path: '/overview' | '/properties' | '/users' | '/reports';
  icon: LucideIcon;
}

export const navigationItems: NavigationItem[] = [
  { label: 'Overview', path: '/overview', icon: LayoutDashboard },
  { label: 'Properties', path: '/properties', icon: Building2 },
  { label: 'Users', path: '/users', icon: Users },
  { label: 'Reports', path: '/reports', icon: Flag },
];

export function getPageTitle(pathname: string): string {
  return (
    navigationItems.find((item) => item.path === pathname)?.label ?? 'Dwello Admin'
  );
}
