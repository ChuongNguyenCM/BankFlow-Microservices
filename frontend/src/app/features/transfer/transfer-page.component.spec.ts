import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AccountService } from '../../core/accounts/account.service';
import { TransactionService } from '../../core/transactions/transaction.service';
import { TransferPageComponent } from './transfer-page.component';

describe('TransferPageComponent', () => {
  let fixture: ComponentFixture<TransferPageComponent>;
  let accountService: {
    getMyAccounts: ReturnType<typeof vi.fn>;
  };
  let transactionService: {
    deposit: ReturnType<typeof vi.fn>;
    withdraw: ReturnType<typeof vi.fn>;
    transfer: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    accountService = {
      getMyAccounts: vi.fn().mockReturnValue(
        of([
          {
            id: 1,
            accountNumber: '1000000001',
            accountType: 'CHECKING',
            balance: '1200.00',
            currency: 'USD',
            status: 'ACTIVE',
            createdAt: '2026-05-03T10:00:00Z'
          },
          {
            id: 2,
            accountNumber: '1000000002',
            accountType: 'SAVINGS',
            balance: '50.00',
            currency: 'USD',
            status: 'FROZEN',
            createdAt: '2026-05-03T10:00:00Z'
          }
        ])
      )
    };
    transactionService = {
      deposit: vi.fn(),
      withdraw: vi.fn(),
      transfer: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [TransferPageComponent],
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

    fixture = TestBed.createComponent(TransferPageComponent);
    fixture.detectChanges();
  });

  it('renders active accounts and omits frozen accounts from the form', () => {
    expect(accountService.getMyAccounts).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('1000000001');

    const accountSelect = fixture.nativeElement.querySelector('#accountId') as HTMLSelectElement;
    expect(accountSelect.textContent).toContain('1000000001');
    expect(accountSelect.textContent).not.toContain('1000000002');
  });

  it('submits a deposit and refreshes balances', () => {
    transactionService.deposit.mockReturnValue(
      of(transactionFixture({ id: 1, type: 'DEPOSIT', referenceNumber: 'TXN-2026-000001' }))
    );

    clickButton('Deposit');
    setInputValue('#amount', '500.00');
    setInputValue('#description', 'Initial deposit');
    submitForm();
    fixture.detectChanges();

    expect(transactionService.deposit).toHaveBeenCalledWith({
      accountId: 1,
      amount: '500.00',
      description: 'Initial deposit'
    });
    expect(accountService.getMyAccounts).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('TXN-2026-000001');
  });

  it('submits a withdrawal', () => {
    transactionService.withdraw.mockReturnValue(
      of(transactionFixture({ id: 2, type: 'WITHDRAW', referenceNumber: 'TXN-2026-000002' }))
    );

    clickButton('Withdraw');
    setInputValue('#amount', '100.00');
    submitForm();

    expect(transactionService.withdraw).toHaveBeenCalledWith({
      accountId: 1,
      amount: '100.00',
      description: ''
    });
  });

  it('submits a transfer and shows flagged status', () => {
    transactionService.transfer.mockReturnValue(
      of(
        transactionFixture({
          id: 3,
          type: 'TRANSFER',
          status: 'FLAGGED',
          referenceNumber: 'TXN-2026-000003',
          senderAccountId: 1,
          receiverAccountId: 9
        })
      )
    );

    setInputValue('#amount', '12000.00');
    setInputValue('#toAccountNumber', '1000000009');
    setInputValue('#description', 'Large transfer');
    submitForm();
    fixture.detectChanges();

    expect(transactionService.transfer).toHaveBeenCalledWith({
      fromAccountId: 1,
      toAccountNumber: '1000000009',
      amount: '12000.00',
      description: 'Large transfer'
    });
    expect(fixture.nativeElement.textContent).toContain('Transfer completed and flagged for review.');
  });

  it('validates amount and receiver account before transfer', () => {
    setInputValue('#amount', '0.00');
    submitForm();
    fixture.detectChanges();

    expect(transactionService.transfer).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Enter a positive amount');
    expect(fixture.nativeElement.textContent).toContain('Receiver account number is required.');
  });

  it('shows API errors from failed money movement', () => {
    transactionService.transfer.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Insufficient balance',
              status: 400,
              path: '/api/transactions/transfer',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 400
          })
      )
    );

    setInputValue('#amount', '250.00');
    setInputValue('#toAccountNumber', '1000000009');
    submitForm();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Insufficient balance');
  });

  function clickButton(text: string): void {
    const button = [...fixture.nativeElement.querySelectorAll('button')].find(
      (candidate: HTMLButtonElement) => candidate.textContent?.trim() === text
    ) as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
  }

  function setInputValue(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function submitForm(): void {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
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
