import { Routes } from '@angular/router';

export const hospitalizacionRoutes: Routes = [
  {
    path: '',
    redirectTo: 'solicitudes',
    pathMatch: 'full',
  },
  {
    path: 'solicitudes',
    loadComponent: () => import('./pages/solicitudes-hospitalizacion/solicitudes-hospitalizacion.component').then((m) => m.SolicitudesHospitalizacionComponent),
  },
  {
    path: 'pacientes-hospitalizados',
    loadComponent: () => import('./pages/pacientes-hospitalizados/pacientes-hospitalizados.component').then((m) => m.PacientesHospitalizadosComponent),
  },
  {
    path: 'traslado-intrahospitalario',
    redirectTo: 'pacientes-hospitalizados',
    pathMatch: 'full',
  },
];
