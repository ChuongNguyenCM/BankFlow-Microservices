export type UserRole = 'USER' | 'ADMIN';

export type UserStatus = 'ACTIVE' | 'LOCKED' | 'DISABLED';

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  status: number;
  path: string;
  timestamp: string;
  errors: Record<string, string>;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisteredUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface CurrentUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: AuthUser;
}
