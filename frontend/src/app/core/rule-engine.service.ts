import { Injectable } from '@angular/core';
import {
  ActivityChannel,
  ActivityTrend,
  ActivityView,
  FitResult,
  ICP_RULE_VERSION,
  LeadView,
  SnapshotResult,
} from './models';
import { parseDate } from './normalize';

const COMPLETENESS_FIELDS: { id: string; label: string; present: (lead: LeadView) => boolean }[] = [
  { id: 'name', label: 'Name', present: (lead) => !!lead.name },
  { id: 'company', label: 'Company', present: (lead) => !!lead.company },
  { id: 'email', label: 'Email', present: (lead) => !!lead.email },
  { id: 'phone', label: 'Phone', present: (lead) => !!lead.phone },
  { id: 'status', label: 'Status', present: (lead) => !!lead.status },
  { id: 'source', label: 'Source', present: (lead) => !!lead.source },
  { id: 'owner', label: 'Owner', present: (lead) => !!lead.owner },
  { id: 'createdDate', label: 'Created date', present: (lead) => !!lead.createdAt },
];

const NON_MATCH_STATUSES = new Set(['unqualified', 'disqualified', 'junk', 'lost', 'closed lost']);
const CHANNELS: ActivityChannel[] = ['email', 'call', 'meeting', 'note', 'other'];
const STALLED_DAYS = 14;

@Injectable({ providedIn: 'root' })
export class RuleEngineService {
  readonly ruleVersion = ICP_RULE_VERSION;

  snapshot(lead: LeadView, now = new Date()): SnapshotResult {
    const missingFields = COMPLETENESS_FIELDS.filter((field) => !field.present(lead)).map((field) => field.label);
    const filled = COMPLETENESS_FIELDS.length - missingFields.length;
    return {
      status: lead.status || 'Not available',
      source: lead.source || 'Not available',
      owner: lead.owner || 'Not available',
      leadAgeDays: this.leadAgeDays(lead.createdAt, now),
      completenessPercent: Math.round((filled / COMPLETENESS_FIELDS.length) * 100),
      missingFields,
    };
  }

  fit(lead: LeadView): FitResult {
    const status = lead.status.trim().toLowerCase();
    return {
      ruleVersion: this.ruleVersion,
      criteria: [
        this.presence('company', 'Company', lead.company),
        this.presence('source', 'Source', lead.source),
        {
          id: 'status',
          label: 'Status',
          result: !lead.status ? 'Missing' : NON_MATCH_STATUSES.has(status) ? 'Does not match' : 'Match',
          detail: !lead.status
            ? 'Status is empty, so it is not scored as a non-match.'
            : NON_MATCH_STATUSES.has(status)
              ? `Status “${lead.status}” is outside the ICP.`
              : `Status “${lead.status}” matches the ICP.`,
        },
        this.presence('owner', 'Owner', lead.owner),
        {
          id: 'companySize',
          label: 'Company size',
          result: 'Not available',
          detail: 'Company size is not returned by the Lead Information API.',
        },
        {
          id: 'country',
          label: 'Country',
          result: 'Not available',
          detail: 'Country is not returned by the Lead Information API.',
        },
      ],
    };
  }

  trend(activities: ActivityView[], now = new Date()): ActivityTrend {
    return {
      d30: this.countWithin(activities, 30, now),
      d60: this.countWithin(activities, 60, now),
      d90: this.countWithin(activities, 90, now),
      byChannel: CHANNELS.map((channel) => ({
        channel,
        d30: this.countWithin(activities, 30, now, channel),
        d60: this.countWithin(activities, 60, now, channel),
        d90: this.countWithin(activities, 90, now, channel),
      })),
    };
  }

  latestActivity(activities: ActivityView[]): ActivityView | null {
    const dated = activities
      .map((activity) => ({ activity, time: parseDate(activity.occurredAt)?.getTime() ?? null }))
      .filter((item): item is { activity: ActivityView; time: number } => item.time != null)
      .sort((a, b) => b.time - a.time);
    return dated[0]?.activity ?? null;
  }

  isStalled(activities: ActivityView[], now = new Date()): boolean {
    const latest = this.latestActivity(activities);
    const occurred = parseDate(latest?.occurredAt ?? null);
    if (!occurred) {
      return false;
    }
    return now.getTime() - occurred.getTime() > STALLED_DAYS * 24 * 60 * 60 * 1000;
  }

  duplicates(lead: LeadView, all: LeadView[]): LeadView[] {
    const name = normalize(lead.name);
    const company = normalize(lead.company);
    if (!name || !company) {
      return [];
    }
    return all.filter((other) => other.id !== lead.id && normalize(other.name) === name && normalize(other.company) === company);
  }

  leadAgeDays(createdAt: string | null, now = new Date()): number | null {
    const created = parseDate(createdAt);
    if (!created) {
      return null;
    }
    const elapsed = now.getTime() - created.getTime();
    return Math.max(0, Math.floor(elapsed / (24 * 60 * 60 * 1000)));
  }

  private presence(id: string, label: string, value: string): FitResult['criteria'][number] {
    if (!value) {
      return {
        id,
        label,
        result: 'Missing',
        detail: `${label} is empty, so it is flagged as missing rather than a non-match.`,
      };
    }
    return {
      id,
      label,
      result: 'Match',
      detail: `${label} is present.`,
    };
  }

  private countWithin(activities: ActivityView[], days: number, now: Date, channel?: ActivityChannel): number {
    const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
    return activities.filter((activity) => {
      const time = parseDate(activity.occurredAt)?.getTime();
      if (time == null || time < cutoff || time > now.getTime()) {
        return false;
      }
      return channel ? activity.channel === channel : true;
    }).length;
  }
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}
