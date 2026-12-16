import { Injectable } from '@angular/core';
import { AnalysisDecision } from './models';

@Injectable({ providedIn: 'root' })
export class DecisionLogService {
  private readonly entries: { leadId: string; suggestion: string; decision: AnalysisDecision }[] = [];

  record(leadId: string, suggestion: string, action: 'accept' | 'dismiss', decidedBy: string): AnalysisDecision {
    const decision: AnalysisDecision = {
      action,
      decidedAt: new Date().toISOString(),
      decidedBy,
    };
    this.entries.push({ leadId, suggestion, decision });
    return decision;
  }

  latest(leadId: string, suggestion: string): AnalysisDecision | null {
    for (let index = this.entries.length - 1; index >= 0; index -= 1) {
      const entry = this.entries[index];
      if (entry.leadId === leadId && entry.suggestion === suggestion) {
        return entry.decision;
      }
    }
    return null;
  }
}
