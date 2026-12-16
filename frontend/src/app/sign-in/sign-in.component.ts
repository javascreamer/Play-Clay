import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  standalone: false,
})
export class SignInComponent {
  private readonly destroyRef = inject(DestroyRef);
  submitted = false;
  pending = false;
  expired = false;
  errorMessage = '';

  readonly form = inject(FormBuilder).group({
    userName: ['', Validators.required],
    password: ['', Validators.required],
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    route: ActivatedRoute,
  ) {
    route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.expired = params.get('reason') === 'expired';
    });
  }

  submit(): void {
    this.submitted = true;
    this.errorMessage = '';
    const userName = this.form.controls.userName.value?.trim() ?? '';
    const password = this.form.controls.password.value ?? '';
    if (!userName || !password) {
      return;
    }
    this.pending = true;
    this.auth.signIn(userName, password).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        void this.router.navigateByUrl('/leads');
      },
      error: () => {
        this.pending = false;
        this.errorMessage = 'Sign-in failed. Check your user name and password and try again.';
      },
    });
  }
}
