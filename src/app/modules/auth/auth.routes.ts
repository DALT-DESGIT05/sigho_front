import { Routes } from '@angular/router';

export const authRoutes: Routes = [

  {
    path:'login',
    loadComponent:()=>import('./pages/login-page/login-page.component').then(m=>m.LoginPageComponent),
  },

  {
    path: 'administracion-accesos',
    loadComponent:()=>import('./pages/administracion-accesos-page/administracion-accesos-page.component').then(m=>m.AdministracionAccesosPageComponent)

  },
  {
    path:'**',
    redirectTo:'login'
  }

];
