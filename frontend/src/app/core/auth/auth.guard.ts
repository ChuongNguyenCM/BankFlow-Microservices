import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { map, Observable } from 'rxjs';

import { AuthService } from './auth.service';
import { UserRole } from './auth.models';

export const authGuard: CanActivateFn = (route, state): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const requiredRole = route.data['role'] as UserRole | undefined;

  return authService.ensureAuthenticated(requiredRole).pipe(
    map((allowed) => {
      if (allowed) {
        return true;
      }

      if (authService.isAuthenticated() && requiredRole === 'ADMIN') {
        return router.createUrlTree(['/dashboard']);
      }

      return router.createUrlTree(['/login'], {
        queryParams: {
          returnUrl: state.url
        }
      });
    })
  );
};
