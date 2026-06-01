import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Account, AccountType } from '../../core/accounts/account.models';
import { AccountService } from '../../core/accounts/account.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';

@Component({
  selector: 'app-accounts-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="grid gap-7 lg:grid-cols-[1fr_360px] lg:items-start">
      <div class="rounded-bank-card bg-snow p-7">
        <p class="text-sm font-semibold text-graphite">Bank accounts</p>
        <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
          Accounts
        </h2>
        <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
          View your account balances, status, and account numbers from one protected workspace.
        </p>

        @if (successMessage()) {
          <p class="mt-6 rounded-bank-small bg-fog px-4 py-3 text-sm font-medium text-ink">
            {{ successMessage() }}
          </p>
        }

        @if (errorMessage()) {
          <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
            {{ errorMessage() }}
          </p>
        }

        <div class="mt-8">
          @if (isLoading()) {
            <div class="rounded-bank-card bg-fog p-7" aria-live="polite">
              <p class="text-sm font-semibold text-ink">Loading accounts...</p>
              <p class="mt-2 text-sm leading-6 text-graphite">Retrieving your account list.</p>
            </div>
          } @else if (hasNoAccounts()) {
            <div class="rounded-bank-card bg-fog p-7">
              <p class="text-sm font-semibold text-ink">No accounts yet</p>
              <p class="mt-2 text-sm leading-6 text-graphite">
                Create a checking or savings account to start tracking balances in BankFlow.
              </p>
            </div>
          } @else {
            <div class="grid gap-4 md:grid-cols-2">
              @for (account of accounts(); track account.id) {
                <article class="rounded-bank-card bg-fog p-7">
                  <div class="flex items-start justify-between gap-4">
                    <div>
                      <p class="text-sm font-semibold text-graphite">{{ account.accountType }}</p>
                      <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
                        {{ account.accountNumber }}
                      </h3>
                    </div>
                    <span
                      class="rounded-bank-button px-3 py-1 text-xs font-semibold"
                      [class.bg-snow]="account.status === 'ACTIVE'"
                      [class.text-ink]="account.status === 'ACTIVE'"
                      [class.bg-[#fff4e5]]="account.status !== 'ACTIVE'"
                      [class.text-caution]="account.status !== 'ACTIVE'"
                    >
                      {{ account.status }}
                    </span>
                  </div>

                  <p class="mt-6 text-sm text-graphite">Balance</p>
                  <p class="mt-2 text-4xl font-bold tracking-normal text-ink">
                    {{ formatMoney(account) }}
                  </p>

                  <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <p class="text-sm text-graphite">Currency {{ account.currency }}</p>
                    <a
                      class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
                      [routerLink]="['/accounts', account.id]"
                    >
                      View detail
                    </a>
                  </div>
                </article>
              }
            </div>
          }
        </div>
      </div>

      <form
        class="rounded-bank-card bg-snow p-7"
        [formGroup]="createAccountForm"
        (ngSubmit)="submit()"
        novalidate
      >
        <div class="space-y-1">
          <h3 class="font-bank-display text-[28px] font-semibold tracking-normal text-ink">Create account</h3>
          <p class="text-sm leading-6 text-graphite">MVP accounts use USD only.</p>
        </div>

        <label class="mt-6 block" for="accountType">
          <span class="text-sm font-medium text-ink">Account type</span>
          <select
            id="accountType"
            formControlName="accountType"
            class="mt-2 w-full cursor-pointer rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
          >
            <option value="CHECKING">Checking</option>
            <option value="SAVINGS">Savings</option>
          </select>
        </label>

        <button
          type="submit"
          class="mt-6 w-full cursor-pointer rounded-bank-button bg-obsidian px-5 py-3 text-[17px] font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
          [disabled]="isSubmitting()"
        >
          {{ isSubmitting() ? 'Creating account...' : 'Create account' }}
        </button>
      </form>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AccountsPageComponent {
  private readonly accountService = inject(AccountService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly hasNoAccounts = computed(() => !this.isLoading() && this.accounts().length === 0);

  protected readonly createAccountForm = this.formBuilder.nonNullable.group({
    accountType: ['CHECKING', [Validators.required]]
  });

  constructor() {
    this.loadAccounts();
  }

  protected submit(): void {
    this.successMessage.set('');
    this.errorMessage.set('');

    if (this.createAccountForm.invalid) {
      this.createAccountForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.accountService
      .createAccount({
        accountType: this.createAccountForm.controls.accountType.value as AccountType,
        currency: 'USD'
      })
      .subscribe({
        next: () => {
          this.successMessage.set('Account created successfully.');
          this.createAccountForm.reset({ accountType: 'CHECKING' });
          this.isSubmitting.set(false);
          this.loadAccounts();
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to create account.'));
          this.isSubmitting.set(false);
        }
      });
  }

  protected formatMoney(account: Account): string {
    return `$${account.balance}`;
  }

  private loadAccounts(): void {
    this.isLoading.set(true);
    this.accountService.getMyAccounts().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load accounts.'));
        this.accounts.set([]);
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
