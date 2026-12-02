import { computed, inject } from '@angular/core';
import type { DashboardNavigation } from '../../core/navigation/dashboard-navigation';
import { SuperadminUsersService } from '../../core/services/superadmin/superadmin-users.service';

const USERS_ICON =
  'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z';

/**
 * Menú del superadmin (ADR-026). «Usuarios» muestra cuántas cuentas esperan un
 * rol, y el buscador del header filtra la lista por nombre o correo.
 */
export function superadminNavigation(): DashboardNavigation {
  const users = inject(SuperadminUsersService);

  return {
    context: 'Superadministración',
    items: computed(() => [
      {
        id: 'usuarios',
        label: 'Usuarios',
        icon: USERS_ICON,
        route: '/super-admin/usuarios',
        ...(users.pendingCount() ? { badge: users.pendingCount(), badgeLabel: 'en revisión' } : {}),
      },
    ]),
    search: {
      placeholder: 'Buscar por nombre o correo',
      submit: (query) => {
        users.filter.set('all');
        users.query.set(query);
      },
    },
  };
}
