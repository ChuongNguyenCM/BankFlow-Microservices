import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { AuditLogsPageComponent } from './audit-logs-page.component';

describe('AuditLogsPageComponent', () => {
  let fixture: ComponentFixture<AuditLogsPageComponent>;
  let adminMonitoringService: {
    getAuditLogs: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    adminMonitoringService = {
      getAuditLogs: vi.fn().mockReturnValue(
        of({
          data: [auditLogFixture({ id: 1 })],
          page: {
            number: 0,
            size: 20,
            totalElements: 21,
            totalPages: 2
          }
        })
      )
    };

    await TestBed.configureTestingModule({
      imports: [AuditLogsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminMonitoringService,
          useValue: adminMonitoringService as unknown as AdminMonitoringService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AuditLogsPageComponent);
    fixture.detectChanges();
  });

  it('renders loaded audit logs and pagination metadata', () => {
    expect(adminMonitoringService.getAuditLogs).toHaveBeenCalledWith(0);
    expect(fixture.nativeElement.textContent).toContain('TRANSFER_SUCCESS');
    expect(fixture.nativeElement.textContent).toContain('TRANSACTION #3');
    expect(fixture.nativeElement.textContent).toContain('Page 1 of 2');
  });

  it('loads the next page', () => {
    const nextButton = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button')
    ).find((button): button is HTMLButtonElement => button.textContent?.trim() === 'Next');

    nextButton?.click();
    fixture.detectChanges();

    expect(adminMonitoringService.getAuditLogs).toHaveBeenCalledWith(1);
  });

  it('shows an empty state', async () => {
    adminMonitoringService.getAuditLogs.mockReturnValue(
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

    fixture = TestBed.createComponent(AuditLogsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('No audit logs');
  });

  it('shows API errors', async () => {
    adminMonitoringService.getAuditLogs.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Unable to load audit logs',
              status: 403,
              path: '/api/admin/audit-logs',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 403
          })
      )
    );

    fixture = TestBed.createComponent(AuditLogsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Unable to load audit logs');
  });
});

function auditLogFixture(overrides: Record<string, unknown>) {
  return {
    id: 1,
    actorUserId: 1,
    action: 'TRANSFER_SUCCESS',
    entityType: 'TRANSACTION',
    entityId: '3',
    details: 'Transfer completed successfully',
    createdAt: '2026-05-03T10:10:00Z',
    ...overrides
  };
}
