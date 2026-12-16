import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ActivityView, FieldRow, LeadView } from '../core/models';
import { displayFields, formatWhen } from '../core/normalize';
import { PlayclayApiService } from '../core/playclay-api.service';

@Component({
  selector: 'app-lead-detail',
  templateUrl: './lead-detail.component.html',
  standalone: false,
})
export class LeadDetailComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly stages = ['New', 'Open', 'Working', 'Converted', 'Not Converted'];
  readonly formatWhen = formatWhen;

  leadId = '';
  lead: LeadView | null = null;
  fields: FieldRow[] = [];
  activities: ActivityView[] = [];
  leadLoading = true;
  activityLoading = true;
  leadError = '';
  activityError = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: PlayclayApiService,
  ) {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      if (!id) {
        return;
      }
      this.leadId = id;
      this.loadLead(id);
      this.loadActivities(id);
    });
  }

  analyse(): void {
    void this.router.navigate(['/leads', this.leadId, 'analysis']);
  }

  currentStage(stage: string): boolean {
    return (this.lead?.status ?? '').trim().toLowerCase() === stage.toLowerCase();
  }

  matchesKnownStage(status: string): boolean {
    return this.stages.some((stage) => stage.toLowerCase() === status.trim().toLowerCase());
  }

  initials(value: string): string {
    const parts = value.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return '•';
    }
    return `${parts[0].charAt(0)}${parts[1]?.charAt(0) ?? ''}`.toUpperCase();
  }

  daysAsLead(createdAt: string | null): number | null {
    if (!createdAt) {
      return null;
    }
    const created = new Date(createdAt);
    if (Number.isNaN(created.getTime())) {
      return null;
    }
    return Math.max(0, Math.floor((Date.now() - created.getTime()) / 86400000));
  }

  statusTone(status: string): string {
    const value = status.trim().toLowerCase();
    if (value.includes('work')) {
      return 'working';
    }
    if (value.includes('not')) {
      return 'muted';
    }
    if (value.includes('convert')) {
      return 'converted';
    }
    if (value.includes('open')) {
      return 'open';
    }
    return 'new';
  }

  activityWhen(value: string | null): string {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) {
      return 'Not available';
    }
    const today = new Date();
    const sameDay = date.getFullYear() === today.getFullYear()
      && date.getMonth() === today.getMonth()
      && date.getDate() === today.getDate();
    return sameDay ? 'Today' : formatWhen(value);
  }

  private loadLead(id: string): void {
    this.leadLoading = true;
    this.leadError = '';
    this.lead = null;
    this.api.getLead(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (lead) => {
        this.lead = lead;
        this.fields = displayFields(lead.raw);
        this.leadLoading = false;
      },
      error: () => {
        this.leadLoading = false;
        this.leadError = 'This lead could not be loaded.';
      },
    });
  }

  private loadActivities(id: string): void {
    this.activityLoading = true;
    this.activityError = '';
    this.activities = [];
    this.api.getActivities(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (activities) => {
        this.activities = [...activities].sort((a, b) => dateValue(b.occurredAt) - dateValue(a.occurredAt));
        this.activityLoading = false;
      },
      error: () => {
        this.activityLoading = false;
        this.activityError = 'Activities could not be loaded.';
      },
    });
  }
}

function dateValue(value: string | null): number {
  const time = value ? new Date(value).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}
