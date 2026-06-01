import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent)
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent)
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/accounts/accounts-page.component').then((m) => m.AccountsPageComponent)
  },
  {
    path: 'accounts/:accountId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/accounts/account-detail-page.component').then(
        (m) => m.AccountDetailPageComponent
      )
  },
  {
    path: 'transfer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transfer/transfer-page.component').then((m) => m.TransferPageComponent)
  },
  {
    path: 'transactions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transactions/transactions-page.component').then(
        (m) => m.TransactionsPageComponent
      )
  },
  {
    path: 'transactions/:transactionId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transactions/transaction-detail-page.component').then(
        (m) => m.TransactionDetailPageComponent
      )
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    data: {
      role: 'ADMIN'
    },
    loadComponent: () =>
      import('./features/admin/admin-dashboard-page.component').then(
        (m) => m.AdminDashboardPageComponent
      )
  },
  {
    path: 'admin/fraud-alerts',
    canActivate: [authGuard],
    data: {
      role: 'ADMIN'
    },
    loadComponent: () =>
      import('./features/admin/fraud-alerts-page.component').then((m) => m.FraudAlertsPageComponent)
  },
  {
    path: 'admin/audit-logs',
    canActivate: [authGuard],
    data: {
      role: 'ADMIN'
    },
    loadComponent: () =>
      import('./features/admin/audit-logs-page.component').then((m) => m.AuditLogsPageComponent)
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
