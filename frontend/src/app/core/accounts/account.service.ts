import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  Account,
  AccountStatusResponse,
  AdminAccount,
  ApiResponse,
  CreateAccountRequest
} from './account.models';

@Injectable({
  providedIn: 'root'
})
export class AccountService {
  private readonly http = inject(HttpClient);

  getMyAccounts(): Observable<Account[]> {
    return this.http
      .get<ApiResponse<Account[]>>('/api/accounts/me')
      .pipe(map((response) => response.data));
  }

  createAccount(request: CreateAccountRequest): Observable<Account> {
    return this.http
      .post<ApiResponse<Account>>('/api/accounts', request)
      .pipe(map((response) => response.data));
  }

  getAccount(accountId: number): Observable<Account> {
    return this.http
      .get<ApiResponse<Account>>(`/api/accounts/${accountId}`)
      .pipe(map((response) => response.data));
  }

  getAdminAccounts(): Observable<AdminAccount[]> {
    return this.http
      .get<ApiResponse<AdminAccount[]>>('/api/admin/accounts')
      .pipe(map((response) => response.data));
  }

  freezeAccount(accountId: number): Observable<AccountStatusResponse> {
    return this.http
      .patch<ApiResponse<AccountStatusResponse>>(`/api/admin/accounts/${accountId}/freeze`, {})
      .pipe(map((response) => response.data));
  }

  unfreezeAccount(accountId: number): Observable<AccountStatusResponse> {
    return this.http
      .patch<ApiResponse<AccountStatusResponse>>(`/api/admin/accounts/${accountId}/unfreeze`, {})
      .pipe(map((response) => response.data));
  }
}
