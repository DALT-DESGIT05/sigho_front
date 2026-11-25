import { Component, signal } from '@angular/core';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { TableRowAction } from '../../../../interfaces/util.interface';

@Component({
  selector: 'app-historial-citas-page',
  standalone: true,
  imports:[
            CardGeneralComponent,TableComponent,SelectComponent,
          ],
  templateUrl: './historial_citas-page.component.html',
  styleUrl: './historial_citas-page.component.scss'
})
export class HistorialCitasPage {

  // Opciones temporales de consultorios
  readonly consultorios = signal<SelectOption[]>([
    { value: 1, label: 'GASTROENTEROLOGÍA' },
    { value: 2, label: 'ENDOCRINOLOGÍA' },
    { value: 3, label: 'HEMATOLOGÍA' },
    { value: 4, label: 'TRAUMATOLOGÍA' },
    { value: 5, label: 'NEUMOLOGÍA' }
  ]);

  // Opciones temporales de actividades médicas
  readonly actividades = signal<SelectOption[]>([
    { value: 1, label: 'CONSULTA MÉDICA' },
    { value: 2, label: 'EXÁMENES' },
    { value: 3, label: 'PROCEDIMIENTOS' }
  ]);

  // Datos ficticios para la tabla
  readonly citas = signal([
    {
      id: 1,
      numero: 1,
      fecha: '21/12/2026',
      ipress: 'HOSPI',
      paciente: 'PÉREZ GARCÍA MARÍA',
      especialidad: 'GASTROENTEROLOGÍA',
      medico: 'Dr. RAMÍREZ TORRES Juan',
      actividad_medica: 'CONSULTA MÉDICA',
      hora: '10:00:00',
      situacion: 'Reservada',
      pago: 'Coberturado'
    },
    {
      id: 2,
      numero: 2,
      fecha: '24/11/2026',
      ipress: 'HOSPI',
      paciente: 'LÓPEZ RAMOS ANA',
      especialidad: 'ENDOCRINOLOGÍA',
      medico: 'Dra. FLORES CASTRO Rosa',
      actividad_medica: 'CONSULTA MÉDICA',
      hora: '10:00:00',
      situacion: 'Atendida',
      pago: 'Pagado'
    },
    {
      id: 3,
      numero: 3,
      fecha: '18/11/2026',
      ipress: 'HOSPI',
      paciente: 'PÉREZ GARCÍA MARÍA',
      especialidad: 'SIN CONSULTORIO',
      medico: 'SIN MÉDICO',
      actividad_medica: 'EXÁMENES',
      hora: '00:00:00',
      situacion: 'Reservada',
      pago: 'Coberturado'
    },
    {
      id: 4,
      numero: 4,
      fecha: '11/11/2026',
      ipress: 'HOSPI',
      paciente: 'LÓPEZ RAMOS ANA',
      especialidad: 'HEMATOLOGÍA',
      medico: 'Dra. TORRES VARGAS Lucía',
      actividad_medica: 'CONSULTA MÉDICA',
      hora: '10:20:00',
      situacion: 'Atendida',
      pago: 'Pagado'
    },
    {
      id: 5,
      numero: 5,
      fecha: '10/11/2026',
      ipress: 'HOSPI',
      paciente: 'PÉREZ GARCÍA MARÍA',
      especialidad: 'TRAUMATOLOGÍA',
      medico: 'Dr. DÍAZ RAMOS José',
      actividad_medica: 'CONSULTA MÉDICA',
      hora: '14:50:00',
      situacion: 'Cita en proceso',
      pago: 'Coberturado'
    }
  ]);

  // Columnas de la tabla
  readonly columnasCitas = [
    { key: 'numero', label: 'N.º', align: 'center' as const },
    { key: 'fecha', label: 'FECHA', align: 'center' as const },
    { key: 'ipress', label: 'IPRESS', align: 'center' as const },
    { key: 'paciente', label: 'PACIENTE' },
    { key: 'especialidad', label: 'ESPECIALIDAD' },
    { key: 'medico', label: 'MÉDICO' },
    { key: 'actividad_medica', label: 'ACTIVIDAD' },
    { key: 'hora', label: 'HORA', align: 'center' as const },
    {
      key: 'situacion',
      label: 'SITUACIÓN',
      align: 'center' as const,
      badge: {
        clases: (value: unknown) => this.colorSituacion(String(value)),
        size: 'sm' as const,
        width: '120px'
      }
    },
    {
      key: 'pago',
      label: 'PAGO',
      align: 'center' as const,
      badge: {
        clases: (value: unknown) => this.colorPago(String(value)),
        size: 'sm' as const,
        width: '120px'
      }
    }
  ];

  // Colores según la situación de la cita
  colorSituacion(situacion: string): string {
    switch (situacion) {
      case 'Reservada':
        return 'warning';

      case 'Atendida':
        return 'success';

      case 'Cita en proceso':
        return 'info';

      default:
        return 'secondary';
    }
  }

  // Colores según el estado de pago
  colorPago(pago: string): string {
    switch (pago) {
      case 'Coberturado':
        return 'warning';

      case 'Pagado':
        return 'success';

      default:
        return 'secondary';
    }
  }

  isVisible(rowAction: TableRowAction<TableComponent>, row: TableComponent): boolean {
    return rowAction.visible ? rowAction.visible(row) : true;
  }

  readonly accionesCitas = [
    {
      id: 'imprimir',
      icon: 'fa-solid fa-print',
      color: 'primary' as const,
      variant: 'outline' as const,
      iconOnly: true,
      title: 'Imprimir cita',
      visible: (row: { situacion: string }) =>
        row.situacion === 'Reservada'
    }
  ];

  onAccionCita(event: { action: string; row: object }): void {

    if (event.action !== 'imprimir') return;

    console.log('Cita seleccionada para imprimir:', event.row);
  }
}
