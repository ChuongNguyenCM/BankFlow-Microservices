import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  ApiResponse,
  DepositRequest,
  PaginatedApiResponse,
  PaginatedData,
  Transaction,
  TransferRequest,
  WithdrawRequest
} from './transaction.models';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private readonly http = inject(HttpClient);

  deposit(request: DepositRequest): Observable<Transaction> {
    return this.http
      .post<ApiResponse<Transaction>>(
        '/api/transactions/deposit',
        this.withoutEmptyDescription(request),
        this.withIdempotencyKey()
      )
      .pipe(map((response) => response.data));
  }

  withdraw(request: WithdrawRequest): Observable<Transaction> {
    return this.http
      .post<ApiResponse<Transaction>>(
        '/api/transactions/withdraw',
        this.withoutEmptyDescription(request),
        this.withIdempotencyKey()
      )
      .pipe(map((response) => response.data));
  }

  transfer(request: TransferRequest): Observable<Transaction> {
    return this.http
      .post<ApiResponse<Transaction>>(
        '/api/transactions/transfer',
        this.withoutEmptyDescription(request),
        this.withIdempotencyKey()
      )
      .pipe(map((response) => response.data));
  }

  getMyTransactions(page = 0, size = 20): Observable<PaginatedData<Transaction>> {
    return this.http
      .get<PaginatedApiResponse<Transaction>>('/api/transactions/me', {
        params: {
          page,
          size,
          sort: 'createdAt,desc'
        }
      })
      .pipe(map((response) => ({ data: response.data, page: response.page })));
  }

  getTransaction(transactionId: number): Observable<Transaction> {
    return this.http
      .get<ApiResponse<Transaction>>(`/api/transactions/${transactionId}`)
      .pipe(map((response) => response.data));
  }

  getAdminTransactions(page = 0, size = 20): Observable<PaginatedData<Transaction>> {
    return this.http
      .get<PaginatedApiResponse<Transaction>>('/api/admin/transactions', {
        params: {
          page,
          size,
          sort: 'createdAt,desc'
        }
      })
      .pipe(map((response) => ({ data: response.data, page: response.page })));
  }

  private withoutEmptyDescription<T extends { description?: string }>(request: T): T {
    const description = request.description?.trim();

    if (!description) {
      const { description: _description, ...withoutDescription } = request;
      return withoutDescription as T;
    }

    return {
      ...request,
      description
    };
  }

  private withIdempotencyKey(): { headers: Record<string, string> } {
    return {
      headers: {
        'Idempotency-Key': this.createIdempotencyKey()
      }
    };
  }

  private createIdempotencyKey(): string {
    if (globalThis.crypto?.randomUUID) {
      return globalThis.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}
