export type UserRole = 'renter' | 'owner' | 'admin';

export type PropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'rented'
  | 'rejected'
  | 'archived';

export type PropertyType =
  | 'apartment'
  | 'condominium'
  | 'house'
  | 'villa'
  | 'studio'
  | 'room';

export type ReportReason =
  | 'scam'
  | 'fake_photos'
  | 'wrong_price'
  | 'not_available'
  | 'duplicate'
  | 'other';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  city: {
    id: number;
    name: string;
  };
  subCity: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  monthlyRent: number;
  currency: string;
  depositAmount: number | null;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number | null;
  isFurnished: boolean;
  amenities: string[];
  availableFrom: string | null;
  status: PropertyStatus;
  rejectionReason: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    fullName: string;
    isVerified: boolean;
  };
}

export interface AuthUserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isVerified: boolean;
  avatarPath: string | null;
  createdAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  tokenType: 'bearer';
}

export interface LoginResponse {
  user: AuthUserProfile;
  session: AuthSession;
}

export interface MeResponse {
  user: AuthUserProfile;
}

export interface AdministrativeUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  isVerified: boolean;
  avatarPath: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  propertyId: string;
  reporterId: string | null;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  createdAt: string;
}

export interface PropertyListParams {
  search?: string;
  status?: PropertyStatus;
  propertyType?: PropertyType;
  location?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'submittedAt' | 'monthlyRent';
  sortDirection?: 'asc' | 'desc';
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface StandardApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface UserListParams {
  search?: string;
  role?: UserRole;
  verification?: 'verified' | 'unverified';
}

export interface ReportListParams {
  search?: string;
  reason?: ReportReason;
  status?: ReportStatus;
  sortDirection?: 'asc' | 'desc';
}

export interface ApprovePropertyParams {
  propertyId: string;
}

export interface RejectPropertyParams {
  propertyId: string;
  reason: string;
}

export interface UpdateReportStatusParams {
  reportId: string;
  status: ReportStatus;
}

export type AdminOperationErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_OPERATION'
  | 'VALIDATION_ERROR';

export interface AdminOperationError {
  code: AdminOperationErrorCode;
  message: string;
  field?: string;
}

export type OperationResult<T> =
  | { success: true; data: T }
  | { success: false; error: AdminOperationError };

export interface OverviewPropertySummary {
  id: string;
  title: string;
  propertyType: PropertyType;
  city: {
    id: number;
    name: string;
  };
  subCity: string | null;
  area: string | null;
  monthlyRent: number;
  currency: string;
  status: PropertyStatus;
  submittedAt: string | null;
  createdAt: string;
  owner: {
    id: string;
    fullName: string;
    isVerified: boolean;
  };
}

export interface OverviewReportSummary {
  id: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
  details: string | null;
  property: {
    id: string;
    title: string;
    city: {
      id: number;
      name: string;
    };
    subCity: string | null;
  };
  reporter: {
    id: string;
    fullName: string;
  } | null;
}

export interface OverviewStatistics {
  pendingPropertyReviews: number;
  activeListings: number;
  totalRegisteredUsers: number;
  openReports: number;
}

export type PropertyLifecycleCounts = Record<PropertyStatus, number>;

export interface OverviewResponse {
  statistics: OverviewStatistics;
  propertyReviewQueue: OverviewPropertySummary[];
  openReportsQueue: OverviewReportSummary[];
  propertyLifecycle: PropertyLifecycleCounts;
}
