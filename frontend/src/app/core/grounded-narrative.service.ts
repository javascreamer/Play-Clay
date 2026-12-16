import { Injectable } from '@angular/core';
import {
  ActivityView,
  GroundedStatement,
  LeadView,
  NarrativeResult,
  NextActionSuggestion,
  SourceRef,
} from './models';
import { formatWhen } from './normalize';
import { RuleEngineService } from './rule-engine.service';

const WORD_CAP = 120;

@Injectable({ providedIn: 'root' })
export class GroundedNarrativeService {
  constructor(private readonly rules: RuleEngineService) {}

  build(lead: LeadView, activities: ActivityView[] | null, activityFailed: boolean, knownLeads: LeadView[], now = new Date()): NarrativeResult {
    const snapshot = this.rules.snapshot(lead, now);
    const hasProfile = !!(lead.name || lead.company || lead.status || lead.source || lead.owner || lead.createdAt);
    const summary = hasProfile || (activities?.length ?? 0) > 0
      ? this.summary(lead, snapshot, activities, activityFailed, now)
      : [];

    const risks = this.risks(lead, snapshot.missingFields, activities, activityFailed, knownLeads, now);
    const nextAction = summary.length === 0 && risks.length === 0
      ? null
      : this.nextAction(lead, snapshot.missingFields, activities, activityFailed, knownLeads, now);

    return {
      summary: capWords(summary, WORD_CAP),
      summaryUnavailable: summary.length === 0,
      risks,
      risksClear: !activityFailed && risks.length === 0 && activities != null,
      activityNote: activityFailed ? 'Activity data could not be loaded, so engagement risks were not assessed.' : null,
      nextAction,
    };
  }

  private summary(
    lead: LeadView,
    snapshot: { completenessPercent: number; missingFields: string[]; leadAgeDays: number | null },
    activities: ActivityView[] | null,
    activityFailed: boolean,
    now: Date,
  ): GroundedStatement[] {
    const statements: GroundedStatement[] = [];
    const identity = identitySentence(lead);
    if (identity) {
      statements.push(identity);
    }
    if (snapshot.leadAgeDays != null) {
      statements.push({
        text: `The lead is ${snapshot.leadAgeDays} days old.`,
        sources: [source('createdDate', 'Created date', formatWhen(lead.createdAt))],
      });
    }
    if (lead.owner) {
      statements.push({
        text: `${lead.owner} owns this lead.`,
        sources: [source('owner', 'Owner', lead.owner)],
      });
    }
    statements.push({
      text: snapshot.missingFields.length
        ? `Data completeness is ${snapshot.completenessPercent}%. Missing: ${snapshot.missingFields.join(', ')}.`
        : 'Data completeness is 100%.',
      sources: [source('completeness', 'Data completeness', `${snapshot.completenessPercent}%`)],
    });
    if (activityFailed) {
      statements.push({
        text: 'Activity data could not be loaded.',
        sources: [source('activity', 'Activities', 'Unavailable')],
      });
    } else if (activities) {
      const trend = this.rules.trend(activities, now);
      statements.push(activities.length
        ? {
            text: `${activities.length} activities are recorded, with ${trend.d30} in the last 30 days.`,
            sources: [source('activity', 'Activities', String(activities.length))],
          }
        : {
            text: 'No activity has been recorded.',
            sources: [source('activity', 'Activities', '0')],
          });
    }
    return statements;
  }

