import { ReprogramacionCitasPageComponent } from './pages/reprogramacion-citas-page/reprogramacion-citas-page.component';
import { Routes } from '@angular/router';

export const consultorioRoutes: Routes = [

   {
    path: '',
    redirectTo: 'programacion-medicos',
    pathMatch: 'full'
  },
  {
    path: 'programacion-medicos',
    loadComponent: () =>import('./pages/programacion-medicos-page/programacion-medicos-page.component').then(m => m.ProgramacionMedicosPage)
  },
  {
    path: 'adicional',
    loadComponent: () =>import('./pages/adicional-page/adicional-page.component').then(m => m.AdicionalPageComponent)
  },
  {
    path: 'reprogramacion-citas',
    loadComponent: () =>import('./pages/reprogramacion-citas-page/reprogramacion-citas-page.component').then(m => m.ReprogramacionCitasPageComponent)
  },
  {
    path: 'asignacion-consultorio',
    loadComponent: () =>import('./pages/asignacion-consultorio-page/asignacion-consultorio-page.component').then(m => m.AsignacionConsultorioPageComponent)
  },
  {
    path: 'interconsulta',
    loadComponent: () =>import('./pages/interconsulta-page/interconsulta-page.component').then(m => m.InterconsultaPageComponent)
  },
  {
    path: 'procedimientos',
    loadComponent: () =>import('./pages/procedimientos-page/procedimientos-page.component').then(m => m.ProcedimientosPageComponent)
  },
  {
    path: 'atencion-consulta-externa-enfermera',
    loadComponent: () =>import('./pages/consulta-externa-enfermera-page/atencion-consulta-externa-enfermera-page/atencion-consulta-externa-enfermera-page.component').then(m => m.AtencionConsultaExternaEnfermeraPageComponent)
  },
  {
    path: 'atencion-consulta-externa-medico',
    loadComponent: () =>import('./pages/consulta-externa-medico-page/atencion-consulta-externa-medico-page/atencion-consulta-externa-medico-page.component').then(m => m.AtencionConsultaExternaMedicoPageComponent)
  },
  {
    path: 'hoja-his-consulta-externa-enfermera',
    loadComponent: () =>import('./pages/consulta-externa-enfermera-page/hoja-his-consulta-externa-enfermera-page/hoja-his-consulta-externa-enfermera-page.component').then(m => m.HojaHisConsultaExternaEnfermeraPageComponent)
  },
  {
    path: 'hoja-his-consulta-externa-medico',
    loadComponent: () =>import('./pages/consulta-externa-medico-page/hoja-his-consulta-externa-medico-page/hoja-his-consulta-externa-medico-page.component').then(m => m.HojaHisConsultaExternaMedicoPageComponent)
  },
  {
    path: 'reporte-iedce-consulta-externa-enfermera',
    loadComponent: () =>import('./pages/consulta-externa-enfermera-page/reporte-iedce-consulta-externa-enfermera-page/reporte-iedce-consulta-externa-enfermera-page.component').then(m => m.ReporteIedceConsultaExternaEnfermeraPageComponent)
  },
  {
    path: 'reporte-iedce-consulta-externa-medico',
    loadComponent: () =>import('./pages/consulta-externa-medico-page/reporte-iedce-consulta-externa-medico-page/reporte-iedce-consulta-externa-medico-page.component').then(m => m.ReporteIedceConsultaExternaMedicoPageComponent)
  },
  {
    path: 'hojas-de-teleconsulta-consulta-externa-enfermera',
    loadComponent: () =>import('./pages/consulta-externa-enfermera-page/hojas-de-teleconsulta-consulta-externa-enfermera-page/hojas-de-teleconsulta-consulta-externa-enfermera-page.component').then(m => m.HojasDeTeleconsultaConsultaExternaEnfermeraPageComponent)
  },
  {
    path: 'hojas-de-teleconsulta-consulta-externa-medico',
    loadComponent: () =>import('./pages/consulta-externa-medico-page/hojas-de-teleconsulta-consulta-externa-medico-page/hojas-de-teleconsulta-consulta-externa-medico-page.component').then(m => m.HojasDeTeleconsultaConsultaExternaMedicoPageComponent)
  },
  {
    path: 'publicacion-programacion-medicos',
    loadComponent: () => import('./pages/publicacion-programaciones-medicas-page/publicacion-programaciones-medicas-page.component').then(m => m.PublicacionProgramacionesMedicasPageComponent)
  },




]
