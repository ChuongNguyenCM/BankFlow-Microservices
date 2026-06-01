import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiErrorResponse } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="mx-auto grid max-w-[1100px] gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
      <div class="rounded-bank-card bg-snow p-7">
        <p class="text-sm font-semibold text-graphite">Secure onboarding</p>
        <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink lg:text-6xl">
          Create your account
        </h2>
        <p class="mt-5 max-w-xl text-[17px] leading-[1.47] text-graphite">
          Register with your personal details. BankFlow will create a standard USER account for
          customer banking workflows.
        </p>
        <div class="mt-8 rounded-bank-card bg-fog p-7">
          <p class="text-sm font-semibold text-ink">Built for guarded access</p>
          <p class="mt-2 text-sm leading-6 text-graphite">
            Admin privileges are never self-assigned during registration.
          </p>
        </div>
      </div>

      <form
        class="rounded-bank-card bg-snow p-7"
        [formGroup]="registerForm"
        (ngSubmit)="submit()"
        novalidate
      >
        <div class="space-y-1">
          <h3 class="font-bank-display text-[28px] font-semibold tracking-normal text-ink">Register</h3>
          <p class="text-sm leading-6 text-graphite">All fields are required for Phase 1 authentication.</p>
        </div>

        @if (successMessage()) {
          <p class="mt-5 rounded-bank-small bg-fog px-4 py-3 text-sm font-medium text-ink">
            {{ successMessage() }}
          </p>
        }

        @if (errorMessage()) {
          <div class="mt-5 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm text-[#b42318]">
            <p class="font-medium">{{ errorMessage() }}</p>
            @if (fieldErrors().length > 0) {
              <ul class="mt-2 list-disc space-y-1 pl-5">
                @for (fieldError of fieldErrors(); track fieldError) {
                  <li>{{ fieldError }}</li>
                }
              </ul>
            }
          </div>
        }

        <div class="mt-6 space-y-4">
          <label class="block" for="fullName">
            <span class="text-sm font-medium text-ink">Full name</span>
            <input
              id="fullName"
              type="text"
              autocomplete="name"
              formControlName="fullName"
              class="mt-2 w-full rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
              [attr.aria-invalid]="showFullNameError()"
              aria-describedby="full-name-error"
            />
          </label>
          @if (showFullNameError()) {
            <p id="full-name-error" class="text-sm text-[#b42318]">Full name is required.</p>
          }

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

          <label class="block" for="phoneNumber">
            <span class="text-sm font-medium text-ink">Phone number</span>
            <input
              id="phoneNumber"
              type="tel"
              autocomplete="tel"
              formControlName="phoneNumber"
              class="mt-2 w-full rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
              [attr.aria-invalid]="showPhoneError()"
              aria-describedby="phone-error"
            />
          </label>
          @if (showPhoneError()) {
            <p id="phone-error" class="text-sm text-[#b42318]">Phone number is required.</p>
          }

          <label class="block" for="password">
            <span class="text-sm font-medium text-ink">Password</span>
            <input
              id="password"
              type="password"
              autocomplete="new-password"
              formControlName="password"
              class="mt-2 w-full rounded-bank-small border border-bank-mist bg-fog px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:bg-snow focus:ring-2 focus:ring-action-blue/20"
              [attr.aria-invalid]="showPasswordError()"
              aria-describedby="password-error"
            />
          </label>
          @if (showPasswordError()) {
            <p id="password-error" class="text-sm text-[#b42318]">
              Use at least 8 characters with uppercase, lowercase, and a number.
            </p>
          }
        </div>

        <button
          type="submit"
          class="mt-6 w-full cursor-pointer rounded-bank-button bg-action-blue px-5 py-3 text-[17px] font-normal text-white transition-colors duration-200 hover:bg-link-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20 disabled:cursor-not-allowed disabled:bg-graphite"
          [disabled]="isSubmitting()"
        >
          {{ isSubmitting() ? 'Creating account...' : 'Create account' }}
        </button>

        <p class="mt-5 text-center text-sm text-graphite">
          Already registered?
          <a class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue" routerLink="/login">
            Sign in
          </a>
        </p>
      </form>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegisterPageComponent {
  private readonly authService = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly fieldErrors = signal<string[]>([]);

  protected readonly registerForm = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
      ]
    ]
  });

  protected showFullNameError(): boolean {
    const control = this.registerForm.controls.fullName;
    return control.invalid && (control.dirty || control.touched);
  }

  protected showEmailError(): boolean {
    const control = this.registerForm.controls.email;
    return control.invalid && (control.dirty || control.touched);
  }

  protected showPhoneError(): boolean {
    const control = this.registerForm.controls.phoneNumber;
    return control.invalid && (control.dirty || control.touched);
  }

  protected showPasswordError(): boolean {
    const control = this.registerForm.controls.password;
    return control.invalid && (control.dirty || control.touched);
  }

  protected submit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.fieldErrors.set([]);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.authService.register(this.registerForm.getRawValue()).subscribe({
      next: () => {
        this.successMessage.set('Account created. Redirecting to sign in...');
        this.isSubmitting.set(false);
        window.setTimeout(() => {
          void this.router.navigate(['/login'], {
            queryParams: {
              registered: 'true'
            }
          });
        }, 800);
      },
      error: (error: unknown) => {
        const extracted = this.extractError(error);
        this.errorMessage.set(extracted.message);
        this.fieldErrors.set(extracted.fieldErrors);
        this.isSubmitting.set(false);
      }
    });
  }

  private extractError(error: unknown): { message: string; fieldErrors: string[] } {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return {
        message: response?.message ?? 'Unable to create account.',
        fieldErrors: Object.values(response?.errors ?? {})
      };
    }

    return {
      message: 'Unable to create account.',
      fieldErrors: []
    };
  }
}
