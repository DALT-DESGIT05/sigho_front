import { Component, signal } from '@angular/core';
import { CardComponent } from '../../../../components/card/card.component';
import { AlertComponent } from '../../../../components/alert/alert.component';

@Component({
  imports: [CardComponent,AlertComponent],
  selector: 'app-dashboard-salud-page',
  styleUrl: './dashboard-salud-page.component.scss',
  templateUrl: './dashboard-salud-page.component.html',
})
export class DashboardSaludPageComponent {

  // ==========================================
  // MÓDULOS HOSPITALARIOS
  // ==========================================

  readonly modulos = signal([
    {
      id: 1,
      etiqueta: 'HCE',
      titulo: 'Consulta Externa',
      descripcion: 'Atención ambulatoria',
      imagen: 'consulta-externa',
      ruta: null
    },
    {
      id: 2,
      etiqueta: 'EME',
      titulo: 'Emergencia',
      descripcion: 'Urgencias y trauma shock',
      imagen: 'emergencia-dos',
      ruta: '/emergencia'
    },
    {
      id: 3,
      etiqueta: 'HOS',
      titulo: 'Hospitalización',
      descripcion: 'Internamiento hospitalario',
      imagen: 'hospitalizacion-dos',
      ruta: '/emergencia/hospitalizacion'
    },
    {
      id: 4,
      etiqueta: 'SBU',
      titulo: 'Salud Bucal',
      descripcion: 'Atención odontológica',
      imagen: 'salud-bucal',
      ruta: null
    },
    {
      id: 5,
      etiqueta: 'CQU',
      titulo: 'Centro Quirúrgico',
      descripcion: 'Bloque operatorio',
      imagen: 'centro-quirurgico',
      ruta: null
    },
    {
      id: 6,
      etiqueta: 'UCI',
      titulo: 'Cuidados Intensivos',
      descripcion: 'Atención al paciente crítico',
      imagen: 'cuidados-intensivos',
      ruta: null
    },
    {
      id: 7,
      etiqueta: 'COB',
      titulo: 'Centro Obstétrico',
      descripcion: 'Atención materno-perinatal',
      imagen: 'centro-obstetrico',
      ruta: null
    },
    {
      id: 8,
      etiqueta: 'ADI',
      titulo: 'Apoyo al Diagnóstico',
      descripcion: 'Exámenes y procedimientos',
      imagen: 'apoyo-diagnostico',
      ruta: null
    },
    {
      id: 9,
      etiqueta: 'RCR',
      titulo: 'Referencia y Contrarreferencia',
      descripcion: 'Continuidad asistencial',
      imagen: 'referencia-contrarreferencia',
      ruta: null
    }
  ]);

}