  private risks(
    lead: LeadView,
    missingFields: string[],
    activities: ActivityView[] | null,
    activityFailed: boolean,
    knownLeads: LeadView[],
    now: Date,
  ): GroundedStatement[] {
    const risks: GroundedStatement[] = [];
    if (missingFields.length) {
      risks.push({
        text: `Missing data: ${missingFields.join(', ')}.`,
        sources: missingFields.map((label) => source(`missing-${label}`, label, 'Empty')),
      });
    }
    if (!lead.owner) {
      risks.push({
        text: 'No owner is assigned.',
        sources: [source('owner', 'Owner', 'Empty')],
      });
    }
    if (!activityFailed && activities) {
      const latest = this.rules.latestActivity(activities);
      if (activities.length === 0) {
        risks.push({
          text: 'No activity has been recorded.',
          sources: [source('activity', 'Activities', '0')],
        });
      } else if (latest && this.rules.isStalled(activities, now)) {
        risks.push({
          text: `Stalled engagement. The last activity was on ${formatWhen(latest.occurredAt)}.`,
          sources: [source(`activity-${latest.id}`, 'Last activity', formatWhen(latest.occurredAt))],
        });
      }
      const duplicates = this.rules.duplicates(lead, knownLeads);
      for (const duplicate of duplicates) {
        risks.push({
          text: `Possible duplicate: ${duplicate.name} at ${duplicate.company}.`,
          sources: [
            source('name', 'Name', lead.name),
            source('company', 'Company', lead.company),
          ],
        });
      }
    }
    return risks;
  }

  private nextAction(
    lead: LeadView,
    missingFields: string[],
    activities: ActivityView[] | null,
    activityFailed: boolean,
    knownLeads: LeadView[],
    now: Date,
  ): NextActionSuggestion | null {
    if (!lead.owner) {
      return action('Assign an owner', 'The owner field is empty.', [source('owner', 'Owner', 'Empty')]);
    }
    if (missingFields.length) {
      return action(
        'Complete missing lead fields',
        `These fields are empty: ${missingFields.join(', ')}.`,
        missingFields.map((label) => source(`missing-${label}`, label, 'Empty')),
      );
    }
    const duplicate = this.rules.duplicates(lead, knownLeads)[0];
    if (duplicate) {
      return action(
        'Review a possible duplicate',
        `Another loaded lead has the same name and company: ${duplicate.name} at ${duplicate.company}.`,
        [source('name', 'Name', lead.name), source('company', 'Company', lead.company)],
      );
    }
    if (activityFailed || activities == null) {
      return null;
    }
    const latest = this.rules.latestActivity(activities);
    if (latest && this.rules.isStalled(activities, now)) {
      return action(
        'Send a follow-up',
        `The last activity was on ${formatWhen(latest.occurredAt)}, more than 14 days ago.`,
        [source(`activity-${latest.id}`, 'Last activity', formatWhen(latest.occurredAt))],
      );
    }
    if (activities.length === 0) {
      return action('Place a first call', 'The lead has no recorded activity.', [source('activity', 'Activities', '0')]);
    }
    return action(
      'Schedule a meeting',
      `The lead has an owner and ${activities.length} recorded activities.`,
      [source('owner', 'Owner', lead.owner), source('activity', 'Activities', String(activities.length))],
    );
  }
}

function identitySentence(lead: LeadView): GroundedStatement | null {
  const sources: SourceRef[] = [];
  const parts: string[] = [];
  if (lead.name) {
    parts.push(lead.name);
    sources.push(source('name', 'Name', lead.name));
  }
  if (lead.company) {
    parts.push(parts.length ? `at ${lead.company}` : lead.company);
    sources.push(source('company', 'Company', lead.company));
  }
  let text = parts.join(' ');
  if (lead.status) {
    text = text ? `${text} is in status ${lead.status}` : `Status is ${lead.status}`;
    sources.push(source('status', 'Status', lead.status));
  }
  if (lead.source) {
    text = text ? `${text}, from ${lead.source}` : `Source is ${lead.source}`;
    sources.push(source('source', 'Source', lead.source));
  }
  if (!text) {
    return null;
  }
  return { text: `${text}.`, sources };
}

function action(name: string, reason: string, sources: SourceRef[]): NextActionSuggestion {
  return { action: name, reason, sources };
}

function source(fieldId: string, label: string, value: string): SourceRef {
  return { fieldId, label, value };
}

function capWords(statements: GroundedStatement[], limit: number): GroundedStatement[] {
  const kept: GroundedStatement[] = [];
  let used = 0;
  for (const statement of statements) {
    const words = statement.text.trim().split(/\s+/).filter(Boolean);
    if (used + words.length > limit) {
      break;
    }
    kept.push(statement);
    used += words.length;
  }
  return kept;
}
