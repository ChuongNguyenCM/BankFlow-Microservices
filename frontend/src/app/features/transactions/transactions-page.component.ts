import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiErrorResponse } from '../../core/auth/auth.models';
import { PageMetadata, Transaction } from '../../core/transactions/transaction.models';
import { TransactionService } from '../../core/transactions/transaction.service';

@Component({
  selector: 'app-transactions-page',
  imports: [RouterLink],
  template: `
    <section class="rounded-bank-card bg-snow p-7">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p class="text-sm font-semibold text-graphite">Activity</p>
          <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
            Transactions
          </h2>
          <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
            Review deposits, withdrawals, transfers, and any transaction flagged for review.
          </p>
        </div>
        <a
          class="inline-flex rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20"
          routerLink="/transfer"
        >
          Move money
        </a>
      </div>

      @if (errorMessage()) {
        <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {{ errorMessage() }}
        </p>
      }

      <div class="mt-8 rounded-bank-card bg-fog p-7">
        @if (isLoading()) {
          <div aria-live="polite">
            <p class="text-sm font-semibold text-ink">Loading transactions...</p>
            <p class="mt-2 text-sm leading-6 text-graphite">Retrieving activity history.</p>
          </div>
        } @else if (transactions().length === 0) {
          <div>
            <p class="text-sm font-semibold text-ink">No transactions yet</p>
            <p class="mt-2 text-sm leading-6 text-graphite">
              Deposits, withdrawals, and transfers will appear here after they complete.
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full min-w-[760px] border-separate border-spacing-y-3 text-left text-sm">
              <thead class="text-graphite">
                <tr>
                  <th class="px-4 py-2 font-semibold">Created</th>
                  <th class="px-4 py-2 font-semibold">Type</th>
                  <th class="px-4 py-2 font-semibold">Amount</th>
                  <th class="px-4 py-2 font-semibold">Status</th>
                  <th class="px-4 py-2 font-semibold">Reference</th>
                  <th class="px-4 py-2 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                @for (transaction of transactions(); track transaction.id) {
                  <tr class="bg-snow">
                    <td class="rounded-l-bank-small px-4 py-4 text-graphite">
                      {{ formatDate(transaction.createdAt) }}
                    </td>
                    <td class="px-4 py-4 font-semibold text-ink">{{ transaction.type }}</td>
                    <td class="px-4 py-4 font-semibold text-ink">{{ formatMoney(transaction) }}</td>
                    <td class="px-4 py-4">
                      <span
                        class="rounded-bank-button px-3 py-1 text-xs font-semibold"
                        [class.bg-fog]="transaction.status === 'SUCCESS'"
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
                    <td class="rounded-r-bank-small px-4 py-4">
                      <a
                        class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
                        [routerLink]="['/transactions', transaction.id]"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (page()) {
            <div class="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-graphite">
              <p>Page {{ page()!.number + 1 }} of {{ page()!.totalPages || 1 }}</p>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                  [disabled]="page()!.number === 0 || isLoading()"
                  (click)="loadTransactions(page()!.number - 1)"
                >
                  Previous
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                  [disabled]="page()!.number + 1 >= page()!.totalPages || isLoading()"
                  (click)="loadTransactions(page()!.number + 1)"
                >
                  Next
                </button>
              </div>
            </div>
          }
        }
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransactionsPageComponent {
  private readonly transactionService = inject(TransactionService);

  protected readonly transactions = signal<Transaction[]>([]);
  protected readonly page = signal<PageMetadata | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    this.loadTransactions();
  }

  protected loadTransactions(page = 0): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.transactionService.getMyTransactions(page).subscribe({
      next: (response) => {
        this.transactions.set(response.data);
        this.page.set(response.page);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load transactions.'));
        this.transactions.set([]);
        this.page.set(null);
        this.isLoading.set(false);
      }
    });
  }

  protected formatMoney(transaction: Transaction): string {
    return `$${transaction.amount}`;
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleString();
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return response?.message ?? fallback;
    }

    return fallback;
  }
}
