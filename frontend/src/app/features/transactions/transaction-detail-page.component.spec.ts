import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { TransactionService } from '../../core/transactions/transaction.service';
import { TransactionDetailPageComponent } from './transaction-detail-page.component';

describe('TransactionDetailPageComponent', () => {
  let transactionService: {
    getTransaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    transactionService = {
      getTransaction: vi.fn().mockReturnValue(
        of(
          transactionFixture({
            id: 7,
            type: 'TRANSFER',
            referenceNumber: 'TXN-2026-000007',
            senderAccountId: 1,
            receiverAccountId: 2
          })
        )
      )
    };
  });

  it('loads transaction detail from the route id', async () => {
    const fixture = await createFixture('7');

    expect(transactionService.getTransaction).toHaveBeenCalledWith(7);
    expect(fixture.nativeElement.textContent).toContain('TXN-2026-000007');
    expect(fixture.nativeElement.textContent).toContain('$500.00');
  });

  it('rejects invalid route ids without calling the API', async () => {
    const fixture = await createFixture('abc');

    expect(transactionService.getTransaction).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Transaction not found');
  });

  it('shows API forbidden and not-found style errors', async () => {
    transactionService.getTransaction.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Forbidden',
              status: 403,
              path: '/api/transactions/7',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 403
          })
      )
    );
    const fixture = await createFixture('7');

    expect(fixture.nativeElement.textContent).toContain('Forbidden');
  });

  async function createFixture(transactionId: string): Promise<ComponentFixture<TransactionDetailPageComponent>> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [TransactionDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ transactionId })
            }
          }
        },
        {
          provide: TransactionService,
          useValue: transactionService as unknown as TransactionService
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(TransactionDetailPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }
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
