export type FraudRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type FraudAlertStatus = 'OPEN' | 'REVIEWED' | 'DISMISSED' | 'CONFIRMED';

export type FraudAlertReviewStatus = Exclude<FraudAlertStatus, 'OPEN'>;

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface PageMetadata {
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  page: PageMetadata;
}

export interface PaginatedData<T> {
  data: T[];
  page: PageMetadata;
}

export interface FraudAlert {
  id: number;
  referenceNumber: string;
  actorUserId: number;
  senderAccountId: number;
  receiverAccountId: number;
  amount: string | number;
  riskLevel: FraudRiskLevel;
  reason: string;
  status: FraudAlertStatus;
  reviewedByAdminId?: number | null;
  createdAt: string;
}

export interface ReviewFraudAlertRequest {
  status: FraudAlertReviewStatus;
  reviewNote?: string;
}

export interface ReviewFraudAlertResponse {
  id: number;
  status: FraudAlertReviewStatus;
  reviewedAt: string;
}

export interface AuditLog {
  id: number;
  actorUserId?: number | null;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  correlationId?: string | null;
  createdAt: string;
}
