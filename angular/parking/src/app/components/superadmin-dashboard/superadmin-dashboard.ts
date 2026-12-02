import { Component, computed, inject, signal } from '@angular/core';
import {
  ASSIGNABLE_ROLE_IDS,
  PENDING_ROLE_ID,
  ROLE_DESCRIPTIONS,
  SUPERADMIN_ROLE_ID,
  type BackendRoleId,
  roleLabel,
} from '../../core/models/user-role';
import type { BackendUser } from '../../core/services/api/users-api.service';
import { SuperadminUsersService, type UserFilter } from '../../core/services/superadmin/superadmin-users.service';

/** Cambio de rol esperando que el superadmin lo confirme. */
interface PendingChange {
  user: BackendUser;
  roleId: number;
}

/** Opciones del filtro, en el orden en que se muestran. */
const FILTERS: readonly { value: UserFilter; label: string }[] = [
  { value: 'pending', label: 'En revisión' },
  { value: 'all', label: 'Todos' },
  { value: 1, label: 'Institucionales' },
  { value: 2, label: 'Seguridad' },
  { value: 3, label: 'Administración' },
];

/**
 * Panel del superadmin (`/super-admin/usuarios`, ADR-026): lista los usuarios
 * activos, con las cuentas en revisión primero, y le asigna a cada uno su rol.
 *
 * Asignar pide confirmación porque cambia qué puede ver y hacer esa persona. Al
 * superadmin no se le puede cambiar el rol: su fila no tiene selector.
 *
 * El estado vive en `SuperadminUsersService`, que comparte con el menú (contador
 * de pendientes) y con el buscador del header.
 */
@Component({
  selector: 'app-superadmin-dashboard',
  styleUrl: './superadmin-dashboard.css',
  templateUrl: './superadmin-dashboard.html',
})
export class SuperadminDashboard {
  private readonly service = inject(SuperadminUsersService);

  protected readonly filters = FILTERS;
  protected readonly assignableRoles = ASSIGNABLE_ROLE_IDS;
  protected readonly roleLabel = roleLabel;
  protected readonly roleDescriptions = ROLE_DESCRIPTIONS;

  protected readonly users = this.service.users;
  protected readonly visible = this.service.visible;
  protected readonly loading = this.service.loading;
  protected readonly error = this.service.error;
  protected readonly busyId = this.service.busyId;
  protected readonly filter = this.service.filter;
  protected readonly query = this.service.query;
  protected readonly pendingCount = this.service.pendingCount;

  /** Usuarios que ya tienen un rol distinto de «en revisión». */
  protected readonly assignedCount = computed(() => this.users().length - this.pendingCount());

  /** Rol elegido en el selector de cada fila, antes de confirmar. */
  private readonly selections = signal<ReadonlyMap<string, number>>(new Map());

  /** Cambio que espera confirmación; solo uno a la vez. */
  protected readonly confirming = signal<PendingChange | null>(null);

  /** Último cambio guardado, para el lector de pantalla y la vista. */
  protected readonly notice = signal<string | null>(null);

  constructor() {
    void this.service.load();
  }

  protected isPending(user: BackendUser): boolean {
    return user.roleId === PENDING_ROLE_ID;
  }

  protected isSuperadmin(user: BackendUser): boolean {
    return user.roleId === SUPERADMIN_ROLE_ID;
  }

  /** Rol que muestra el selector: el elegido, o el actual (en revisión: el primero de la lista). */
  protected selectedRole(user: BackendUser): number {
    return this.selections().get(user.id) ?? (this.isPending(user) ? ASSIGNABLE_ROLE_IDS[0]! : user.roleId);
  }

  protected selectRole(user: BackendUser, value: string): void {
    this.selections.update((current) => new Map(current).set(user.id, Number(value)));
  }

  /** true si el rol elegido es distinto del que ya tiene: solo entonces se puede asignar. */
  protected canAssign(user: BackendUser): boolean {
    return this.selectedRole(user) !== user.roleId && this.busyId() === null;
  }

  protected setFilter(value: UserFilter): void {
    this.filter.set(value);
  }

  protected setQuery(value: string): void {
    this.query.set(value);
  }

  /** Primer paso: muestra la confirmación en la fila. */
  protected askToAssign(user: BackendUser): void {
    this.notice.set(null);
    this.confirming.set({ user, roleId: this.selectedRole(user) });
  }

  protected cancel(): void {
    this.confirming.set(null);
  }

  /** Segundo paso: guarda el rol en el backend (Firebase y base de datos). */
  protected async confirm(): Promise<void> {
    const change = this.confirming();
    if (!change) {
      return;
    }

    const saved = await this.service.assignRole(change.user, change.roleId);
    this.confirming.set(null);

    if (saved) {
      this.selections.update((current) => {
        const next = new Map(current);
        next.delete(change.user.id);
        return next;
      });
      this.notice.set(
        change.roleId === PENDING_ROLE_ID
          ? `${change.user.name} volvió a quedar en revisión.`
          : `${change.user.name} ahora tiene el rol «${roleLabel(change.roleId)}». Lo verá al pulsar «Comprobar de nuevo» o al volver a entrar.`,
      );
    }
  }

  protected reload(): void {
    this.notice.set(null);
    void this.service.load();
  }

  /** Ej. «1 dic. 2026»; vacío si el usuario es anterior a la fecha de registro. */
  protected registeredOn(user: BackendUser): string {
    return user.createdAt
      ? new Date(user.createdAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
      : '';
  }

  /** Clase del chip según el rol: el estado nunca va solo con color (lleva texto). */
  protected chipClass(user: BackendUser): string {
    if (this.isPending(user)) {
      return 'chip chip--pending';
    }
    return this.isSuperadmin(user) ? 'chip chip--neutral' : 'chip chip--approved';
  }

  /** Para que TypeScript acepte el id de rol de la lista en `roleDescriptions`. */
  protected describeRole(roleId: number): string {
    return this.roleDescriptions[roleId as BackendRoleId] ?? '';
  }
}
