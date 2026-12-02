import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BRAND } from '../../core/config/branding.config';
import { homeFor } from '../../core/guards/auth.guards';
import { AuthService, type AuthUser } from '../../core/services/auth/auth.service';

/**
 * Acceso del superadmin con correo y contraseña (`/super-admin/acceso`, ADR-026).
 *
 * No tiene enlace desde el login público. Que la dirección no se vea no es lo
 * que protege el panel: lo protege el backend, que solo le da el permiso de
 * cambiar roles a la cuenta con el rol 4.
 *
 * La contraseña la valida Firebase; nunca pasa por el backend ni por la base de
 * datos. «¿Olvidaste tu contraseña?» pide a Firebase el enlace para crear una
 * nueva, que llega al correo de la cuenta.
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-superadmin-login',
  styleUrls: ['../login/login.css', './superadmin-login.css'],
  templateUrl: './superadmin-login.html',
})
export class SuperadminLogin {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly brand = BRAND;
  protected readonly loading = this.auth.loading;
  protected readonly error = this.auth.error;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  /** Aviso tras pedir el enlace de recuperación. */
  protected readonly notice = signal<string | null>(null);

  constructor() {
    this.auth.clearError();

    // Con la sesión abierta no tiene sentido pedir la contraseña otra vez.
    if (this.auth.user()) {
      void this.enter(this.auth.user());
    }
  }

  /** true si el campo debe mostrar su error: ya se tocó y no es válido. */
  protected showError(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  /** Inicia sesión y lleva al panel (o al inicio del rol que tenga esa cuenta). */
  protected async submit(): Promise<void> {
    this.notice.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.loading()) {
      return;
    }

    const { email, password } = this.form.getRawValue();
    await this.enter(await this.auth.loginWithEmail(email.trim(), password));
  }

  /** Pide el enlace de recuperación al correo escrito; exige un correo válido. */
  protected async forgotPassword(): Promise<void> {
    this.notice.set(null);
    const email = this.form.controls.email;

    if (email.invalid) {
      email.markAsTouched();
      return;
    }

    if (await this.auth.sendPasswordReset(email.value)) {
      this.notice.set(
        'Si el correo está registrado, te llegará un enlace para crear una contraseña nueva. Revisa también el correo no deseado.',
      );
    }
  }

  protected dismissError(): void {
    this.auth.clearError();
  }

  private async enter(user: AuthUser | null): Promise<void> {
    if (user) {
      await this.router.navigateByUrl(homeFor(user));
    }
  }
}
