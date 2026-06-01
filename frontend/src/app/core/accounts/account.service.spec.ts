import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AccountService } from './account.service';

describe('AccountService', () => {
  let service: AccountService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AccountService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads the signed-in user accounts', () => {
    service.getMyAccounts().subscribe((accounts) => {
      expect(accounts).toEqual([
        {
          id: 1,
          accountNumber: '1000000001',
          accountType: 'CHECKING',
          balance: '1200.00',
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-05-03T10:00:00Z'
        }
      ]);
    });

    const request = httpTesting.expectOne('/api/accounts/me');
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Accounts loaded successfully',
      data: [
        {
          id: 1,
          accountNumber: '1000000001',
          accountType: 'CHECKING',
          balance: '1200.00',
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-05-03T10:00:00Z'
        }
      ]
    });
  });

  it('creates an account using the contract request shape', () => {
    service.createAccount({ accountType: 'SAVINGS', currency: 'USD' }).subscribe((account) => {
      expect(account.accountType).toBe('SAVINGS');
      expect(account.balance).toBe('0.00');
    });

    const request = httpTesting.expectOne('/api/accounts');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      accountType: 'SAVINGS',
      currency: 'USD'
    });
    request.flush({
      success: true,
      message: 'Account created successfully',
      data: {
        id: 2,
        accountNumber: '1000000002',
        accountType: 'SAVINGS',
        balance: '0.00',
        currency: 'USD',
        status: 'ACTIVE',
        createdAt: '2026-05-03T10:00:00Z'
      }
    });
  });

  it('loads a single account by id', () => {
    service.getAccount(7).subscribe((account) => {
      expect(account.id).toBe(7);
      expect(account.accountNumber).toBe('1000000007');
    });

    const request = httpTesting.expectOne('/api/accounts/7');
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Account loaded successfully',
      data: {
        id: 7,
        accountNumber: '1000000007',
        accountType: 'CHECKING',
        balance: '500.00',
        currency: 'USD',
        status: 'FROZEN',
        createdAt: '2026-05-03T10:00:00Z'
      }
    });
  });

  it('freezes and unfreezes admin accounts', () => {
    service.freezeAccount(3).subscribe((response) => {
      expect(response).toEqual({ id: 3, status: 'FROZEN' });
    });

    const freezeRequest = httpTesting.expectOne('/api/admin/accounts/3/freeze');
    expect(freezeRequest.request.method).toBe('PATCH');
    freezeRequest.flush({
      success: true,
      message: 'Account frozen successfully',
      data: {
        id: 3,
        status: 'FROZEN'
      }
    });

    service.unfreezeAccount(3).subscribe((response) => {
      expect(response).toEqual({ id: 3, status: 'ACTIVE' });
    });

    const unfreezeRequest = httpTesting.expectOne('/api/admin/accounts/3/unfreeze');
    expect(unfreezeRequest.request.method).toBe('PATCH');
    unfreezeRequest.flush({
      success: true,
      message: 'Account unfrozen successfully',
      data: {
        id: 3,
        status: 'ACTIVE'
      }
    });
  });

  it('loads admin accounts using owner user ids', () => {
    service.getAdminAccounts().subscribe((accounts) => {
      expect(accounts[0].ownerUserId).toBe(10);
    });

    const request = httpTesting.expectOne('/api/admin/accounts');
    expect(request.request.method).toBe('GET');
    request.flush({
      success: true,
      message: 'Admin accounts loaded successfully',
      data: [
        {
          id: 3,
          ownerUserId: 10,
          accountNumber: '1000000003',
          accountType: 'CHECKING',
          balance: '700.00',
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-05-03T10:00:00Z'
        }
      ]
    });
  });
});
