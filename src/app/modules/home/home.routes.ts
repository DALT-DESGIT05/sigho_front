import { Routes } from '@angular/router';

export const homeRoutes: Routes = [
  {
    path: 'emergencia',
    loadChildren: () => import('../emergencia/emergencia.routes').then((m) => m.emergenciaRoutes),
  },
  {
    path: '',
    loadComponent: () => import('../dashboard/pages/dashboard-salud-page/dashboard-salud-page.component').then((m) => m.DashboardSaludPageComponent),
  },
];
