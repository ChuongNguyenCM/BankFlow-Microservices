import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuditLog, PageMetadata } from '../../core/admin/admin-monitoring.models';
import { AdminMonitoringService } from '../../core/admin/admin-monitoring.service';
import { ApiErrorResponse } from '../../core/auth/auth.models';

@Component({
  selector: 'app-audit-logs-page',
  imports: [RouterLink],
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
          <p class="mt-6 text-sm font-semibold text-graphite">Audit trail</p>
          <h2 class="mt-4 font-bank-display text-5xl font-bold leading-[1.08] tracking-normal text-ink">
            Audit Logs
          </h2>
          <p class="mt-5 max-w-2xl text-[17px] leading-[1.47] text-graphite">
            Inspect security-sensitive events and administrative actions across BankFlow.
          </p>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded-bank-button bg-obsidian px-4 py-2 text-sm font-normal text-white transition-colors duration-200 hover:bg-ink focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:bg-graphite"
          [disabled]="isLoading()"
          (click)="loadAuditLogs(page()?.number ?? 0)"
        >
          Refresh
        </button>
      </div>

      @if (errorMessage()) {
        <p class="mt-6 rounded-bank-small bg-[#fee2e2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {{ errorMessage() }}
        </p>
      }

      <div class="mt-8 rounded-bank-card bg-fog p-7">
        @if (isLoading()) {
          <div aria-live="polite">
            <p class="text-sm font-semibold text-ink">Loading audit logs...</p>
            <p class="mt-2 text-sm leading-6 text-graphite">Retrieving audit trail.</p>
          </div>
        } @else if (auditLogs().length === 0) {
          <div>
            <p class="text-sm font-semibold text-ink">No audit logs</p>
            <p class="mt-2 text-sm leading-6 text-graphite">
              Important security and money movement actions will appear here.
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full min-w-[900px] border-separate border-spacing-y-3 text-left text-sm">
              <thead class="text-graphite">
                <tr>
                  <th class="px-4 py-2 font-semibold">Created</th>
                  <th class="px-4 py-2 font-semibold">Action</th>
                  <th class="px-4 py-2 font-semibold">Actor</th>
                  <th class="px-4 py-2 font-semibold">Entity</th>
                  <th class="px-4 py-2 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody>
                @for (auditLog of auditLogs(); track auditLog.id) {
                  <tr class="bg-snow">
                    <td class="rounded-l-bank-small px-4 py-4 text-graphite">
                      {{ formatDate(auditLog.createdAt) }}
                    </td>
                    <td class="px-4 py-4 font-semibold text-ink">{{ auditLog.action }}</td>
                    <td class="px-4 py-4 text-graphite">
                      {{ auditLog.actorUserId || 'System' }}
                    </td>
                    <td class="px-4 py-4 text-graphite">
                      {{ auditLog.entityType }} #{{ auditLog.entityId }}
                    </td>
                    <td class="rounded-r-bank-small px-4 py-4 text-graphite">
                      {{ auditLog.details }}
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
                  (click)="loadAuditLogs(page()!.number - 1)"
                >
                  Previous
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-bank-button bg-snow px-4 py-2 text-sm font-normal text-ink transition-colors duration-200 hover:bg-bank-mist focus:outline-none focus:ring-2 focus:ring-ash/20 disabled:cursor-not-allowed disabled:text-graphite"
                  [disabled]="page()!.number + 1 >= page()!.totalPages || isLoading()"
                  (click)="loadAuditLogs(page()!.number + 1)"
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
export class AuditLogsPageComponent {
  private readonly adminMonitoringService = inject(AdminMonitoringService);

  protected readonly auditLogs = signal<AuditLog[]>([]);
  protected readonly page = signal<PageMetadata | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    this.loadAuditLogs();
  }

  protected loadAuditLogs(page = 0): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.adminMonitoringService.getAuditLogs(page).subscribe({
      next: (response) => {
        this.auditLogs.set(response.data);
        this.page.set(response.page);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load audit logs.'));
        this.auditLogs.set([]);
        this.page.set(null);
        this.isLoading.set(false);
      }
    });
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
