import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AdminMonitoringService } from './admin-monitoring.service';

describe('AdminMonitoringService', () => {
  let service: AdminMonitoringService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AdminMonitoringService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads paginated fraud alerts', () => {
    service.getFraudAlerts(1, 10).subscribe((response) => {
      expect(response.data[0].riskLevel).toBe('HIGH');
      expect(response.page.number).toBe(1);
    });

    const request = httpTesting.expectOne(
      (candidate) =>
        candidate.url === '/api/admin/fraud-alerts' &&
        candidate.params.get('page') === '1' &&
        candidate.params.get('size') === '10' &&
        candidate.params.get('sort') === 'createdAt,desc'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Fraud alerts loaded successfully',
      data: [
        {
          id: 1,
          referenceNumber: 'TXN-2026-000003',
          actorUserId: 1,
          senderAccountId: 1,
          receiverAccountId: 2,
          amount: 1200.0,
          riskLevel: 'HIGH',
          reason: 'Transfer amount exceeds large transfer threshold',
          status: 'OPEN',
          createdAt: '2026-05-03T10:10:00Z'
        }
      ],
      page: {
        number: 1,
        size: 10,
        totalElements: 11,
        totalPages: 2
      }
    });
  });

  it('reviews a fraud alert and trims blank notes', () => {
    service
      .reviewFraudAlert(1, {
        status: 'DISMISSED',
        reviewNote: '   '
      })
      .subscribe((response) => {
        expect(response.status).toBe('DISMISSED');
      });

    const request = httpTesting.expectOne('/api/admin/fraud-alerts/1/review');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      status: 'DISMISSED'
    });
    request.flush({
      success: true,
      message: 'Fraud alert reviewed successfully',
      data: {
        id: 1,
        status: 'DISMISSED',
        reviewedAt: '2026-05-03T11:00:00Z'
      }
    });
  });

  it('loads paginated audit logs', () => {
    service.getAuditLogs().subscribe((response) => {
      expect(response.data[0].action).toBe('TRANSFER_SUCCESS');
      expect(response.page.totalElements).toBe(1);
    });

    const request = httpTesting.expectOne(
      (candidate) =>
        candidate.url === '/api/admin/audit-logs' &&
        candidate.params.get('page') === '0' &&
        candidate.params.get('size') === '20' &&
        candidate.params.get('sort') === 'createdAt,desc'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Audit logs loaded successfully',
      data: [
        {
          id: 1,
          actorUserId: 1,
          action: 'TRANSFER_SUCCESS',
          entityType: 'TRANSACTION',
          entityId: '3',
          details: 'Transfer completed successfully',
          correlationId: 'corr-1',
          createdAt: '2026-05-03T10:10:00Z'
        }
      ],
      page: {
        number: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1
      }
    });
  });
});
