export type TransactionType = 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER';

export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'FLAGGED';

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

export interface Transaction {
  id: number;
  referenceNumber: string;
  type: TransactionType;
  amount: string;
  currency: 'USD';
  status: TransactionStatus;
  description?: string | null;
  senderAccountId?: number | null;
  receiverAccountId?: number | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface DepositRequest {
  accountId: number;
  amount: string;
  description?: string;
}

export interface WithdrawRequest {
  accountId: number;
  amount: string;
  description?: string;
}

export interface TransferRequest {
  fromAccountId: number;
  toAccountNumber: string;
  amount: string;
  description?: string;
}
