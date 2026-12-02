import type { Routes } from '@angular/router';
import { provideDashboardNavigation } from '../../core/navigation/dashboard-navigation';
import { SuperadminUsersService } from '../../core/services/superadmin/superadmin-users.service';
import { DashboardLayout } from '../dashboard-layout/dashboard-layout';
import { superadminNavigation } from './superadmin-navigation';

/**
 * Rutas del superadmin, bajo `/super-admin` (ADR-026). Solo se cargan para el
 * rol `superadmin` (ver `roleGuard` en app.routes.ts). El acceso con contraseña
 * (`/super-admin/acceso`) está aparte, en app.routes.ts, porque se abre sin sesión.
 */
const SUPERADMIN_ROUTES: Routes = [
  {
    path: '',
    component: DashboardLayout,
    // El servicio vive con este grupo de rutas: se destruye al salir del panel.
    providers: [SuperadminUsersService, provideDashboardNavigation(superadminNavigation)],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
      {
        path: 'usuarios',
        title: 'Uni-parking | Superadministración',
        loadComponent: () => import('./superadmin-dashboard').then((m) => m.SuperadminDashboard),
      },
    ],
  },
];

export default SUPERADMIN_ROUTES;
