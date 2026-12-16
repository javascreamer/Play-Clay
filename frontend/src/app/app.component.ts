import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
})
export class AppComponent {
  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/sign-in');
  }

  greeting(userId: string): string {
    const local = userId.split('@')[0] ?? userId;
    const first = local.split(/[.\s_-]/)[0] ?? local;
    if (!first) {
      return 'there';
    }
    return first.charAt(0).toUpperCase() + first.slice(1);
  }
}
