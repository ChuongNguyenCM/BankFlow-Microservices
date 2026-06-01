import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  FraudAlert,
  FraudAlertReviewStatus,
  PageMetadata
} from '../../core/admin/admin-monitoring.models';
import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';

@Component({
  selector: 'app-fraud-alerts-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="rounded-bank-card bg-snow p-7">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <a
            class="font-medium text-link-blue transition-colors duration-200 hover:text-action-blue focus:outline-none focus:ring-2 focus:ring-action-blue/20"
            routerLink="/admin"
          >
            Back to admin
          </a>
          <p class="mt-6 text-sm font-semibold text-graphite">Fraud monitoring</p>
          <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
            Fraud Alerts
          </h2>
          <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
            Review suspicious transfers that completed under the MVP detective fraud model.
          </p>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
          [disabled]="isLoading()"
          (click)="loadFraudAlerts(page()?.number ?? 0)"
        >
          Refresh
        </button>
      </div>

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

      <div class="mt-8 rounded-bank-card bg-fog p-7">
        @if (isLoading()) {
          <div aria-live="polite">
            <p class="text-sm font-semibold text-ink">Loading fraud alerts...</p>
            <p class="mt-2 text-sm leading-6 text-graphite">Retrieving fraud review queue.</p>
          </div>
        } @else if (alerts().length === 0) {
          <div>
            <p class="text-sm font-semibold text-ink">No fraud alerts</p>
            <p class="mt-2 text-sm leading-6 text-graphite">
              Suspicious transfers will appear here after fraud rules flag them.
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full min-w-[920px] border-separate border-spacing-y-3 text-left text-sm">
              <thead class="text-graphite">
                <tr>
                  <th class="px-4 py-2 font-semibold">Created</th>
                  <th class="px-4 py-2 font-semibold">Risk</th>
                  <th class="px-4 py-2 font-semibold">Status</th>
                  <th class="px-4 py-2 font-semibold">Reference</th>
                  <th class="px-4 py-2 font-semibold">Accounts</th>
                  <th class="px-4 py-2 font-semibold">Amount</th>
                  <th class="px-4 py-2 font-semibold">Reason</th>
                  <th class="px-4 py-2 font-semibold">Review</th>
                </tr>
              </thead>
              <tbody>
                @for (alert of alerts(); track alert.id) {
                  <tr class="bg-snow">
                    <td class="rounded-l-bank-small px-4 py-4 text-graphite">
                      {{ formatDate(alert.createdAt) }}
                    </td>
                    <td class="px-4 py-4">
                      <span
                        class="rounded-bank-button px-3 py-1 text-xs font-semibold"
                        [class.bg-[#fee2e2]]="alert.riskLevel === 'HIGH'"
                        [class.text-[#b42318]]="alert.riskLevel === 'HIGH'"
                        [class.bg-[#fff4e5]]="alert.riskLevel === 'MEDIUM'"
                        [class.text-caution]="alert.riskLevel === 'MEDIUM'"
                        [class.bg-fog]="alert.riskLevel === 'LOW'"
                        [class.text-ink]="alert.riskLevel === 'LOW'"
                      >
                        {{ alert.riskLevel }}
                      </span>
                    </td>
                    <td class="px-4 py-4">
                      <span
                        class="rounded-bank-button px-3 py-1 text-xs font-semibold"
                        [class.bg-[#fff4e5]]="alert.status === 'OPEN'"
                        [class.text-caution]="alert.status === 'OPEN'"
                        [class.bg-fog]="alert.status !== 'OPEN'"
                        [class.text-ink]="alert.status !== 'OPEN'"
                      >
                        {{ alert.status }}
                      </span>
                    </td>
                    <td class="px-4 py-4 font-semibold text-ink">{{ alert.referenceNumber }}</td>
                    <td class="px-4 py-4 text-graphite">
                      {{ alert.senderAccountId }} -> {{ alert.receiverAccountId }} · User {{ alert.actorUserId }}
                    </td>
                    <td class="px-4 py-4 text-graphite">{{ formatAmount(alert.amount) }}</td>
                    <td class="px-4 py-4 text-graphite">{{ alert.reason }}</td>
                    <td class="rounded-r-bank-small px-4 py-4">
                      <button
                        type="button"
                        class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                        [attr.data-testid]="'review-alert-' + alert.id"
                        [disabled]="alert.status !== 'OPEN' || reviewingAlertId() === alert.id"
                        (click)="selectAlert(alert)"
                      >
                        {{ alert.status === 'OPEN' ? 'Review' : 'Closed' }}
                      </button>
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
                  (click)="loadFraudAlerts(page()!.number - 1)"
                >
                  Previous
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                  [disabled]="page()!.number + 1 >= page()!.totalPages || isLoading()"
                  (click)="loadFraudAlerts(page()!.number + 1)"
                >
                  Next
                </button>
              </div>
            </div>
          }
        }
      </div>

      @if (selectedAlert()) {
        <form
          class="mt-7 rounded-bank-card bg-fog p-7"
          [formGroup]="reviewForm"
          (ngSubmit)="submitReview()"
          novalidate
        >
          <div class="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p class="text-sm font-semibold text-graphite">
                Alert #{{ selectedAlert()?.id }} · {{ selectedAlert()?.referenceNumber }}
              </p>
              <h3 class="mt-2 font-bank-display text-[28px] font-semibold tracking-normal text-ink">
                Review decision
              </h3>
            </div>
            <button
              type="button"
              class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20"
              (click)="clearSelectedAlert()"
            >
              Cancel
            </button>
          </div>

          <div class="mt-6 grid gap-5 md:grid-cols-[260px_1fr]">
            <label class="block" for="reviewStatus">
              <span class="text-sm font-medium text-ink">Status</span>
              <select
                id="reviewStatus"
                formControlName="status"
                class="mt-2 w-full cursor-pointer rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
              >
                @for (status of reviewStatuses; track status) {
                  <option [ngValue]="status">{{ status }}</option>
                }
              </select>
            </label>

            <label class="block" for="reviewNote">
              <span class="text-sm font-medium text-ink">Review note</span>
              <input
                id="reviewNote"
                formControlName="reviewNote"
                maxlength="500"
                autocomplete="off"
                class="mt-2 w-full rounded-bank-small border border-bank-mist bg-snow px-4 py-3 text-[17px] text-ink outline-none transition-colors duration-200 focus:border-action-blue focus:ring-2 focus:ring-action-blue/20"
              />
              @if (reviewForm.controls.reviewNote.touched && reviewForm.controls.reviewNote.hasError('maxlength')) {
                <span class="mt-2 block text-sm font-medium text-[#b42318]">
                  Review note must be 500 characters or fewer.
                </span>
              }
            </label>
          </div>

          <button
            type="submit"
            class="mt-6 cursor-pointer rounded-bank-button bg-obsidian px-5 py-3 text-[17px] font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
            [disabled]="reviewingAlertId() === selectedAlert()?.id"
          >
            {{ reviewingAlertId() === selectedAlert()?.id ? 'Saving...' : 'Save review' }}
          </button>
        </form>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FraudAlertsPageComponent {
  private readonly adminMonitoringService = inject(AdminMonitoringService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly reviewStatuses: FraudAlertReviewStatus[] = [
    'REVIEWED',
    'DISMISSED',
    'CONFIRMED'
  ];
  protected readonly alerts = signal<FraudAlert[]>([]);
  protected readonly page = signal<PageMetadata | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly reviewingAlertId = signal<number | null>(null);
  protected readonly selectedAlertId = signal<number | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');

  protected readonly reviewForm = this.formBuilder.nonNullable.group({
    status: ['REVIEWED' as FraudAlertReviewStatus, Validators.required],
    reviewNote: ['', Validators.maxLength(500)]
  });

  constructor() {
    this.loadFraudAlerts();
  }

  protected loadFraudAlerts(page = 0): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.adminMonitoringService.getFraudAlerts(page).subscribe({
      next: (response) => {
        this.alerts.set(response.data);
        this.page.set(response.page);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load fraud alerts.'));
        this.alerts.set([]);
        this.page.set(null);
        this.isLoading.set(false);
      }
    });
  }

  protected selectAlert(alert: FraudAlert): void {
    this.successMessage.set('');
    this.errorMessage.set('');
    this.selectedAlertId.set(alert.id);
    this.reviewForm.reset({
      status: 'REVIEWED',
      reviewNote: ''
    });
  }

  protected selectedAlert(): FraudAlert | null {
    const selectedAlertId = this.selectedAlertId();

    return this.alerts().find((alert) => alert.id === selectedAlertId) ?? null;
  }

  protected clearSelectedAlert(): void {
    this.selectedAlertId.set(null);
  }

  protected submitReview(): void {
    const alert = this.selectedAlert();

    if (!alert) {
      return;
    }

    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    this.reviewingAlertId.set(alert.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.adminMonitoringService.reviewFraudAlert(alert.id, this.reviewForm.getRawValue()).subscribe({
      next: (response) => {
        this.alerts.update((alerts) =>
          alerts.map((candidate) =>
            candidate.id === response.id
              ? { ...candidate, status: response.status }
              : candidate
          )
        );
        this.successMessage.set('Fraud alert reviewed successfully.');
        this.reviewingAlertId.set(null);
        this.selectedAlertId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to review fraud alert.'));
        this.reviewingAlertId.set(null);
      }
    });
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleString();
  }

  protected formatAmount(value: string | number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value));
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as Partial<ApiErrorResponse> | null;
      return response?.message ?? fallback;
    }

    return fallback;
  }
}
