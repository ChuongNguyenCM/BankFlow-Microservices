import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AccountService } from '../../core/accounts/account.service';
import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { TransactionService } from '../../core/transactions/transaction.service';
import { AdminDashboardPageComponent } from './admin-dashboard-page.component';

describe('AdminDashboardPageComponent', () => {
  let fixture: ComponentFixture<AdminDashboardPageComponent>;
  let accountService: {
    getAdminAccounts: ReturnType<typeof vi.fn>;
    freezeAccount: ReturnType<typeof vi.fn>;
    unfreezeAccount: ReturnType<typeof vi.fn>;
  };
  let transactionService: {
    getAdminTransactions: ReturnType<typeof vi.fn>;
  };
  let adminMonitoringService: {
    getFraudAlerts: ReturnType<typeof vi.fn>;
    getAuditLogs: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    accountService = {
      getAdminAccounts: vi.fn().mockReturnValue(
        of([
          {
            id: 1,
            ownerUserId: 10,
            accountNumber: '1000000001',
            accountType: 'CHECKING',
            balance: '1200.00',
            currency: 'USD',
            status: 'ACTIVE',
            createdAt: '2026-05-03T10:00:00Z'
          },
          {
            id: 2,
            ownerUserId: 11,
            accountNumber: '1000000002',
            accountType: 'SAVINGS',
            balance: '90.00',
            currency: 'USD',
            status: 'FROZEN',
            createdAt: '2026-05-03T10:00:00Z'
          }
        ])
      ),
      freezeAccount: vi.fn(),
      unfreezeAccount: vi.fn()
    };
    transactionService = {
      getAdminTransactions: vi.fn().mockReturnValue(
        of({
          data: [
            {
              id: 3,
              referenceNumber: 'TXN-2026-000003',
              type: 'TRANSFER',
              amount: '250.00',
              currency: 'USD',
              status: 'SUCCESS',
              description: 'Rent payment',
              senderAccountId: 1,
              receiverAccountId: 2,
              createdAt: '2026-05-03T10:10:00Z',
              completedAt: '2026-05-03T10:10:00Z'
            }
          ],
          page: {
            number: 0,
            size: 20,
            totalElements: 1,
            totalPages: 1
          }
        })
      )
    };
    adminMonitoringService = {
      getFraudAlerts: vi.fn().mockReturnValue(
        of({
          data: [
            {
              id: 1,
              referenceNumber: 'TXN-2026-000003',
              actorUserId: 10,
              senderAccountId: 1,
              receiverAccountId: 2,
              amount: '250.00',
              riskLevel: 'HIGH',
              reason: 'Transfer amount exceeds large transfer threshold',
              status: 'OPEN',
              createdAt: '2026-05-03T10:10:00Z'
            }
          ],
          page: {
            number: 0,
            size: 5,
            totalElements: 3,
            totalPages: 1
          }
        })
      ),
      getAuditLogs: vi.fn().mockReturnValue(
        of({
          data: [
            {
              id: 1,
              actorUserId: 10,
              action: 'FRAUD_ALERT_CREATED',
              entityType: 'FRAUD_ALERT',
              entityId: '1',
              details: 'Fraud alert created',
              createdAt: '2026-05-03T10:10:00Z'
            }
          ],
          page: {
            number: 0,
            size: 5,
            totalElements: 8,
            totalPages: 2
          }
        })
      )
    };

    await TestBed.configureTestingModule({
      imports: [AdminDashboardPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AccountService,
          useValue: accountService as unknown as AccountService
        },
        {
          provide: TransactionService,
          useValue: transactionService as unknown as TransactionService
        },
        {
          provide: AdminMonitoringService,
          useValue: adminMonitoringService as unknown as AdminMonitoringService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardPageComponent);
    fixture.detectChanges();
  });

  it('renders admin accounts', () => {
    expect(accountService.getAdminAccounts).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('1000000001');
    expect(fixture.nativeElement.textContent).toContain('User 10');
    expect(fixture.nativeElement.textContent).toContain('FROZEN');
  });

  it('renders admin transactions', () => {
    expect(transactionService.getAdminTransactions).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('TXN-2026-000003');
    expect(fixture.nativeElement.textContent).toContain('$250.00');
    expect(fixture.nativeElement.textContent).toContain('1 -> 2');
  });

  it('renders monitoring links and summary counts', () => {
    expect(adminMonitoringService.getFraudAlerts).toHaveBeenCalledWith(0, 5);
    expect(adminMonitoringService.getAuditLogs).toHaveBeenCalledWith(0, 5);
    expect(fixture.nativeElement.textContent).toContain('Fraud review queue');
    expect(fixture.nativeElement.textContent).toContain('Open alerts · 3 total');
    expect(fixture.nativeElement.textContent).toContain('Audit trail');
    expect(fixture.nativeElement.textContent).toContain('Important actions recorded');
  });

  it('freezes active accounts', () => {
    accountService.freezeAccount.mockReturnValue(of({ id: 1, status: 'FROZEN' }));

    const freezeButton = fixture.nativeElement.querySelector(
      '[data-testid="freeze-account-1"]'
    ) as HTMLButtonElement;
    freezeButton.click();
    fixture.detectChanges();

    expect(accountService.freezeAccount).toHaveBeenCalledWith(1);
    expect(fixture.nativeElement.textContent).toContain('Account frozen successfully.');
  });

  it('unfreezes frozen accounts', () => {
    accountService.unfreezeAccount.mockReturnValue(of({ id: 2, status: 'ACTIVE' }));

    const unfreezeButton = fixture.nativeElement.querySelector(
      '[data-testid="unfreeze-account-2"]'
    ) as HTMLButtonElement;
    unfreezeButton.click();
    fixture.detectChanges();

    expect(accountService.unfreezeAccount).toHaveBeenCalledWith(2);
    expect(fixture.nativeElement.textContent).toContain('Account unfrozen successfully.');
  });
});
