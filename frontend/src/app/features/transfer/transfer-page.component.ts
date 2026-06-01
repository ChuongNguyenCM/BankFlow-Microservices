import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Account } from '../../core/accounts/account.models';
import { AccountService } from '../../core/accounts/account.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';
import { Transaction } from '../../core/transactions/transaction.models';
import { TransactionService } from '../../core/transactions/transaction.service';

type MovementMode = 'deposit' | 'withdraw' | 'transfer';

@Component({
  selector: 'app-transfer-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="grid gap-7 lg:grid-cols-[1fr_360px] lg:items-start">
      <div class="rounded-bank-card bg-snow p-7">
        <p class="text-sm font-semibold text-graphite">Money movement</p>
        <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
          Move money
        </h2>
        <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
          Deposit, withdraw, or transfer funds between active BankFlow accounts.
        </p>

        @if (errorMessage()) {
          <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
            {{ errorMessage() }}
          </p>
        }

        @if (successTransaction()) {
          <div class="mt-6 rounded-bank-card bg-fog p-6">
            <p class="text-sm font-semibold text-ink">{{ successTitle() }}</p>
            <p class="mt-2 text-sm leading-6 text-graphite">
              Reference {{ successTransaction()?.referenceNumber }} · Status
              {{ successTransaction()?.status }}
            </p>
            <a
              class="mt-4 inline-flex font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              [routerLink]="['/transactions', successTransaction()?.id]"
            >
              View transaction
            </a>
          </div>
        }

        <div class="mt-8 rounded-bank-card bg-fog p-2">
          <div class="grid gap-2 sm:grid-cols-3" role="tablist" aria-label="Money movement mode">
            <button
              type="button"
              class="cursor-pointer rounded-bank-button px-4 py-3 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              [class.bg-snow]="mode() === 'deposit'"
              [class.text-ink]="mode() === 'deposit'"
              [class.text-graphite]="mode() !== 'deposit'"
              (click)="setMode('deposit')"
            >
              Deposit
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-bank-button px-4 py-3 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              [class.bg-snow]="mode() === 'withdraw'"
              [class.text-ink]="mode() === 'withdraw'"
              [class.text-graphite]="mode() !== 'withdraw'"
              (click)="setMode('withdraw')"
            >
              Withdraw
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-bank-button px-4 py-3 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              [class.bg-snow]="mode() === 'transfer'"
              [class.text-ink]="mode() === 'transfer'"
              [class.text-graphite]="mode() !== 'transfer'"
              (click)="setMode('transfer')"
            >
              Transfer
            </button>
          </div>
        </div>

        @if (isLoadingAccounts()) {
          <div class="mt-8 rounded-bank-card bg-fog p-7" aria-live="polite">
            <p class="text-sm font-semibold text-ink">Loading accounts...</p>
            <p class="mt-2 text-sm leading-6 text-graphite">Retrieving available balances.</p>
          </div>
        } @else if (activeAccounts().length === 0) {
          <div class="mt-8 rounded-bank-card bg-fog p-7">
            <p class="text-sm font-semibold text-ink">No active accounts</p>
            <p class="mt-2 text-sm leading-6 text-graphite">
              Create or unfreeze an account before moving money.
            </p>
            <a
              class="mt-4 inline-flex font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
              routerLink="/accounts"
            >
              Go to accounts
            </a>
          </div>
        } @else {
          <form class="mt-8 rounded-bank-card bg-fog p-7" [formGroup]="movementForm" (ngSubmit)="submit()" novalidate>
            <div class="grid gap-5 md:grid-cols-2">
              <label class="block" for="accountId">
                <span class="text-sm font-medium text-ink">{{ accountLabel() }}</span>
                <select
                  id="accountId"
                  formControlName="accountId"
                  class="mt-2 w-full cursor-pointer rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
                >
                  @for (account of activeAccounts(); track account.id) {
                    <option [ngValue]="account.id">
                      {{ account.accountType }} · {{ account.accountNumber }} · {{ formatMoney(account) }}
                    </option>
                  }
                </select>
              </label>

              <label class="block" for="amount">
                <span class="text-sm font-medium text-ink">Amount</span>
                <input
                  id="amount"
                  formControlName="amount"
                  inputmode="decimal"
                  autocomplete="off"
                  placeholder="250.00"
                  class="mt-2 w-full rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 placeholder:text-graphite focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
                />
                @if (movementForm.controls.amount.touched && movementForm.controls.amount.invalid) {
                  <span class="mt-2 block text-sm font-medium text-[#b42318]">
                    Enter a positive amount with up to 2 decimals.
                  </span>
                }
              </label>
            </div>

            @if (mode() === 'transfer') {
              <label class="mt-5 block" for="toAccountNumber">
                <span class="text-sm font-medium text-ink">Receiver account number</span>
                <input
                  id="toAccountNumber"
                  formControlName="toAccountNumber"
                  autocomplete="off"
                  class="mt-2 w-full rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
                />
                @if (movementForm.controls.toAccountNumber.touched && movementForm.controls.toAccountNumber.invalid) {
                  <span class="mt-2 block text-sm font-medium text-[#b42318]">
                    Receiver account number is required.
                  </span>
                }
              </label>
            }

            <label class="mt-5 block" for="description">
              <span class="text-sm font-medium text-ink">Description</span>
              <input
                id="description"
                formControlName="description"
                maxlength="120"
                autocomplete="off"
                placeholder="Optional"
                class="mt-2 w-full rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 placeholder:text-graphite focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
              />
            </label>

            <button
              type="submit"
              class="mt-6 w-full cursor-pointer rounded-bank-button bg-obsidian px-5 py-3 text-[17px] font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
              [disabled]="isSubmitting()"
            >
              {{ submitLabel() }}
            </button>
          </form>
        }
      </div>

      <aside class="rounded-bank-card bg-snow p-7">
        <p class="text-sm font-semibold text-graphite">Available accounts</p>
        <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
          Active balances
        </h3>

        <div class="mt-6 grid gap-3">
          @for (account of activeAccounts(); track account.id) {
            <article class="rounded-bank-card bg-fog p-5">
              <p class="text-sm font-semibold text-ink">{{ account.accountNumber }}</p>
              <p class="mt-2 text-2xl font-bold tracking-normal text-ink">{{ formatMoney(account) }}</p>
              <p class="mt-2 text-sm text-graphite">{{ account.accountType }} · {{ account.status }}</p>
            </article>
          } @empty {
            <p class="rounded-bank-card bg-fog p-5 text-sm leading-6 text-graphite">
              Active balances appear here after accounts load.
            </p>
          }
        </div>
      </aside>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransferPageComponent {
  private readonly accountService = inject(AccountService);
  private readonly transactionService = inject(TransactionService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly isLoadingAccounts = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly mode = signal<MovementMode>('transfer');
  protected readonly errorMessage = signal('');
  protected readonly successTransaction = signal<Transaction | null>(null);
  protected readonly activeAccounts = computed(() =>
    this.accounts().filter((account) => account.status === 'ACTIVE')
  );
  protected readonly successTitle = computed(() => {
    const transaction = this.successTransaction();

    if (!transaction) {
      return '';
    }

    return transaction.status === 'FLAGGED'
      ? 'Transfer completed and flagged for review.'
      : `${this.labelFor(transaction.type)} completed successfully.`;
  });
  protected readonly submitLabel = computed(() =>
    this.isSubmitting() ? 'Submitting...' : this.labelForMode(this.mode())
  );
  protected readonly accountLabel = computed(() =>
    this.mode() === 'transfer' ? 'From account' : 'Account'
  );

  protected readonly movementForm = this.formBuilder.nonNullable.group({
    accountId: [0, [Validators.required, Validators.min(1)]],
    toAccountNumber: [''],
    amount: ['', [Validators.required, Validators.pattern(/^(?!0+(?:\.0{1,2})?$)\d+(?:\.\d{1,2})?$/)]],
    description: ['']
  });

  constructor() {
    this.loadAccounts();
  }

  protected setMode(mode: MovementMode): void {
    this.mode.set(mode);
    this.errorMessage.set('');
    this.successTransaction.set(null);
    this.movementForm.controls.toAccountNumber.setValue('');
  }

  protected submit(): void {
    this.errorMessage.set('');
    this.successTransaction.set(null);

    if (this.mode() === 'transfer') {
      this.movementForm.controls.toAccountNumber.addValidators(Validators.required);
    } else {
      this.movementForm.controls.toAccountNumber.removeValidators(Validators.required);
    }
    this.movementForm.controls.toAccountNumber.updateValueAndValidity();

    if (this.movementForm.invalid) {
      this.movementForm.markAllAsTouched();
      return;
    }

    const formValue = this.movementForm.getRawValue();
    const accountId = formValue.accountId;
    const amount = formValue.amount.trim();
    const description = formValue.description.trim();
    this.isSubmitting.set(true);

    const request =
      this.mode() === 'deposit'
        ? this.transactionService.deposit({ accountId, amount, description })
        : this.mode() === 'withdraw'
          ? this.transactionService.withdraw({ accountId, amount, description })
          : this.transactionService.transfer({
              fromAccountId: accountId,
              toAccountNumber: formValue.toAccountNumber.trim(),
              amount,
              description
            });

    request.subscribe({
      next: (transaction) => {
        this.successTransaction.set(transaction);
        this.isSubmitting.set(false);
        this.movementForm.patchValue({
          amount: '',
          toAccountNumber: '',
          description: ''
        });
        this.loadAccounts();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to complete transaction.'));
        this.isSubmitting.set(false);
      }
    });
  }

  protected formatMoney(account: Account): string {
    return `$${account.balance}`;
  }

  private loadAccounts(): void {
    this.isLoadingAccounts.set(true);
    this.accountService.getMyAccounts().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoadingAccounts.set(false);
        const firstActiveAccount = accounts.find((account) => account.status === 'ACTIVE');

        if (firstActiveAccount && this.movementForm.controls.accountId.value <= 0) {
          this.movementForm.controls.accountId.setValue(firstActiveAccount.id);
        }
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load accounts.'));
        this.accounts.set([]);
        this.isLoadingAccounts.set(false);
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

  private labelFor(type: Transaction['type']): string {
    switch (type) {
      case 'DEPOSIT':
        return 'Deposit';
      case 'WITHDRAW':
        return 'Withdrawal';
      case 'TRANSFER':
        return 'Transfer';
    }
  }

  private labelForMode(mode: MovementMode): string {
    switch (mode) {
      case 'deposit':
        return 'Deposit funds';
      case 'withdraw':
        return 'Withdraw funds';
      case 'transfer':
        return 'Transfer funds';
    }
  }
}
