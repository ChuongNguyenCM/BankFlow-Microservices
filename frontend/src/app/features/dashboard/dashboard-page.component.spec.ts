import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AccountService } from '../../core/accounts/account.service';
import { TransactionService } from '../../core/transactions/transaction.service';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let accountService: {
    getMyAccounts: ReturnType<typeof vi.fn>;
  };
  let transactionService: {
    getMyTransactions: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    accountService = {
      getMyAccounts: vi.fn().mockReturnValue(
        of([
          {
            id: 1,
            accountNumber: '1000000001',
            accountType: 'CHECKING',
            balance: '1500.00',
            currency: 'USD',
            status: 'ACTIVE',
            createdAt: '2026-05-03T10:00:00Z'
          },
          {
            id: 2,
            accountNumber: '1000000002',
            accountType: 'SAVINGS',
            balance: '500.00',
            currency: 'USD',
            status: 'FROZEN',
            createdAt: '2026-05-03T10:00:00Z'
          }
        ])
      )
    };
    transactionService = {
      getMyTransactions: vi.fn().mockReturnValue(
        of({
          data: [
            transactionFixture({
              id: 1,
              type: 'DEPOSIT',
              amount: '200.00',
              status: 'SUCCESS',
              referenceNumber: 'TXN-2026-000001'
            }),
            transactionFixture({
              id: 2,
              type: 'TRANSFER',
              amount: '50.00',
              status: 'FLAGGED',
              referenceNumber: 'TXN-2026-000002'
            })
          ],
          page: {
            number: 0,
            size: 6,
            totalElements: 2,
            totalPages: 1
          }
        })
      )
    };

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AccountService,
          useValue: accountService as unknown as AccountService
        },
        {
          provide: TransactionService,
          useValue: transactionService as unknown as TransactionService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
  });

  it('renders account and transaction summaries', () => {
    expect(accountService.getMyAccounts).toHaveBeenCalled();
    expect(transactionService.getMyTransactions).toHaveBeenCalledWith(0, 6);
    expect(fixture.nativeElement.textContent).toContain('$2,000.00');
    expect(fixture.nativeElement.textContent).toContain('1 frozen or closed');
    expect(fixture.nativeElement.textContent).toContain('1000000001');
    expect(fixture.nativeElement.textContent).toContain('TRANSFER');
    expect(fixture.nativeElement.textContent).toContain('FLAGGED');
  });

  it('shows empty dashboard states', async () => {
    accountService.getMyAccounts.mockReturnValue(of([]));
    transactionService.getMyTransactions.mockReturnValue(
      of({
        data: [],
        page: {
          number: 0,
          size: 6,
          totalElements: 0,
          totalPages: 0
        }
      })
    );

    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('No accounts yet');
    expect(fixture.nativeElement.textContent).toContain('No transactions yet');
  });

  it('shows API errors for dashboard data loads', async () => {
    accountService.getMyAccounts.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Unable to load accounts',
              status: 401,
              path: '/api/accounts/me',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 401
          })
      )
    );
    transactionService.getMyTransactions.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Unable to load transactions',
              status: 401,
              path: '/api/transactions/me',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 401
          })
      )
    );

    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Unable to load accounts');
    expect(fixture.nativeElement.textContent).toContain('Unable to load transactions');
  });
});

function transactionFixture(overrides: Record<string, unknown>) {
  return {
    id: 1,
    referenceNumber: 'TXN-2026-000001',
    type: 'DEPOSIT',
    amount: '500.00',
    currency: 'USD',
    status: 'SUCCESS',
    description: 'Initial deposit',
    createdAt: '2026-05-03T10:00:00Z',
    completedAt: '2026-05-03T10:00:00Z',
    senderAccountId: null,
    receiverAccountId: null,
    ...overrides
  };
}
