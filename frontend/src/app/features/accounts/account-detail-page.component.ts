import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Account } from '../../core/accounts/account.models';
import { AccountService } from '../../core/accounts/account.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';

@Component({
  selector: 'app-account-detail-page',
  imports: [RouterLink],
  template: `
    <section class="rounded-bank-card bg-snow p-7">
      <a
        class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
        routerLink="/accounts"
      >
        Back to accounts
      </a>

      @if (isLoading()) {
        <div class="mt-8 rounded-bank-card bg-fog p-7" aria-live="polite">
          <p class="text-sm font-semibold text-ink">Loading account...</p>
          <p class="mt-2 text-sm leading-6 text-graphite">Retrieving account detail.</p>
        </div>
      } @else if (errorMessage()) {
        <div class="mt-8 rounded-bank-card bg-[#fee2e2] p-7">
          <p class="text-sm font-semibold text-[#b42318]">{{ errorMessage() }}</p>
          <p class="mt-2 text-sm leading-6 text-[#b42318]">
            The account may not exist, or you may not have permission to view it.
          </p>
        </div>
      } @else if (account()) {
        <div class="mt-8 grid gap-7 lg:grid-cols-[1fr_320px]">
          <div>
            <p class="text-sm font-semibold text-graphite">{{ account()?.accountType }}</p>
            <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
              {{ account()?.accountNumber }}
            </h2>
            <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
              Account detail, status, and current balance for this protected BankFlow account.
            </p>
          </div>

          <aside class="rounded-bank-card bg-fog p-7">
            <p class="text-sm text-graphite">Balance</p>
            <p class="mt-2 text-4xl font-bold tracking-normal text-ink">
              {{ formatMoney(account()!) }}
            </p>
            <dl class="mt-6 space-y-4 text-sm">
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Status</dt>
                <dd class="font-semibold text-ink">{{ account()?.status }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Currency</dt>
                <dd class="font-semibold text-ink">{{ account()?.currency }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-graphite">Created</dt>
                <dd class="font-semibold text-ink">{{ account()?.createdAt }}</dd>
              </div>
            </dl>
          </aside>
        </div>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AccountDetailPageComponent {
  private readonly accountService = inject(AccountService);
  private readonly route = inject(ActivatedRoute);

  protected readonly account = signal<Account | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    this.loadAccount();
  }

  protected formatMoney(account: Account): string {
    return `$${account.balance}`;
  }

  private loadAccount(): void {
    const accountId = Number(this.route.snapshot.paramMap.get('accountId'));

    if (!Number.isInteger(accountId) || accountId <= 0) {
      this.errorMessage.set('Account not found');
      this.isLoading.set(false);
      return;
    }

    this.accountService.getAccount(accountId).subscribe({
      next: (account) => {
        this.account.set(account);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load account.'));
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
