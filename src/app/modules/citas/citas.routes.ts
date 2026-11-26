import { Routes } from '@angular/router';

export const citasRoutes: Routes = [
  {
    path: 'menu_reservas',
    loadComponent: () =>import('./pages/menu-reservas-page/menu-reservas-page.component').then((m) => m.MenuReservas),
  },

  {
  path: 'reserva_citas',
    loadComponent: () =>import('./pages/reserva-citas-page/reserva-citas-page.component').then(m => m.ReservaCitasPageComponent),
  },

  {
  path: 'anulacion_citas',
    loadComponent: () =>import('./pages/anulacion_citas-page/anulacion_citas-page.component').then(m => m.AnulacionCitasPage),
  },

  {
  path: 'historial_citas',
    loadComponent: () =>import('./pages/historial_citas-page/historial_citas-page.component').then(m => m.HistorialCitasPage),
  },

  {
  path: 'telemedicina',
    loadComponent: () =>import('./pages/telemedicina-page/telemedicina-page.component').then(m => m.TelemedicinaPage),
  },

  {
  path: 'recetas-citas',
    loadComponent: () =>import('./pages/recetas-citas-page/recetas-citas-page.component').then(m => m.RecetasCitasPage),
  },

  {
  path: 'resultados',
    loadComponent: () =>import('./pages/resultados-page/resultados-page.component').then(m => m.ResultadosPage),
  }
];
