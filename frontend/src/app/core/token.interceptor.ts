import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class TokenInterceptor implements HttpInterceptor {
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const auth = this.injector.get(AuthService);
    const token = auth.getToken();
    const isLogin = request.url.includes('/auth/playclay/login');
    const outgoing = token && !isLogin
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

    return next.handle(outgoing).pipe(
      catchError((error: unknown) => {
        if (
          error instanceof HttpErrorResponse
          && (error.status === 401 || error.status === 403)
          && auth.isAuthenticated()
          && !isLogin
        ) {
          auth.signOut();
          void this.router.navigate(['/sign-in'], { queryParams: { reason: 'expired' } });
        }
        return throwError(() => error);
      }),
    );
  }
}
