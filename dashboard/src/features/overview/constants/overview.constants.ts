import {
  Building2,
  ClipboardCheck,
  Flag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { OverviewStatistics, PropertyStatus } from '../../../types/admin.ts';

export interface LifecycleItem {
  status: PropertyStatus;
  label: string;
  color: string;
}

export const lifecycleItems: LifecycleItem[] = [
  { status: 'draft', label: 'Draft', color: '#87928B' },
  { status: 'pending_review', label: 'Pending review', color: '#B78A45' },
  { status: 'active', label: 'Active', color: '#2F654D' },
  { status: 'rented', label: 'Rented', color: '#6685A0' },
  { status: 'rejected', label: 'Rejected', color: '#B85D50' },
  { status: 'archived', label: 'Archived', color: '#A9B1AA' },
];

export interface StatisticCardConfig {
  key: keyof OverviewStatistics;
  label: string;
  detail: string;
  icon: LucideIcon;
  to: string;
  style: string;
  iconStyle: string;
}

export const overviewStatisticCards: StatisticCardConfig[] = [
  {
    key: 'pendingPropertyReviews',
    label: 'Pending reviews',
    detail: 'Submissions waiting for a decision',
    icon: ClipboardCheck,
    to: '/properties?status=pending_review',
    style: 'border-[#D9D0BD] bg-[#F4F1E8]',
    iconStyle: 'bg-white/75 text-[#80623A]',
  },
  {
    key: 'activeListings',
    label: 'Active listings',
    detail: 'Approved and currently available',
    icon: Building2,
    to: '/properties?status=active',
    style: 'border-[#DDE3DD] bg-white',
    iconStyle: 'bg-[#EAF0E9] text-[#2F654D]',
  },
  {
    key: 'totalRegisteredUsers',
    label: 'Registered users',
    detail: 'Active accounts, including administrators',
    icon: Users,
    to: '/users',
    style: 'border-[#D5E0D4] bg-[#EFF3EC]',
    iconStyle: 'bg-white/80 text-[#536F52]',
  },
  {
    key: 'openReports',
    label: 'Open reports',
    detail: 'Concerns requiring review',
    icon: Flag,
    to: '/reports?status=open',
    style: 'border-[#E4D7CD] bg-[#F5EEE8]',
    iconStyle: 'bg-white/80 text-[#98664E]',
  },
];
