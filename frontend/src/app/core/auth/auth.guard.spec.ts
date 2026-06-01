import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { provideRouter } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';

import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  it('allows authenticated users', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ensureAuthenticated: () => of(true),
            isAuthenticated: signal(true).asReadonly()
          }
        }
      ]
    });

    const result = await firstValueFrom(
      executeGuard(
        { data: {} } as ActivatedRouteSnapshot,
        { url: '/dashboard' } as RouterStateSnapshot
      ) as Observable<boolean | UrlTree>
    );

    expect(result).toBe(true);
  });

  it('redirects unauthenticated users to login with returnUrl', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ensureAuthenticated: () => of(false),
            isAuthenticated: signal(false).asReadonly()
          }
        }
      ]
    });

    const router = TestBed.inject(Router);
    const result = await firstValueFrom(
      executeGuard(
        { data: {} } as ActivatedRouteSnapshot,
        { url: '/accounts' } as RouterStateSnapshot
      ) as Observable<boolean | UrlTree>
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Faccounts');
  });

  it('redirects non-admin authenticated users away from admin routes', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ensureAuthenticated: () => of(false),
            isAuthenticated: signal(true).asReadonly()
          }
        }
      ]
    });

    const router = TestBed.inject(Router);
    const result = await firstValueFrom(
      executeGuard(
        { data: { role: 'ADMIN' } } as unknown as ActivatedRouteSnapshot,
        { url: '/admin' } as RouterStateSnapshot
      ) as Observable<boolean | UrlTree>
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });
});
