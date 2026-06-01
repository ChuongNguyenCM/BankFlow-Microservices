import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApiErrorResponse } from '../../core/auth/auth.models';
import { Transaction } from '../../core/transactions/transaction.models';
import { TransactionService } from '../../core/transactions/transaction.service';

@Component({
  selector: 'app-transaction-detail-page',
  imports: [RouterLink],
  template: `
    <section class="rounded-bank-card bg-snow p-7">
      <a
        class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
        routerLink="/transactions"
      >
        Back to transactions
      </a>

      @if (isLoading()) {
        <div class="mt-8 rounded-bank-card bg-fog p-7" aria-live="polite">
          <p class="text-sm font-semibold text-ink">Loading transaction...</p>
          <p class="mt-2 text-sm leading-6 text-graphite">Retrieving transaction detail.</p>
        </div>
      } @else if (errorMessage()) {
        <div class="mt-8 rounded-bank-card bg-[#fee2e2] p-7">
          <p class="text-sm font-semibold text-[#b42318]">{{ errorMessage() }}</p>
          <p class="mt-2 text-sm leading-6 text-[#b42318]">
            The transaction may not exist, or you may not have permission to view it.
          </p>
        </div>
      } @else if (transaction()) {
        <div class="mt-8 grid gap-7 lg:grid-cols-[1fr_340px]">
          <div>
            <p class="text-sm font-semibold text-graphite">{{ transaction()?.type }}</p>
            <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
              {{ transaction()?.referenceNumber }}
            </h2>
            <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
              {{ transaction()?.description || 'No description provided.' }}
            </p>
          </div>

          <aside class="rounded-bank-card bg-fog p-7">
            <p class="text-sm text-graphite">Amount</p>
            <p class="mt-2 text-4xl font-bold tracking-normal text-ink">
              {{ formatMoney(transaction()!) }}
            </p>
            <dl class="mt-6 space-y-4 text-sm">
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Status</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.status }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Currency</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.currency }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Sender</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.senderAccountId || 'None' }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Receiver</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.receiverAccountId || 'None' }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Created</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.createdAt }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Completed</dt>
                <dd class="font-semibold text-ink">{{ transaction()?.completedAt || 'Pending' }}</dd>
              </div>
            </dl>
          </aside>
        </div>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransactionDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly transactionService = inject(TransactionService);

  protected readonly transaction = signal<Transaction | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    this.loadTransaction();
  }

  protected formatMoney(transaction: Transaction): string {
    return `$${transaction.amount}`;
  }

  private loadTransaction(): void {
    const transactionId = Number(this.route.snapshot.paramMap.get('transactionId'));

    if (!Number.isInteger(transactionId) || transactionId <= 0) {
      this.errorMessage.set('Transaction not found');
      this.isLoading.set(false);
      return;
    }

    this.transactionService.getTransaction(transactionId).subscribe({
      next: (transaction) => {
        this.transaction.set(transaction);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load transaction.'));
        this.isLoading.set(false);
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
