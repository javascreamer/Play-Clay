import { ActivityChannel, ActivityView, FieldRow, LeadView } from './models';

const LEAD_ARRAY_KEYS = ['leads', 'activities', 'data', 'items', 'results', 'records', 'content', 'list', 'rows'];
const HIDDEN_FIELDS = new Set(['password', 'token', 'accesstoken', 'refreshtoken', 'authorization', 'jwt']);

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

export function tryParse(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function coerceRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'string') {
    return asRecord(tryParse(value));
  }
  return asRecord(value);
}

export function findValue(source: unknown, keys: string[], depth = 0): unknown {
  const record = coerceRecord(source);
  if (!record || depth > 5) {
    return undefined;
  }
  const byLower = new Map<string, unknown>();
  for (const [key, value] of Object.entries(record)) {
    byLower.set(key.toLowerCase(), value);
  }
  for (const key of keys) {
    const value = byLower.get(key.toLowerCase());
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  for (const value of Object.values(record)) {
    if (typeof value === 'string' && value.trim().startsWith('{')) {
      const found = findValue(tryParse(value), keys, depth + 1);
      if (found !== undefined && found !== '') {
        return found;
      }
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const found = findValue(value, keys, depth + 1);
      if (found !== undefined && found !== '') {
        return found;
      }
    }
  }
  return undefined;
}

export function findRecordArray(body: unknown, depth = 0): Record<string, unknown>[] {
  if (depth > 5) {
    return [];
  }
  if (Array.isArray(body)) {
    return body.map(asRecord).filter((row): row is Record<string, unknown> => !!row);
  }
  const record = coerceRecord(body);
  if (!record) {
    return [];
  }
  for (const key of LEAD_ARRAY_KEYS) {
    const value = read(record, key);
    if (Array.isArray(value)) {
      return value.map(asRecord).filter((row): row is Record<string, unknown> => !!row);
    }
  }
  for (const key of LEAD_ARRAY_KEYS) {
    const value = read(record, key);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = findRecordArray(value, depth + 1);
      if (nested.length > 0) {
        return nested;
      }
    }
  }
  for (const value of Object.values(record)) {
    if (Array.isArray(value) && value.some((item) => !!asRecord(item))) {
      return value.map(asRecord).filter((row): row is Record<string, unknown> => !!row);
    }
    if (typeof value === 'string' && value.trim().startsWith('{')) {
      const nested = findRecordArray(tryParse(value), depth + 1);
      if (nested.length > 0) {
        return nested;
      }
    }
  }
  return [];
}

export function findTotal(body: unknown, depth = 0): number | null {
  const record = coerceRecord(body);
  if (!record || depth > 4) {
    return null;
  }
  for (const [key, value] of Object.entries(record)) {
    if (['total', 'totalcount', 'totalrecords'].includes(key.toLowerCase())) {
      const total = Number(value);
      if (Number.isFinite(total)) {
        return total;
      }
    }
  }
  for (const key of ['data', 'result', 'body']) {
    const value = read(record, key);
    if (value && typeof value === 'object') {
      const nested = findTotal(value, depth + 1);
      if (nested != null) {
        return nested;
      }
    }
  }
  return null;
}

export function normalizeLead(raw: unknown): LeadView | null {
  const record = asRecord(raw);
  if (!record) {
    return null;
  }
  const idValue = findValue(record, ['leadId', 'id', '_id', 'lead_id']);
  if (idValue == null) {
    return null;
  }
  const first = text(findValue(record, ['firstName', 'first_name']));
  const last = text(findValue(record, ['lastName', 'last_name']));
  const combined = [first, last].filter(Boolean).join(' ').trim();
  const name = text(findValue(record, ['leadName', 'name', 'fullName', 'contactName', 'enquiryName'])) || combined;
  return {
    id: String(idValue),
    name,
    company: text(findValue(record, ['company', 'companyName', 'accountName', 'organisation', 'organization', 'orgName'])),
    email: text(findValue(record, ['email', 'emailId', 'emailAddress', 'mail'])),
    phone: text(findValue(record, ['phone', 'phoneNumber', 'mobile', 'mobileNumber', 'contactNumber'])),
    gender: text(findValue(record, ['gender', 'sex'])),
    status: text(findValue(record, ['leadStatus', 'status', 'stage', 'leadStage'])),
    source: text(findValue(record, ['enquirySource', 'leadSource', 'source', 'sourceName'])),
    owner: text(findValue(record, ['ownerName', 'owner', 'leadOwner', 'assignedTo', 'assigneeName'])),
    createdAt: text(findValue(record, ['createdDate', 'createdAt', 'createdOn', 'created_at', 'enquiryDate', 'leadDate'])) || null,
    raw: record,
  };
}

export function normalizeActivity(raw: unknown): ActivityView | null {
  const record = asRecord(raw);
  if (!record) {
    return null;
  }
  const typeText = text(findValue(record, ['activityType', 'type', 'channel', 'activityName', 'subType', 'category']));
  const title = text(findValue(record, ['subject', 'title', 'name', 'summary'])) || typeText || 'Activity';
  const occurredAt = text(findValue(record, ['activityDate', 'createdDate', 'createdAt', 'date', 'startTime', 'occurredAt', 'updatedAt'])) || null;
  const idValue = findValue(record, ['activityId', 'id', '_id']);
  return {
    id: idValue == null ? `${title}-${occurredAt ?? 'undated'}` : String(idValue),
    channel: channelFrom(typeText || title),
    title,
    detail: text(findValue(record, ['description', 'notes', 'note', 'body', 'comment', 'remarks'])),
    occurredAt,
  };
}

export function displayFields(raw: Record<string, unknown>): FieldRow[] {
  const rows: FieldRow[] = [];
  for (const [key, value] of Object.entries(raw)) {
    if (HIDDEN_FIELDS.has(key.toLowerCase())) {
      continue;
    }
    appendField(rows, labelize(key), value, 0);
  }
  return rows;
}

export function parseDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatWhen(value: string | null): string {
  const date = parseDate(value);
  if (!date) {
    return value?.trim() ? value : 'Not available';
  }
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function appendField(rows: FieldRow[], label: string, value: unknown, depth: number): void {
  if (value == null || value === '') {
    return;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    rows.push({ label, value: String(value) });
    return;
  }
  if (depth >= 1) {
    return;
  }
  const record = asRecord(value);
  if (!record) {
    return;
  }
  for (const [key, nested] of Object.entries(record)) {
    if (!HIDDEN_FIELDS.has(key.toLowerCase())) {
      appendField(rows, `${label} / ${labelize(key)}`, nested, depth + 1);
    }
  }
}

function channelFrom(value: string): ActivityChannel {
  const textValue = value.toLowerCase();
  if (textValue.includes('mail')) {
    return 'email';
  }
  if (textValue.includes('call') || textValue.includes('phone')) {
    return 'call';
  }
  if (textValue.includes('meet')) {
    return 'meeting';
  }
  if (textValue.includes('note')) {
    return 'note';
  }
  return 'other';
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}

function labelize(key: string): string {
  const spaced = key
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function read(record: Record<string, unknown>, key: string): unknown {
  const match = Object.keys(record).find((candidate) => candidate.toLowerCase() === key.toLowerCase());
  return match ? record[match] : undefined;
}
