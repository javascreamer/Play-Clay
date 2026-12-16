import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Session } from './models';
import { findValue } from './normalize';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private token: string | null = null;
  private readonly sessionSubject = new BehaviorSubject<Session | null>(null);
  readonly session$ = this.sessionSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  signIn(userName: string, password: string): Observable<void> {
    const body = {
      userName,
      password,
      isEncrypted: false,
      appName: 'PlayClay',
      channel: 'Web',
    };
    return this.http.post<unknown>(environment.authUrl, body).pipe(
      map((response) => {
        const token = findValue(response, ['cognitoToken', 'accessToken', 'access_token', 'token', 'idToken', 'jwtToken', 'authToken']);
        if (typeof token !== 'string') {
          throw new Error('Sign-in failed');
        }
        const orgId = findValue(response, ['orgId', 'org_id', 'organizationId', 'organisationId']);
        this.token = token;
        this.sessionSubject.next({
          userId: userName,
          orgId: typeof orgId === 'string' ? orgId : environment.orgId,
        });
      }),
    );
  }

  signOut(): void {
    this.token = null;
    this.sessionSubject.next(null);
  }

  getToken(): string | null {
    return this.token;
  }

  isAuthenticated(): boolean {
    return this.token != null;
  }

  currentUserId(): string {
    return this.sessionSubject.value?.userId ?? '';
  }

  currentOrgId(): string {
    return this.sessionSubject.value?.orgId ?? environment.orgId;
  }
}
