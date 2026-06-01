import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { TransactionService } from '../../core/transactions/transaction.service';
import { TransactionsPageComponent } from './transactions-page.component';

describe('TransactionsPageComponent', () => {
  let fixture: ComponentFixture<TransactionsPageComponent>;
  let transactionService: {
    getMyTransactions: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    transactionService = {
      getMyTransactions: vi.fn().mockReturnValue(
        of({
          data: [
            transactionFixture({
              id: 3,
              type: 'TRANSFER',
              status: 'FLAGGED',
              referenceNumber: 'TXN-2026-000003'
            })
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

    await TestBed.configureTestingModule({
      imports: [TransactionsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: TransactionService,
          useValue: transactionService as unknown as TransactionService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionsPageComponent);
    fixture.detectChanges();
  });

  it('renders loaded transactions and pagination metadata', () => {
    expect(transactionService.getMyTransactions).toHaveBeenCalledWith(0);
    expect(fixture.nativeElement.textContent).toContain('TXN-2026-000003');
    expect(fixture.nativeElement.textContent).toContain('FLAGGED');
    expect(fixture.nativeElement.textContent).toContain('Page 1 of 1');
  });

  it('shows an empty state', async () => {
    transactionService.getMyTransactions.mockReturnValue(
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

    fixture = TestBed.createComponent(TransactionsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('No transactions yet');
  });

  it('shows API errors', async () => {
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

    fixture = TestBed.createComponent(TransactionsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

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
