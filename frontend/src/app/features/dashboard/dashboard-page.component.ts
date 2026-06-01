import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Account } from '../../core/accounts/account.models';
import { AccountService } from '../../core/accounts/account.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';
import { Transaction } from '../../core/transactions/transaction.models';
import { TransactionService } from '../../core/transactions/transaction.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="grid gap-7">
      <div class="rounded-bank-card bg-snow p-7">
        <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="text-sm font-semibold text-graphite">Overview</p>
            <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
              Dashboard
            </h2>
            <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
              Track balances, account health, and recent movement from one protected workspace.
            </p>
          </div>

          <a
            class="inline-flex w-fit rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20"
            routerLink="/transfer"
          >
            Move money
          </a>
        </div>

        @if (accountErrorMessage() || transactionErrorMessage()) {
          <div class="mt-6 grid gap-3" aria-live="polite">
            @if (accountErrorMessage()) {
              <p class="rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
                {{ accountErrorMessage() }}
              </p>
            }
            @if (transactionErrorMessage()) {
              <p class="rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
                {{ transactionErrorMessage() }}
              </p>
            }
          </div>
        }

        <div class="mt-8 grid gap-4 md:grid-cols-3">
          <article class="rounded-bank-card bg-fog p-7">
            <p class="text-sm text-graphite">Total balance</p>
            <p class="mt-3 text-3xl font-bold tracking-normal text-ink">
              {{ isLoadingAccounts() ? '...' : totalBalanceLabel() }}
            </p>
            <p class="mt-3 text-sm leading-6 text-graphite">
              Across {{ accountCount() }} account{{ accountCount() === 1 ? '' : 's' }}
            </p>
          </article>

          <article class="rounded-bank-card bg-fog p-7">
            <p class="text-sm text-graphite">Active accounts</p>
            <p class="mt-3 text-3xl font-bold tracking-normal text-ink">
              {{ isLoadingAccounts() ? '...' : activeAccountCount() }}
            </p>
            <p class="mt-3 text-sm leading-6 text-graphite">
              {{ restrictedAccountCount() }} frozen or closed
            </p>
          </article>

          <article class="rounded-bank-card bg-obsidian p-7 text-white">
            <p class="text-sm text-white/70">Review signal</p>
            <p class="mt-3 text-3xl font-bold tracking-normal">
              {{ isLoadingTransactions() ? '...' : flaggedTransactionCount() }}
            </p>
            <p class="mt-3 text-sm leading-6 text-white/70">
              Flagged transactions in recent activity
            </p>
          </article>
        </div>
      </div>

      <div class="grid gap-7 xl:grid-cols-[1fr_420px] xl:items-start">
        <section class="rounded-bank-card bg-snow p-7">
          <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p class="text-sm font-semibold text-graphite">Balance chart</p>
              <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
                Account distribution
              </h3>
            </div>
            <a
              class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              routerLink="/accounts"
            >
              Accounts
            </a>
          </div>

          <div class="mt-6">
            @if (isLoadingAccounts()) {
              <div class="rounded-bank-card bg-fog p-7" aria-live="polite">
                <p class="text-sm font-semibold text-ink">Loading balances...</p>
                <p class="mt-2 text-sm leading-6 text-graphite">Retrieving account summaries.</p>
              </div>
            } @else if (accounts().length === 0) {
              <div class="rounded-bank-card bg-fog p-7">
                <p class="text-sm font-semibold text-ink">No accounts yet</p>
                <p class="mt-2 text-sm leading-6 text-graphite">
                  Create an account to populate the balance chart.
                </p>
              </div>
            } @else {
              <div class="grid gap-4">
                @for (account of accounts(); track account.id) {
                  <article class="rounded-bank-card bg-fog p-5">
                    <div class="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <p class="text-sm font-semibold text-ink">{{ account.accountType }}</p>
                        <p class="mt-1 text-sm text-graphite">{{ account.accountNumber }}</p>
                      </div>
                      <p class="text-lg font-bold tracking-normal text-ink">{{ formatAccountMoney(account) }}</p>
                    </div>
                    <div class="mt-4 h-3 overflow-hidden rounded-bank-button bg-snow">
                      <div
                        class="h-full rounded-bank-button bg-action-blue"
                        [style.width.%]="balanceShare(account)"
                        aria-hidden="true"
                      ></div>
                    </div>
                    <p class="mt-3 text-xs font-semibold text-graphite">{{ account.status }}</p>
                  </article>
                }
              </div>
            }
          </div>
        </section>

        <section class="rounded-bank-card bg-snow p-7">
          <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p class="text-sm font-semibold text-graphite">Activity chart</p>
              <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
                Recent movement
              </h3>
            </div>
            <a
              class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              routerLink="/transactions"
            >
              Transactions
            </a>
          </div>

          <div class="mt-6">
            @if (isLoadingTransactions()) {
              <div class="rounded-bank-card bg-fog p-7" aria-live="polite">
                <p class="text-sm font-semibold text-ink">Loading activity...</p>
                <p class="mt-2 text-sm leading-6 text-graphite">Retrieving recent transactions.</p>
              </div>
            } @else if (recentTransactions().length === 0) {
              <div class="rounded-bank-card bg-fog p-7">
                <p class="text-sm font-semibold text-ink">No transactions yet</p>
                <p class="mt-2 text-sm leading-6 text-graphite">
                  Deposits, withdrawals, and transfers will appear here.
                </p>
              </div>
            } @else {
              <div class="flex h-40 items-end gap-3 rounded-bank-card bg-fog p-5">
                @for (transaction of recentTransactions(); track transaction.id) {
                  <div class="flex min-w-0 flex-1 flex-col items-center gap-2">
                    <div
                      class="w-full rounded-bank-button"
                      [class.bg-action-blue]="transaction.status === 'SUCCESS'"
                      [class.bg-caution]="transaction.status === 'FLAGGED'"
                      [class.bg-[#b42318]]="transaction.status === 'FAILED'"
                      [style.height.%]="transactionBarHeight(transaction)"
                      [attr.aria-label]="transaction.type + ' ' + formatTransactionMoney(transaction)"
                    ></div>
                    <p class="w-full truncate text-center text-[11px] font-semibold text-graphite">
                      {{ transaction.type }}
                    </p>
                  </div>
                }
              </div>

              <div class="mt-5 grid gap-3">
                @for (transaction of recentTransactions(); track transaction.id) {
                  <article class="rounded-bank-small bg-fog px-4 py-3">
                    <div class="flex items-start justify-between gap-3">
                      <div>
                        <p class="text-sm font-semibold text-ink">{{ transaction.type }}</p>
                        <p class="mt-1 text-xs text-graphite">{{ formatDate(transaction.createdAt) }}</p>
                      </div>
                      <div class="text-right">
                        <p class="text-sm font-bold tracking-normal text-ink">
                          {{ formatTransactionMoney(transaction) }}
                        </p>
                        <p class="mt-1 text-xs font-semibold text-graphite">{{ transaction.status }}</p>
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        </section>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPageComponent {
  private readonly accountService = inject(AccountService);
  private readonly transactionService = inject(TransactionService);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly transactions = signal<Transaction[]>([]);
  protected readonly isLoadingAccounts = signal(true);
  protected readonly isLoadingTransactions = signal(true);
  protected readonly accountErrorMessage = signal('');
  protected readonly transactionErrorMessage = signal('');
  protected readonly accountCount = computed(() => this.accounts().length);
  protected readonly activeAccountCount = computed(
    () => this.accounts().filter((account) => account.status === 'ACTIVE').length
  );
  protected readonly restrictedAccountCount = computed(
    () => this.accounts().filter((account) => account.status !== 'ACTIVE').length
  );
  protected readonly flaggedTransactionCount = computed(
    () => this.transactions().filter((transaction) => transaction.status === 'FLAGGED').length
  );
  protected readonly totalBalance = computed(() =>
    this.accounts().reduce((total, account) => total + this.parseMoney(account.balance), 0)
  );
  protected readonly totalBalanceLabel = computed(() => this.formatCurrency(this.totalBalance()));
  protected readonly recentTransactions = computed(() => this.transactions().slice(0, 5));
  protected readonly maxAccountBalance = computed(() =>
    Math.max(...this.accounts().map((account) => this.parseMoney(account.balance)), 1)
  );
  protected readonly maxTransactionAmount = computed(() =>
    Math.max(
      ...this.recentTransactions().map((transaction) => this.parseMoney(transaction.amount)),
      1
    )
  );

  constructor() {
    this.loadAccounts();
    this.loadTransactions();
  }

  protected balanceShare(account: Account): number {
    const percent = (this.parseMoney(account.balance) / this.maxAccountBalance()) * 100;
    return Math.max(Math.round(percent), 4);
  }

  protected transactionBarHeight(transaction: Transaction): number {
    const percent = (this.parseMoney(transaction.amount) / this.maxTransactionAmount()) * 100;
    return Math.max(Math.round(percent), 14);
  }

  protected formatAccountMoney(account: Account): string {
    return this.formatCurrency(this.parseMoney(account.balance), account.currency);
  }

  protected formatTransactionMoney(transaction: Transaction): string {
    return this.formatCurrency(this.parseMoney(transaction.amount), transaction.currency);
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleDateString();
  }

  private loadAccounts(): void {
    this.isLoadingAccounts.set(true);
    this.accountErrorMessage.set('');
    this.accountService.getMyAccounts().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoadingAccounts.set(false);
      },
      error: (error: unknown) => {
        this.accountErrorMessage.set(this.extractErrorMessage(error, 'Unable to load account summary.'));
        this.accounts.set([]);
        this.isLoadingAccounts.set(false);
      }
    });
  }

  private loadTransactions(): void {
    this.isLoadingTransactions.set(true);
    this.transactionErrorMessage.set('');
    this.transactionService.getMyTransactions(0, 6).subscribe({
      next: (response) => {
        this.transactions.set(response.data);
        this.isLoadingTransactions.set(false);
      },
      error: (error: unknown) => {
        this.transactionErrorMessage.set(
          this.extractErrorMessage(error, 'Unable to load transaction summary.')
        );
        this.transactions.set([]);
        this.isLoadingTransactions.set(false);
      }
    });
  }

  private parseMoney(value: string): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatCurrency(value: number, currency = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
    }).format(value);
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return response?.message ?? fallback;
    }

    return fallback;
  }
}
