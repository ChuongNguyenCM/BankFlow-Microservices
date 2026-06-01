import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AdminAccount } from '../../core/accounts/account.models';
import { AccountService } from '../../core/accounts/account.service';
import { FraudAlert } from '../../core/admin/admin-monitoring.models';
import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';
import { Transaction } from '../../core/transactions/transaction.models';
import { TransactionService } from '../../core/transactions/transaction.service';

@Component({
  selector: 'app-admin-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="rounded-bank-card bg-obsidian p-7 text-white">
      <p class="text-sm font-semibold text-white/70">Administration</p>
      <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal">
        Admin Dashboard
      </h2>
      <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-white/70">
        Monitor accounts, transaction activity, and restricted controls across BankFlow.
      </p>

      @if (successMessage()) {
        <p class="mt-6 rounded-bank-small bg-white px-4 py-3 text-sm font-medium text-ink">
          {{ successMessage() }}
        </p>
      }

      @if (errorMessage()) {
        <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {{ errorMessage() }}
        </p>
      }

      @if (monitoringErrorMessage()) {
        <p class="mt-6 rounded-bank-small bg-white px-4 py-3 text-sm font-medium text-[#b42318]">
          {{ monitoringErrorMessage() }}
        </p>
      }

      <div class="mt-8 grid gap-4 md:grid-cols-2">
        <a
          routerLink="/admin/fraud-alerts"
          class="block rounded-bank-card bg-white p-7 text-ink transition-colors duration-200 hover:bg-fog focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <p class="text-sm font-semibold text-graphite">Fraud review queue</p>
          <p class="mt-4 font-bank-display text-4xl font-bold tracking-normal text-ink">
            {{ isLoadingMonitoring() ? '...' : openFraudAlertCount() }}
          </p>
          <p class="mt-2 text-sm leading-6 text-graphite">
            Open alerts · {{ fraudAlertTotal() }} total
          </p>
        </a>

        <a
          routerLink="/admin/audit-logs"
          class="block rounded-bank-card bg-white p-7 text-ink transition-colors duration-200 hover:bg-fog focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <p class="text-sm font-semibold text-graphite">Audit trail</p>
          <p class="mt-4 font-bank-display text-4xl font-bold tracking-normal text-ink">
            {{ isLoadingMonitoring() ? '...' : auditLogTotal() }}
          </p>
          <p class="mt-2 text-sm leading-6 text-graphite">
            Important actions recorded
          </p>
        </a>
      </div>

      <div class="mt-8 rounded-bank-card bg-white p-7 text-ink">
        <div class="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p class="text-sm font-semibold text-graphite">Restricted controls</p>
            <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
              Account status controls
            </h3>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
            [disabled]="isLoading()"
            (click)="loadAdminAccounts()"
          >
            Refresh
          </button>
        </div>

        <div class="mt-6">
          @if (isLoading()) {
            <div class="rounded-bank-card bg-fog p-7" aria-live="polite">
              <p class="text-sm font-semibold text-ink">Loading admin accounts...</p>
              <p class="mt-2 text-sm leading-6 text-graphite">Retrieving account controls.</p>
            </div>
          } @else if (accounts().length === 0) {
            <div class="rounded-bank-card bg-fog p-7">
              <p class="text-sm font-semibold text-ink">No accounts available</p>
              <p class="mt-2 text-sm leading-6 text-graphite">
                Accounts will appear here once users create them.
              </p>
            </div>
          } @else {
            <div class="grid gap-4">
              @for (account of accounts(); track account.id) {
                <article class="rounded-bank-card bg-fog p-6">
                  <div class="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div>
                      <p class="text-sm font-semibold text-graphite">User {{ account.ownerUserId }}</p>
                      <h4 class="mt-2 font-bank-display text-2xl font-semibold tracking-normal text-ink">
                        {{ account.accountNumber }}
                      </h4>
                      <p class="mt-2 text-sm text-graphite">
                        {{ account.accountType }} · {{ formatMoney(account) }} · {{ account.status }}
                      </p>
                    </div>

                    <div class="flex flex-wrap gap-2">
                      <button
                        type="button"
                        class="cursor-pointer rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
                        [attr.data-testid]="'freeze-account-' + account.id"
                        [disabled]="account.status !== 'ACTIVE' || updatingAccountId() === account.id"
                        (click)="freezeAccount(account.id)"
                      >
                        {{ updatingAccountId() === account.id ? 'Updating...' : 'Freeze' }}
                      </button>
                      <button
                        type="button"
                        class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                        [attr.data-testid]="'unfreeze-account-' + account.id"
                        [disabled]="account.status !== 'FROZEN' || updatingAccountId() === account.id"
                        (click)="unfreezeAccount(account.id)"
                      >
                        {{ updatingAccountId() === account.id ? 'Updating...' : 'Unfreeze' }}
                      </button>
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </div>
      </div>

      <div class="mt-7 rounded-bank-card bg-white p-7 text-ink">
        <div class="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p class="text-sm font-semibold text-graphite">Transaction monitor</p>
            <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
              Recent transactions
            </h3>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
            [disabled]="isLoadingTransactions()"
            (click)="loadAdminTransactions()"
          >
            Refresh
          </button>
        </div>

        @if (transactionErrorMessage()) {
          <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
            {{ transactionErrorMessage() }}
          </p>
        }

        <div class="mt-6">
          @if (isLoadingTransactions()) {
            <div class="rounded-bank-card bg-fog p-7" aria-live="polite">
              <p class="text-sm font-semibold text-ink">Loading admin transactions...</p>
              <p class="mt-2 text-sm leading-6 text-graphite">Retrieving transaction monitor.</p>
            </div>
          } @else if (transactions().length === 0) {
            <div class="rounded-bank-card bg-fog p-7">
              <p class="text-sm font-semibold text-ink">No transactions available</p>
              <p class="mt-2 text-sm leading-6 text-graphite">
                Transaction records will appear here after users move money.
              </p>
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full min-w-[720px] border-separate border-spacing-y-3 text-left text-sm">
                <thead class="text-graphite">
                  <tr>
                    <th class="px-4 py-2 font-semibold">Type</th>
                    <th class="px-4 py-2 font-semibold">Amount</th>
                    <th class="px-4 py-2 font-semibold">Status</th>
                    <th class="px-4 py-2 font-semibold">Reference</th>
                    <th class="px-4 py-2 font-semibold">Accounts</th>
                  </tr>
                </thead>
                <tbody>
                  @for (transaction of transactions(); track transaction.id) {
                    <tr class="bg-fog">
                      <td class="rounded-l-bank-small px-4 py-4 font-semibold text-ink">
                        {{ transaction.type }}
                      </td>
                      <td class="px-4 py-4 font-semibold text-ink">
                        {{ formatTransactionMoney(transaction) }}
                      </td>
                      <td class="px-4 py-4">
                        <span
                          class="rounded-bank-button px-3 py-1 text-xs font-semibold"
                          [class.bg-snow]="transaction.status === 'SUCCESS'"
                          [class.text-ink]="transaction.status === 'SUCCESS'"
                          [class.bg-[#fff4e5]]="transaction.status === 'FLAGGED'"
                          [class.text-caution]="transaction.status === 'FLAGGED'"
                          [class.bg-[#fee2e2]]="transaction.status === 'FAILED'"
                          [class.text-[#b42318]]="transaction.status === 'FAILED'"
                        >
                          {{ transaction.status }}
                        </span>
                      </td>
                      <td class="px-4 py-4 text-graphite">{{ transaction.referenceNumber }}</td>
                      <td class="rounded-r-bank-small px-4 py-4 text-graphite">
                        {{ transaction.senderAccountId || 'None' }} -> {{ transaction.receiverAccountId || 'None' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardPageComponent {
  private readonly accountService = inject(AccountService);
  private readonly transactionService = inject(TransactionService);
  private readonly adminMonitoringService = inject(AdminMonitoringService);

  protected readonly accounts = signal<AdminAccount[]>([]);
  protected readonly transactions = signal<Transaction[]>([]);
  protected readonly fraudAlerts = signal<FraudAlert[]>([]);
  protected readonly fraudAlertTotal = signal(0);
  protected readonly auditLogTotal = signal(0);
  protected readonly isLoading = signal(true);
  protected readonly isLoadingTransactions = signal(true);
  protected readonly isLoadingMonitoring = signal(true);
  protected readonly updatingAccountId = signal<number | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly transactionErrorMessage = signal('');
  protected readonly monitoringErrorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly openFraudAlertCount = computed(
    () => this.fraudAlerts().filter((alert) => alert.status === 'OPEN').length
  );

  constructor() {
    this.loadAdminAccounts();
    this.loadAdminTransactions();
    this.loadMonitoringSummary();
  }

  protected loadAdminAccounts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.accountService.getAdminAccounts().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load admin accounts.'));
        this.accounts.set([]);
        this.isLoading.set(false);
      }
    });
  }

  protected freezeAccount(accountId: number): void {
    this.updateStatus(accountId, 'freeze');
  }

  protected unfreezeAccount(accountId: number): void {
    this.updateStatus(accountId, 'unfreeze');
  }

  protected formatMoney(account: AdminAccount): string {
    return `$${account.balance}`;
  }

  protected formatTransactionMoney(transaction: Transaction): string {
    return `$${transaction.amount}`;
  }

  protected loadAdminTransactions(): void {
    this.isLoadingTransactions.set(true);
    this.transactionErrorMessage.set('');
    this.transactionService.getAdminTransactions().subscribe({
      next: (response) => {
        this.transactions.set(response.data);
        this.isLoadingTransactions.set(false);
      },
      error: (error: unknown) => {
        this.transactionErrorMessage.set(
          this.extractErrorMessage(error, 'Unable to load admin transactions.')
        );
        this.transactions.set([]);
        this.isLoadingTransactions.set(false);
      }
    });
  }

  protected loadMonitoringSummary(): void {
    this.isLoadingMonitoring.set(true);
    this.monitoringErrorMessage.set('');

    let pendingRequests = 2;
    const markDone = () => {
      pendingRequests -= 1;

      if (pendingRequests === 0) {
        this.isLoadingMonitoring.set(false);
      }
    };

    this.adminMonitoringService.getFraudAlerts(0, 5).subscribe({
      next: (response) => {
        this.fraudAlerts.set(response.data);
        this.fraudAlertTotal.set(response.page.totalElements);
        markDone();
      },
      error: (error: unknown) => {
        this.monitoringErrorMessage.set(
          this.extractErrorMessage(error, 'Unable to load monitoring summary.')
        );
        this.fraudAlerts.set([]);
        this.fraudAlertTotal.set(0);
        markDone();
      }
    });

    this.adminMonitoringService.getAuditLogs(0, 5).subscribe({
      next: (response) => {
        this.auditLogTotal.set(response.page.totalElements);
        markDone();
      },
      error: (error: unknown) => {
        this.monitoringErrorMessage.set(
          this.extractErrorMessage(error, 'Unable to load monitoring summary.')
        );
        this.auditLogTotal.set(0);
        markDone();
      }
    });
  }

  private updateStatus(accountId: number, action: 'freeze' | 'unfreeze'): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.updatingAccountId.set(accountId);

    const request =
      action === 'freeze'
        ? this.accountService.freezeAccount(accountId)
        : this.accountService.unfreezeAccount(accountId);

    request.subscribe({
      next: (response) => {
        this.accounts.update((accounts) =>
          accounts.map((account) =>
            account.id === response.id ? { ...account, status: response.status } : account
          )
        );
        this.successMessage.set(
          action === 'freeze'
            ? 'Account frozen successfully.'
            : 'Account unfrozen successfully.'
        );
        this.updatingAccountId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to update account status.'));
        this.updatingAccountId.set(null);
      }
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return response?.message ?? fallback;
    }

    return fallback;
  }
}
