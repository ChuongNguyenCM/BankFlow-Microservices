import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';

import {
  ApiResponse,
  AuthResponse,
  CurrentUser,
  LoginRequest,
  RegisteredUser,
  RegisterRequest,
  UserRole
} from './auth.models';

const TOKEN_STORAGE_KEY = 'bankflow.accessToken';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenState = signal<string | null>(this.readStoredToken());
  private readonly currentUserState = signal<CurrentUser | null>(null);

  readonly currentUser = this.currentUserState.asReadonly();
  readonly token = this.tokenState.asReadonly();
  readonly isAuthenticated = computed(() => this.tokenState() !== null);

  register(request: RegisterRequest): Observable<ApiResponse<RegisteredUser>> {
    return this.http.post<ApiResponse<RegisteredUser>>('/api/auth/register', request);
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>('/api/auth/login', request).pipe(
      map((response) => response.data),
      tap((authResponse) => {
        this.storeToken(authResponse.accessToken);
        this.currentUserState.set({
          ...authResponse.user,
          phoneNumber: '',
          status: 'ACTIVE'
        });
      })
    );
  }

  loadCurrentUser(): Observable<CurrentUser> {
    return this.http.get<ApiResponse<CurrentUser>>('/api/auth/me').pipe(
      map((response) => response.data),
      tap((user) => this.currentUserState.set(user))
    );
  }

  ensureAuthenticated(requiredRole?: UserRole): Observable<boolean> {
    if (!this.tokenState()) {
      return of(false);
    }

    const existingUser = this.currentUserState();
    if (existingUser) {
      return of(this.hasRequiredRole(existingUser, requiredRole));
    }

    return this.loadCurrentUser().pipe(
      map((user) => this.hasRequiredRole(user, requiredRole)),
      catchError(() => {
        this.logout();
        return of(false);
      })
    );
  }

  logout(): void {
    this.clearStoredToken();
    this.tokenState.set(null);
    this.currentUserState.set(null);
  }

  private hasRequiredRole(user: CurrentUser, requiredRole?: UserRole): boolean {
    return requiredRole ? user.role === requiredRole : true;
  }

  private storeToken(token: string): void {
    this.storage()?.setItem(TOKEN_STORAGE_KEY, token);
    this.tokenState.set(token);
  }

  private readStoredToken(): string | null {
    return this.storage()?.getItem(TOKEN_STORAGE_KEY) ?? null;
  }

  private clearStoredToken(): void {
    this.storage()?.removeItem(TOKEN_STORAGE_KEY);
  }

  private storage(): Storage | null {
    try {
      if (typeof localStorage === 'undefined') {
        return null;
      }

      const storage = localStorage as Partial<Storage>;
      if (
        typeof storage.getItem !== 'function' ||
        typeof storage.setItem !== 'function' ||
        typeof storage.removeItem !== 'function'
      ) {
        return null;
      }

      return localStorage;
    } catch {
      return null;
    }
  }
}
