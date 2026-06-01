import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { FraudAlertsPageComponent } from './fraud-alerts-page.component';

describe('FraudAlertsPageComponent', () => {
  let fixture: ComponentFixture<FraudAlertsPageComponent>;
  let adminMonitoringService: {
    getFraudAlerts: ReturnType<typeof vi.fn>;
    reviewFraudAlert: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    adminMonitoringService = {
      getFraudAlerts: vi.fn().mockReturnValue(
        of({
          data: [fraudAlertFixture({ id: 1, status: 'OPEN' })],
          page: {
            number: 0,
            size: 20,
            totalElements: 1,
            totalPages: 1
          }
        })
      ),
      reviewFraudAlert: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [FraudAlertsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminMonitoringService,
          useValue: adminMonitoringService as unknown as AdminMonitoringService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FraudAlertsPageComponent);
    fixture.detectChanges();
  });

  it('renders loaded fraud alerts and pagination metadata', () => {
    expect(adminMonitoringService.getFraudAlerts).toHaveBeenCalledWith(0);
    expect(fixture.nativeElement.textContent).toContain('Transfer amount exceeds');
    expect(fixture.nativeElement.textContent).toContain('HIGH');
    expect(fixture.nativeElement.textContent).toContain('TXN-2026-000003');
    expect(fixture.nativeElement.textContent).toContain('$1,200.00');
    expect(fixture.nativeElement.textContent).toContain('Page 1 of 1');
  });

  it('reviews open fraud alerts', () => {
    adminMonitoringService.reviewFraudAlert.mockReturnValue(
      of({
        id: 1,
        status: 'REVIEWED',
        reviewedAt: '2026-05-03T11:00:00Z'
      })
    );

    const reviewButton = fixture.nativeElement.querySelector(
      '[data-testid="review-alert-1"]'
    ) as HTMLButtonElement;
    reviewButton.click();
    fixture.detectChanges();

    const reviewNote = fixture.nativeElement.querySelector('#reviewNote') as HTMLInputElement;
    reviewNote.value = 'Reviewed and approved.';
    reviewNote.dispatchEvent(new Event('input'));

    const saveButton = fixture.nativeElement.querySelector(
      'form button[type="submit"]'
    ) as HTMLButtonElement;
    saveButton.click();
    fixture.detectChanges();

    expect(adminMonitoringService.reviewFraudAlert).toHaveBeenCalledWith(1, {
      status: 'REVIEWED',
      reviewNote: 'Reviewed and approved.'
    });
    expect(fixture.nativeElement.textContent).toContain('Fraud alert reviewed successfully.');
    expect(fixture.nativeElement.textContent).toContain('REVIEWED');
  });

  it('shows an empty state', async () => {
    adminMonitoringService.getFraudAlerts.mockReturnValue(
      of({
        data: [],
        page: {
          number: 0,
          size: 20,
          totalElements: 0,
          totalPages: 0
        }
      })
    );

    fixture = TestBed.createComponent(FraudAlertsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('No fraud alerts');
  });

  it('shows API errors', async () => {
    adminMonitoringService.getFraudAlerts.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Unable to load fraud alerts',
              status: 403,
              path: '/api/admin/fraud-alerts',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 403
          })
      )
    );

    fixture = TestBed.createComponent(FraudAlertsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Unable to load fraud alerts');
  });
});

function fraudAlertFixture(overrides: Record<string, unknown>) {
  return {
    id: 1,
    referenceNumber: 'TXN-2026-000003',
    actorUserId: 1,
    senderAccountId: 1,
    receiverAccountId: 2,
    amount: '1200.00',
    riskLevel: 'HIGH',
    reason: 'Transfer amount exceeds large transfer threshold',
    status: 'OPEN',
    createdAt: '2026-05-03T10:10:00Z',
    ...overrides
  };
}
