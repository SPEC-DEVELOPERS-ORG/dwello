export type PropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'rented'
  | 'rejected'
  | 'archived';

export type PropertyType = 'apartment' | 'house' | 'studio' | 'townhouse';

export type UserRole = 'renter' | 'owner' | 'admin';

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
  propertyType: PropertyType;
  location: string;
  monthlyRent: number;
  currency: 'ETB';
  status: PropertyStatus;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  rejectionReason: string | null;
  ownerId: string;
  description: string;
  rooms: number;
  areaSqm: number;
  furnished: boolean;
  amenities: string[];
  availableFrom: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
  isVerified: boolean | null;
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

export interface OverviewData {
  pendingPropertyCount: number;
  activePropertyCount: number;
  userCount: number;
  openReportCount: number;
  pendingProperties: Property[];
  openReports: Report[];
}
