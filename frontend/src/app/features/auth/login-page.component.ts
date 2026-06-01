import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiErrorResponse } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="mx-auto grid max-w-[1100px] gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
      <div class="rounded-bank-card bg-snow p-7">
        <p class="text-sm font-semibold text-graphite">Authentication</p>
        <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink lg:text-6xl">
          Sign in to BankFlow
        </h2>
        <p class="mt-5 max-w-xl text-[17px] leading-[1.47] text-graphite">
          Access your dashboard, accounts, transfers, and transaction history with your secured
          credentials.
        </p>
        <div class="mt-8 rounded-bank-card bg-fog p-7">
          <p class="text-sm font-semibold text-ink">Private by default</p>
          <p class="mt-2 text-sm leading-6 text-graphite">
            Tokens stay on this device for the MVP. Sign out when using a shared workstation.
          </p>
        </div>
      </div>

      <form
        class="rounded-bank-card bg-snow p-7"
        [formGroup]="loginForm"
        (ngSubmit)="submit()"
        novalidate
      >
        <div class="space-y-1">
          <h3 class="font-bank-display text-[28px] font-semibold tracking-normal text-ink">Login</h3>
          <p class="text-sm leading-6 text-graphite">Use the email and password on your BankFlow account.</p>
        </div>

        @if (successMessage()) {
          <p class="mt-5 rounded-bank-small bg-fog px-4 py-3 text-sm font-medium text-ink">
            {{ successMessage() }}
          </p>
        }

        @if (errorMessage()) {
          <p class="mt-5 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
            {{ errorMessage() }}
          </p>
        }

        <div class="mt-6 space-y-4">
          <label class="block" for="email">
            <span class="text-sm font-medium text-ink">Email</span>
            <input
              id="email"
              type="email"
              autocomplete="email"
              formControlName="email"
              class="mt-2 w-full rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
              [attr.aria-invalid]="showEmailError()"
              aria-describedby="email-error"
            />
          </label>
          @if (showEmailError()) {
            <p id="email-error" class="text-sm text-[#b42318]">Enter a valid email address.</p>
          }

          <label class="block" for="password">
            <span class="text-sm font-medium text-ink">Password</span>
            <input
              id="password"
              type="password"
              autocomplete="current-password"
              formControlName="password"
              class="mt-2 w-full rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
              [attr.aria-invalid]="showPasswordError()"
              aria-describedby="password-error"
            />
          </label>
          @if (showPasswordError()) {
            <p id="password-error" class="text-sm text-[#b42318]">Password is required.</p>
          }
        </div>

        <button
          type="submit"
          class="mt-6 w-full cursor-pointer rounded-bank-button bg-obsidian px-5 py-3 text-[17px] font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
          [disabled]="isSubmitting()"
        >
          {{ isSubmitting() ? 'Signing in...' : 'Sign in' }}
        </button>

        <p class="mt-5 text-center text-sm text-graphite">
          Need an account?
          <a class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue" routerLink="/register">
            Register
          </a>
        </p>
      </form>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginPageComponent {
  private readonly authService = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal(this.initialSuccessMessage());

  protected readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected showEmailError(): boolean {
    const control = this.loginForm.controls.email;
    return control.invalid && (control.dirty || control.touched);
  }

  protected showPasswordError(): boolean {
    const control = this.loginForm.controls.password;
    return control.invalid && (control.dirty || control.touched);
  }

  protected submit(): void {
    this.successMessage.set('');
    this.errorMessage.set('');

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/dashboard';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to sign in.'));
        this.isSubmitting.set(false);
      }
    });
  }

  private initialSuccessMessage(): string {
    return this.route.snapshot.queryParamMap.get('registered') === 'true'
      ? 'Registration complete. Sign in with your new account.'
      : '';
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return response?.message ?? fallback;
    }

    return fallback;
  }
}
