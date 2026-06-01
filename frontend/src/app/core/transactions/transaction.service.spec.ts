import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Transaction } from './transaction.models';
import { TransactionService } from './transaction.service';

describe('TransactionService', () => {
  let service: TransactionService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(TransactionService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('deposits using the contract request shape', () => {
    service
      .deposit({ accountId: 1, amount: '500.00', description: 'Initial deposit' })
      .subscribe((transaction) => {
        expect(transaction.referenceNumber).toBe('TXN-2026-000001');
        expect(transaction.type).toBe('DEPOSIT');
      });

    const request = httpTesting.expectOne('/api/transactions/deposit');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBeTruthy();
    expect(request.request.body).toEqual({
      accountId: 1,
      amount: '500.00',
      description: 'Initial deposit'
    });
    request.flush({
      success: true,
      message: 'Deposit completed successfully',
      data: transactionFixture({ id: 1, type: 'DEPOSIT', referenceNumber: 'TXN-2026-000001' })
    });
  });

  it('withdraws and omits blank descriptions', () => {
    service.withdraw({ accountId: 1, amount: '100.00', description: '   ' }).subscribe((transaction) => {
      expect(transaction.type).toBe('WITHDRAW');
    });

    const request = httpTesting.expectOne('/api/transactions/withdraw');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBeTruthy();
    expect(request.request.body).toEqual({
      accountId: 1,
      amount: '100.00'
    });
    request.flush({
      success: true,
      message: 'Withdrawal completed successfully',
      data: transactionFixture({ id: 2, type: 'WITHDRAW', referenceNumber: 'TXN-2026-000002' })
    });
  });

  it('transfers using the contract request shape', () => {
    service
      .transfer({
        fromAccountId: 1,
        toAccountNumber: '1000000002',
        amount: '250.00',
        description: 'Rent payment'
      })
      .subscribe((transaction) => {
        expect(transaction.senderAccountId).toBe(1);
        expect(transaction.receiverAccountId).toBe(2);
      });

    const request = httpTesting.expectOne('/api/transactions/transfer');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBeTruthy();
    expect(request.request.body).toEqual({
      fromAccountId: 1,
      toAccountNumber: '1000000002',
      amount: '250.00',
      description: 'Rent payment'
    });
    request.flush({
      success: true,
      message: 'Transfer completed successfully',
      data: transactionFixture({
        id: 3,
        type: 'TRANSFER',
        referenceNumber: 'TXN-2026-000003',
        senderAccountId: 1,
        receiverAccountId: 2
      })
    });
  });

  it('loads paginated user transactions', () => {
    service.getMyTransactions(1, 10).subscribe((response) => {
      expect(response.data.length).toBe(1);
      expect(response.page.number).toBe(1);
    });

    const request = httpTesting.expectOne(
      (candidate) =>
        candidate.url === '/api/transactions/me' &&
        candidate.params.get('page') === '1' &&
        candidate.params.get('size') === '10' &&
        candidate.params.get('sort') === 'createdAt,desc'
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Transactions loaded successfully',
      data: [transactionFixture({ id: 3, type: 'TRANSFER', referenceNumber: 'TXN-2026-000003' })],
      page: {
        number: 1,
        size: 10,
        totalElements: 11,
        totalPages: 2
      }
    });
  });

  it('loads transaction detail and admin transactions', () => {
    service.getTransaction(7).subscribe((transaction) => {
      expect(transaction.id).toBe(7);
    });

    const detailRequest = httpTesting.expectOne('/api/transactions/7');
    expect(detailRequest.request.method).toBe('GET');
    detailRequest.flush({
      success: true,
      message: 'Transaction loaded successfully',
      data: transactionFixture({ id: 7, type: 'TRANSFER', referenceNumber: 'TXN-2026-000007' })
    });

    service.getAdminTransactions().subscribe((response) => {
      expect(response.page.totalElements).toBe(1);
    });

    const adminRequest = httpTesting.expectOne(
      (candidate) =>
        candidate.url === '/api/admin/transactions' &&
        candidate.params.get('page') === '0' &&
        candidate.params.get('size') === '20'
    );
    expect(adminRequest.request.method).toBe('GET');
    adminRequest.flush({
      success: true,
      message: 'Transactions loaded successfully',
      data: [transactionFixture({ id: 9, type: 'DEPOSIT', referenceNumber: 'TXN-2026-000009' })],
      page: {
        number: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1
      }
    });
  });
});

function transactionFixture(overrides: Partial<Transaction>): Transaction {
  return {
    ...transactionBase(),
    ...overrides
  };
}

function transactionBase(): Transaction {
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
    receiverAccountId: null
  };
}
