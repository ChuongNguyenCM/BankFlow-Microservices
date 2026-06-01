export type AccountType = 'CHECKING' | 'SAVINGS';

export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface Account {
  id: number;
  ownerUserId?: number;
  accountNumber: string;
  accountType: AccountType;
  balance: string;
  currency: 'USD';
  status: AccountStatus;
  createdAt: string;
}

export interface AdminAccount extends Account {
  ownerUserId: number;
}

export interface CreateAccountRequest {
  accountType: AccountType;
  currency: 'USD';
}

export interface AccountStatusResponse {
  id: number;
  status: AccountStatus;
}
