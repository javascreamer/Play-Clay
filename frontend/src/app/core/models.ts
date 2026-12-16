export interface Session {
  userId: string;
  orgId: string;
}

export interface LeadView {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  gender: string;
  status: string;
  source: string;
  owner: string;
  createdAt: string | null;
  raw: Record<string, unknown>;
}

export interface ActivityView {
  id: string;
  channel: ActivityChannel;
  title: string;
  detail: string;
  occurredAt: string | null;
}

export type ActivityChannel = 'email' | 'call' | 'meeting' | 'note' | 'other';

export interface FieldRow {
  label: string;
  value: string;
}

export interface SourceRef {
  fieldId: string;
  label: string;
  value: string;
}

export interface GroundedStatement {
  text: string;
  sources: SourceRef[];
}

export interface SnapshotResult {
  status: string;
  source: string;
  owner: string;
  leadAgeDays: number | null;
  completenessPercent: number;
  missingFields: string[];
}

export interface FitCriterion {
  id: string;
  label: string;
  result: 'Match' | 'Missing' | 'Does not match' | 'Not available';
  detail: string;
}

export interface FitResult {
  ruleVersion: string;
  criteria: FitCriterion[];
}

export interface ChannelTrend {
  channel: ActivityChannel;
  d30: number;
  d60: number;
  d90: number;
}

export interface ActivityTrend {
  d30: number;
  d60: number;
  d90: number;
  byChannel: ChannelTrend[];
}

export interface NextActionSuggestion {
  action: string;
  reason: string;
  sources: SourceRef[];
}

export interface AnalysisDecision {
  action: 'accept' | 'dismiss';
  decidedAt: string;
  decidedBy: string;
}

export interface NarrativeResult {
  summary: GroundedStatement[];
  summaryUnavailable: boolean;
  risks: GroundedStatement[];
  risksClear: boolean;
  activityNote: string | null;
  nextAction: NextActionSuggestion | null;
}

export const ICP_RULE_VERSION = 'icp-v1';
export const GROUNDED_MODEL_ID = 'grounded-rules';
export const GROUNDED_PROMPT_VERSION = 'local-grounded-v1';

export const NEXT_ACTION_LIST = [
  'Assign an owner',
  'Complete missing lead fields',
  'Review a possible duplicate',
  'Send a follow-up',
  'Place a first call',
  'Schedule a meeting',
] as const;
