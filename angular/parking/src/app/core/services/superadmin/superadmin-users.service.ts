import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { PENDING_ROLE_ID, roleLabel } from '../../models/user-role';
import { type BackendUser, UsersApiService } from '../api/users-api.service';

/** Qué usuarios muestra el panel: solo pendientes, todos, o los de un rol. */
export type UserFilter = 'pending' | 'all' | 1 | 2 | 3;

/**
 * Estado del panel del superadmin (ADR-026): la lista de usuarios, el filtro, la
 * búsqueda y la asignación de roles.
 *
 * No es `providedIn: 'root'`: se registra en las rutas de `/super-admin`, así que
 * se destruye al salir del panel y no deja datos en memoria al cerrar sesión
 * (ADR-010). El menú lo usa para el contador de pendientes.
 */
@Injectable()
export class SuperadminUsersService {
  private readonly usersApi = inject(UsersApiService);

  private readonly _users = signal<readonly BackendUser[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _busyId = signal<string | null>(null);

  /** Todos los usuarios activos, del más reciente al más antiguo (así los ordena el backend). */
  readonly users = this._users.asReadonly();
  readonly loading = this._loading.asReadonly();
  /** Error de la carga o del último cambio de rol. */
  readonly error = this._error.asReadonly();
  /** uid del usuario cuyo rol se está guardando. */
  readonly busyId = this._busyId.asReadonly();

  /** Filtro activo; por defecto, las cuentas en revisión. */
  readonly filter = signal<UserFilter>('pending');
  /** Texto del buscador (también lo llena el buscador del header). */
  readonly query = signal('');

  /** Cuántas cuentas esperan un rol: el número del menú. */
  readonly pendingCount = computed(() => this._users().filter((user) => user.roleId === PENDING_ROLE_ID).length);

  /** Usuarios que pasan el filtro y la búsqueda (nombre o correo, sin tildes ni mayúsculas). */
  readonly visible = computed(() => {
    const filter = this.filter();
    const query = normalize(this.query());

    return this._users().filter((user) => {
      const byFilter =
        filter === 'all' || (filter === 'pending' ? user.roleId === PENDING_ROLE_ID : user.roleId === filter);
      const byQuery = !query || normalize(`${user.name} ${user.email}`).includes(query);
      return byFilter && byQuery;
    });
  });

  /** Carga (o recarga) la lista. Trae a todos para poder contar por rol sin más peticiones. */
  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);

    try {
      this._users.set(await this.usersApi.list());
    } catch (error) {
      this._error.set(describe(error, 'No pudimos cargar los usuarios. Revisa la conexión con el servidor.'));
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Asigna un rol y actualiza la fila sin recargar toda la lista.
   *
   * @param user Usuario a cambiar.
   * @param roleId Rol nuevo (0, 1, 2 o 3).
   * @returns true si el backend lo aceptó.
   */
  async assignRole(user: BackendUser, roleId: number): Promise<boolean> {
    this._busyId.set(user.id);
    this._error.set(null);

    try {
      const updated = await this.usersApi.changeRole(user.id, roleId);
      this._users.update((users) =>
        users.map((current) => (current.id === user.id ? { ...current, roleId: updated.roleId } : current)),
      );
      return true;
    } catch (error) {
      this._error.set(describe(error, `No pudimos asignar «${roleLabel(roleId)}» a ${user.name}. Inténtalo de nuevo.`));
      return false;
    } finally {
      this._busyId.set(null);
    }
  }
}

/** Minúsculas y sin tildes, para que «Jose» encuentre a «José». */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/** El mensaje del backend si lo trae (p. ej. «No se puede cambiar el rol del superadmin»), o el genérico. */
function describe(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const message = (error.error as { error?: unknown } | null)?.error;
    if (typeof message === 'string' && error.status !== 0) {
      return message;
    }
  }
  return fallback;
}
