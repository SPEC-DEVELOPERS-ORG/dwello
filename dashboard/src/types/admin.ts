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

export interface CitySummary {
  id: number;
  name: string;
  region?: string;
  isActive?: boolean;
}

export interface PropertyOwnerSummary {
  id: string;
  fullName: string;
  isVerified: boolean;
  email?: string | null;
  phone?: string | null;
  createdAt?: string | null;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  city: CitySummary;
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
  owner: PropertyOwnerSummary;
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
  verifiedAt: string | null;
  removedAt: string | null;
  removalReason: string | null;
  createdAt: string;
}

export interface OwnerPropertyPhoto {
  id: string;
  url: string | null;
  position: number;
}

export interface OwnerPropertyListing {
  id: string;
  title: string;
  subCity: string | null;
  area: string | null;
  city: CitySummary;
  monthlyRent: number;
  currency: string;
  status: PropertyStatus;
  photos: OwnerPropertyPhoto[];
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

export interface ReportPersonSummary {
  id: string;
  fullName: string;
}

export interface AdminReport {
  id: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
  property: {
    id: string;
    title: string;
    status: PropertyStatus;
    city: {
      id: number;
      name: string;
    };
    subCity: string | null;
    owner: ReportPersonSummary & {
      isVerified: boolean;
    };
  };
  reporter: ReportPersonSummary | null;
  reviewedBy: ReportPersonSummary | null;
  reviewedAt: string | null;
  resolutionNote: string | null;
}

export interface PropertyListParams {
  cityId?: number;
  subCity?: string;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  furnished?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface AdminPropertyListParams {
  search?: string;
  status?: PropertyStatus;
  propertyType?: PropertyType;
  cityId?: number;
  sort?: 'createdAt' | 'updatedAt' | 'submittedAt' | 'monthlyRent';
  sortDirection?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface PropertiesPageResult {
  data: AdministrativePropertyDetail[];
  pagination: PaginationMeta;
  totalProperties: number;
  pendingPropertyCount: number;
}

export interface ApproveAdministrativePropertyResult {
  property: AdministrativePropertyDetail;
}

export interface RejectAdministrativePropertyResult {
  property: AdministrativePropertyDetail;
}

export interface PropertyImage {
  id: string;
  url: string | null;
  position: number;
}

export interface PropertyReviewerSummary {
  id: string;
  fullName: string;
}

export interface PropertyModerationDetails {
  submittedAt: string | null;
  reviewedBy: PropertyReviewerSummary | null;
  reviewedAt: string | null;
}

export interface AdministrativePropertyDetail
  extends Property,
    PropertyModerationDetails {
  images: PropertyImage[];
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
  account?: 'active' | 'removed' | 'all';
  page?: number;
  pageSize?: number;
}

export interface UserStatistics {
  totalUsers: number;
  owners: number;
  renters: number;
  administrators: number;
  removedAccounts: number;
}

export interface ReportListParams {
  search?: string;
  reason?: ReportReason;
  status?: ReportStatus;
  propertyId?: string;
  sortDirection?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface ReportsOverviewCounts {
  total: number;
  open: number;
  reviewing: number;
  resolved: number;
  dismissed: number;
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
