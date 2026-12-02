/**
 * Roles del backend tal como los ve el superadmin (ADR-026). Los ids son los del
 * claim `rolId` y de `ROLE_IDS` en el backend; no pueden cambiar.
 */

/** Id de rol del backend: 0 pendiente, 1 usuario, 2 seguridad, 3 administración, 4 superadmin. */
export type BackendRoleId = 0 | 1 | 2 | 3 | 4;

/** Cuenta nueva en revisión. */
export const PENDING_ROLE_ID = 0;

/** El superadmin: único, nadie le asigna ni le cambia el rol. */
export const SUPERADMIN_ROLE_ID = 4;

/** Nombre visible de cada rol. */
export const ROLE_LABELS: Readonly<Record<BackendRoleId, string>> = {
  0: 'En revisión',
  1: 'Usuario institucional',
  2: 'Seguridad',
  3: 'Administración',
  4: 'Superadministración',
};

/** Qué puede hacer cada rol, como ayuda al elegirlo. */
export const ROLE_DESCRIPTIONS: Readonly<Record<BackendRoleId, string>> = {
  0: 'Sin acceso: ve el aviso de espera',
  1: 'Estudiantes, docentes y administrativos: registran vehículos',
  2: 'Portería: registra ingresos y salidas',
  3: 'Aprueba vehículos, reactiva usuarios y revisa incidencias',
  4: 'Asigna los roles',
};

/** Roles que el superadmin puede asignar desde su panel, en el orden del selector. */
export const ASSIGNABLE_ROLE_IDS: readonly BackendRoleId[] = [1, 2, 3, 0];

/**
 * Nombre de un rol, o «Rol N» si el backend devuelve uno que el frontend no conoce.
 *
 * @param roleId Id de rol del backend.
 */
export function roleLabel(roleId: number): string {
  return ROLE_LABELS[roleId as BackendRoleId] ?? `Rol ${roleId}`;
}
