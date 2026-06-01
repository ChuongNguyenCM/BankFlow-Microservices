import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  AuditLog,
  FraudAlert,
  PaginatedApiResponse,
  PaginatedData,
  ReviewFraudAlertRequest,
  ReviewFraudAlertResponse
} from './admin-monitoring.models';

@Injectable({
  providedIn: 'root'
})
export class AdminMonitoringService {
  private readonly http = inject(HttpClient);

  getFraudAlerts(page = 0, size = 20): Observable<PaginatedData<FraudAlert>> {
    return this.http
      .get<PaginatedApiResponse<FraudAlert>>('/api/admin/fraud-alerts', {
        params: {
          page,
          size,
          sort: 'createdAt,desc'
        }
      })
      .pipe(map((response) => ({ data: response.data, page: response.page })));
  }

  reviewFraudAlert(
    fraudAlertId: number,
    request: ReviewFraudAlertRequest
  ): Observable<ReviewFraudAlertResponse> {
    return this.http
      .patch<{ success: true; message: string; data: ReviewFraudAlertResponse }>(
        `/api/admin/fraud-alerts/${fraudAlertId}/review`,
        this.withoutEmptyReviewNote(request)
      )
      .pipe(map((response) => response.data));
  }

  getAuditLogs(page = 0, size = 20): Observable<PaginatedData<AuditLog>> {
    return this.http
      .get<PaginatedApiResponse<AuditLog>>('/api/admin/audit-logs', {
        params: {
          page,
          size,
          sort: 'createdAt,desc'
        }
      })
      .pipe(map((response) => ({ data: response.data, page: response.page })));
  }

  private withoutEmptyReviewNote(request: ReviewFraudAlertRequest): ReviewFraudAlertRequest {
    const reviewNote = request.reviewNote?.trim();

    if (!reviewNote) {
      const { reviewNote: _reviewNote, ...withoutReviewNote } = request;
      return withoutReviewNote;
    }

    return {
      ...request,
      reviewNote
    };
  }
}
