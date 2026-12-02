import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BRAND } from '../../core/config/branding.config';
import { homeFor } from '../../core/guards/auth.guards';
import { AuthService } from '../../core/services/auth/auth.service';

/**
 * Aviso para la cuenta en revisión (`/en-revision`, ADR-026).
 *
 * Quien inicia sesión por primera vez queda con el rol «pendiente» y solo puede
 * ver esta pantalla hasta que el superadmin le asigne un rol. El rol nuevo no
 * llega solo al token que ya tiene, así que «Comprobar de nuevo» lo renueva y,
 * si ya tiene rol, la lleva a su inicio.
 *
 * Reutiliza los estilos del login para verse como parte del mismo acceso.
 */
@Component({
  selector: 'app-pending-review',
  styleUrls: ['../login/login.css', './pending-review.css'],
  templateUrl: './pending-review.html',
})
export class PendingReview {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly brand = BRAND;
  protected readonly user = this.auth.user;
  protected readonly loading = this.auth.loading;
  protected readonly error = this.auth.error;

  /** Resultado de la última comprobación, para el lector de pantalla y la vista. */
  protected readonly notice = signal<string | null>(null);

  /** Renueva el token: si ya tiene rol, entra; si no, avisa que sigue en revisión. */
  protected async checkAgain(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.notice.set(null);
    const user = await this.auth.refreshSession();

    if (!user) {
      // Sin sesión (p. ej. la cerró en otra pestaña) vuelve al acceso; con error, se queda a mostrarlo.
      if (!this.error()) {
        await this.router.navigateByUrl('/login');
      }
      return;
    }

    if (user.role === 'pending') {
      this.notice.set('Tu cuenta sigue en revisión. Vuelve a intentarlo más tarde.');
      return;
    }

    await this.router.navigateByUrl(homeFor(user));
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }

  protected dismissError(): void {
    this.auth.clearError();
  }
}
