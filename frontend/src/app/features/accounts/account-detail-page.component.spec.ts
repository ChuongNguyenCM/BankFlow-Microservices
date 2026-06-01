import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AccountService } from '../../core/accounts/account.service';
import { AccountDetailPageComponent } from './account-detail-page.component';

describe('AccountDetailPageComponent', () => {
  let fixture: ComponentFixture<AccountDetailPageComponent>;
  let accountService: {
    getAccount: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    accountService = {
      getAccount: vi.fn().mockReturnValue(
        of({
          id: 9,
          accountNumber: '1000000009',
          accountType: 'SAVINGS',
          balance: '50.00',
          currency: 'USD',
          status: 'FROZEN',
          createdAt: '2026-05-03T10:00:00Z'
        })
      )
    };

    await TestBed.configureTestingModule({
      imports: [AccountDetailPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ accountId: '9' })
            }
          }
        },
        {
          provide: AccountService,
          useValue: accountService as unknown as AccountService
        }
      ]
    }).compileComponents();
  });

  it('loads and displays the selected account', () => {
    fixture = TestBed.createComponent(AccountDetailPageComponent);
    fixture.detectChanges();

    expect(accountService.getAccount).toHaveBeenCalledWith(9);
    expect(fixture.nativeElement.textContent).toContain('1000000009');
    expect(fixture.nativeElement.textContent).toContain('$50.00');
    expect(fixture.nativeElement.textContent).toContain('FROZEN');
  });

  it('shows a not found message when the API returns 404', () => {
    accountService.getAccount.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Account not found',
              status: 404,
              path: '/api/accounts/9',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {}
            },
            status: 404
          })
      )
    );
    fixture = TestBed.createComponent(AccountDetailPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Account not found');
  });
});
