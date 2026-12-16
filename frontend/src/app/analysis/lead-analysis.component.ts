import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AnalysisCacheService } from '../core/analysis-cache.service';
import { AuthService } from '../core/auth.service';
import { DecisionLogService } from '../core/decision-log.service';
import { GroundedNarrativeService } from '../core/grounded-narrative.service';
import {
  ActivityTrend,
  ActivityView,
  AnalysisDecision,
  FitResult,
  GROUNDED_MODEL_ID,
  GROUNDED_PROMPT_VERSION,
  ICP_RULE_VERSION,
  LeadView,
  NarrativeResult,
  SnapshotResult,
} from '../core/models';
import { formatWhen } from '../core/normalize';
import { PlayclayApiService } from '../core/playclay-api.service';
import { RuleEngineService } from '../core/rule-engine.service';

interface StoredAnalysis {
  generatedAt: string;
  lead: LeadView;
  snapshot: SnapshotResult;
  fit: FitResult;
  activities: ActivityView[];
  activityFailed: boolean;
  trend: ActivityTrend | null;
  narrative: NarrativeResult;
}

@Component({
  selector: 'app-lead-analysis',
  templateUrl: './lead-analysis.component.html',
  standalone: false,
})
export class LeadAnalysisComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly ruleVersion = ICP_RULE_VERSION;
  readonly modelId = GROUNDED_MODEL_ID;
  readonly promptVersion = GROUNDED_PROMPT_VERSION;
  readonly formatWhen = formatWhen;

  leadId = '';
  private requestId = 0;
  generatedAt = '';
  leadState: 'loading' | 'ready' | 'error' = 'loading';
  activityState: 'loading' | 'ready' | 'error' = 'loading';
  lead: LeadView | null = null;
  snapshot: SnapshotResult | null = null;
  fit: FitResult | null = null;
  activities: ActivityView[] = [];
  trend: ActivityTrend | null = null;
  narrative: NarrativeResult | null = null;
  decision: AnalysisDecision | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: PlayclayApiService,
    private readonly rules: RuleEngineService,
    private readonly narrativeService: GroundedNarrativeService,
    private readonly cache: AnalysisCacheService,
    private readonly decisions: DecisionLogService,
    private readonly auth: AuthService,
  ) {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      if (!id) {
        return;
      }
      this.leadId = id;
      const requestId = ++this.requestId;
      const cached = this.cache.get<StoredAnalysis>(id);
      if (cached) {
        this.applyStored(cached);
        return;
      }
      this.leadState = 'loading';
      this.activityState = 'loading';
      this.generatedAt = '';
      this.lead = null;
      this.snapshot = null;
      this.fit = null;
      this.activities = [];
      this.trend = null;
      this.narrative = null;
      this.decision = null;
      this.loadLead(id, requestId);
      this.loadActivities(id, requestId);
    });
  }

  get groups(): { channel: string; items: ActivityView[] }[] {
    const grouped = new Map<string, ActivityView[]>();
    for (const activity of this.activities) {
      const items = grouped.get(activity.channel) ?? [];
      items.push(activity);
      grouped.set(activity.channel, items);
    }
    return [...grouped.entries()].map(([channel, items]) => ({ channel, items }));
  }

  decide(action: 'accept' | 'dismiss'): void {
    const suggestion = this.narrative?.nextAction;
    if (!suggestion || this.decision) {
      return;
    }
    this.decision = this.decisions.record(this.leadId, suggestion.action, action, this.auth.currentUserId());
  }

  stamp(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  private loadLead(id: string, requestId: number): void {
    this.api.getLead(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (lead) => {
        if (requestId !== this.requestId) {
          return;
        }
        this.lead = lead;
        this.snapshot = this.rules.snapshot(lead);
        this.fit = this.rules.fit(lead);
        this.leadState = 'ready';
        if (!this.generatedAt) {
          this.generatedAt = new Date().toISOString();
        }
        this.compose();
      },
      error: () => {
        if (requestId !== this.requestId) {
          return;
        }
        this.leadState = 'error';
        this.compose();
      },
    });
  }

  private loadActivities(id: string, requestId: number): void {
    this.api.getActivities(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (activities) => {
        if (requestId !== this.requestId) {
          return;
        }
        this.activities = activities;
        this.trend = this.rules.trend(activities);
        this.activityState = 'ready';
        this.compose();
      },
      error: () => {
        if (requestId !== this.requestId) {
          return;
        }
        this.activityState = 'error';
        this.compose();
      },
    });
  }

  private compose(): void {
    if (!this.lead || this.leadState !== 'ready') {
      return;
    }
    const activities = this.activityState === 'loading' ? null : this.activities;
    this.narrative = this.narrativeService.build(
      this.lead,
      activities,
      this.activityState === 'error',
      this.api.knownLeads(),
    );
    this.decision = this.narrative.nextAction
      ? this.decisions.latest(this.leadId, this.narrative.nextAction.action)
      : null;
    if (this.activityState !== 'loading') {
      this.cache.put<StoredAnalysis>(this.leadId, {
        generatedAt: this.generatedAt,
        lead: this.lead,
        snapshot: this.snapshot!,
        fit: this.fit!,
        activities: this.activities,
        activityFailed: this.activityState === 'error',
        trend: this.trend,
        narrative: this.narrative,
      });
    }
  }

  private applyStored(stored: StoredAnalysis): void {
    this.generatedAt = stored.generatedAt;
    this.lead = stored.lead;
    this.snapshot = stored.snapshot;
    this.fit = stored.fit;
    this.activities = stored.activities;
    this.trend = stored.trend;
    this.narrative = stored.narrative;
    this.leadState = 'ready';
    this.activityState = stored.activityFailed ? 'error' : 'ready';
    this.decision = stored.narrative.nextAction
      ? this.decisions.latest(this.leadId, stored.narrative.nextAction.action)
      : null;
  }
}
