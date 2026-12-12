import { Routes } from '@angular/router';

export const dashboardRoutes: Routes = [

  {
    path: '',
    redirectTo: 'salud',
    pathMatch: 'full'
  },
  {
    path: 'salud',
    loadComponent: () =>import('./pages/dashboard-salud-page/dashboard-salud-page.component').then(m => m.DashboardSaludPageComponent)
  }

];
