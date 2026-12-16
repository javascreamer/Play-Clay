import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ActivityView, LeadView } from './models';
import { findRecordArray, findTotal, normalizeActivity, normalizeLead } from './normalize';

export interface LeadPage {
  leads: LeadView[];
  total: number | null;
}

@Injectable({ providedIn: 'root' })
export class PlayclayApiService {
  private readonly leadsById = new Map<string, LeadView>();

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService,
  ) {}

  getLeads(offset: number): Observable<LeadPage> {
    const params = new HttpParams()
      .set('orgId', this.auth.currentOrgId())
      .set('offset', String(offset))
      .set('limit', String(environment.pageSize))
      .set('includeTotal', 'true')
      .set('leadStage', '')
      .set('enquiryCategory', '')
      .set('enquirySource', '')
      .set('leadStatus', '')
      .set('startDate', '')
      .set('endDate', '');
    return this.http.get<unknown>(environment.leadsUrl, { params, headers: this.authHeaders() }).pipe(
      map((body) => {
        const leads = findRecordArray(body)
          .map(normalizeLead)
          .filter((lead): lead is LeadView => !!lead);
        leads.forEach((lead) => this.leadsById.set(lead.id, lead));
        return { leads, total: findTotal(body) };
      }),
    );
  }

  getLead(id: string): Observable<LeadView> {
    const params = new HttpParams()
      .set('orgId', this.auth.currentOrgId())
      .set('offset', '0')
      .set('limit', '1')
      .set('leadId', id);
    return this.http.get<unknown>(environment.leadsUrl, { params, headers: this.authHeaders() }).pipe(
      map((body) => {
        const lead = findRecordArray(body)
          .map(normalizeLead)
          .find((item): item is LeadView => !!item);
        if (!lead) {
          throw new Error('Lead was not found.');
        }
        this.leadsById.set(lead.id || id, lead);
        return lead;
      }),
    );
  }

  getActivities(leadId: string): Observable<ActivityView[]> {
    const params = new HttpParams()
      .set('orgId', this.auth.currentOrgId())
      .set('offset', '0')
      .set('limit', '100')
      .set('includeTotal', 'true')
      .set('leadId', leadId);
    return this.http.get<unknown>(environment.activitiesUrl, { params, headers: this.authHeaders() }).pipe(
      map((body) => findRecordArray(body)
        .map(normalizeActivity)
        .filter((activity): activity is ActivityView => !!activity)),
    );
  }

  knownLeads(): LeadView[] {
    return [...this.leadsById.values()];
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.getToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
