import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AccountService } from '../../core/accounts/account.service';
import { AccountsPageComponent } from './accounts-page.component';

describe('AccountsPageComponent', () => {
  let fixture: ComponentFixture<AccountsPageComponent>;
  let accountService: {
    getMyAccounts: ReturnType<typeof vi.fn>;
    createAccount: ReturnType<typeof vi.fn>;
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
          }
        ])
      ),
      createAccount: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [AccountsPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AccountService,
          useValue: accountService as unknown as AccountService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AccountsPageComponent);
    fixture.detectChanges();
  });

  it('renders loaded account cards', () => {
    expect(accountService.getMyAccounts).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('1000000001');
    expect(fixture.nativeElement.textContent).toContain('$1200.00');
    expect(fixture.nativeElement.textContent).toContain('CHECKING');
  });

  it('creates a savings account and refreshes the list', () => {
    accountService.createAccount.mockReturnValue(
      of({
        id: 2,
        accountNumber: '1000000002',
        accountType: 'SAVINGS',
        balance: '0.00',
        currency: 'USD',
        status: 'ACTIVE',
        createdAt: '2026-05-03T10:00:00Z'
      })
    );

    const select = fixture.nativeElement.querySelector('#accountType') as HTMLSelectElement;
    select.value = 'SAVINGS';
    select.dispatchEvent(new Event('change'));
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(accountService.createAccount).toHaveBeenCalledWith({
      accountType: 'SAVINGS',
      currency: 'USD'
    });
    expect(accountService.getMyAccounts).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Account created successfully.');
  });

  it('shows an empty state when no accounts exist', async () => {
    accountService.getMyAccounts.mockReturnValue(of([]));
    fixture = TestBed.createComponent(AccountsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('No accounts yet');
  });

  it('shows API errors when account loading fails', async () => {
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
    fixture = TestBed.createComponent(AccountsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Unable to load accounts');
  });
});
