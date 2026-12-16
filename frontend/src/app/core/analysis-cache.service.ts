import { Injectable } from '@angular/core';

interface CacheEntry<T> {
  storedAt: number;
  value: T;
}

@Injectable({ providedIn: 'root' })
export class AnalysisCacheService {
  private readonly records = new Map<string, CacheEntry<unknown>>();
  private readonly maxAgeMs = 15 * 60 * 1000;

  get<T>(leadId: string): T | null {
    const record = this.records.get(leadId);
    if (!record) {
      return null;
    }
    if (Date.now() - record.storedAt > this.maxAgeMs) {
      this.records.delete(leadId);
      return null;
    }
    return record.value as T;
  }

  put<T>(leadId: string, value: T): void {
    this.records.set(leadId, { storedAt: Date.now(), value });
  }
}
