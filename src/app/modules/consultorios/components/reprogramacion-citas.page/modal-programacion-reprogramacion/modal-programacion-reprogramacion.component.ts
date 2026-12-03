import { ChangeDetectionStrategy,Component,computed, input, output, signal, viewChild} from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { CardResumenItemComponent } from '../../../../../components/card-resumen-item/card-resumen-item.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

import { TableColumn, TableRowAction,TableActionEvent} from '../../../../../interfaces/util.interface';

@Component({
  selector: 'app-modal-programacion-reprogramacion',
  standalone: true,
  imports:[
            ModalComponent,TableComponent,CardResumenItemComponent, ButtonComponent
          ],
  templateUrl: './modal-programacion-reprogramacion.component.html',
  styleUrl: './modal-programacion-reprogramacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class ModalProgramacionReprogramacionComponent {

  // MODAL REUTILIZABLE
  readonly modal = viewChild<ModalComponent>('modalProgramacion');

  // DATOS RECIBIDOS DEL COMPONENTE PADRE
  readonly consultorio = input<string>('');
  readonly actividadMedica = input<string>('');

  // EVENTO DE SELECCIÓN
  readonly programacionSeleccionada = output<any>();

  // DATOS FICTICIOS PARA DISEÑO
  readonly programaciones = signal<any[]>([
    {
      id_programacion: 1,
      nombre_medico: 'Dr. CARCAMO ALFARO Luis',
      fecha: '27/11/2026',
      turno: 'MAÑANA',
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '08:00',
      hora_termino: '14:00',
      cupos: 18,
      reservados: 12,
      disponibles: 6
    },
    {
      id_programacion: 2,
      nombre_medico: 'Dr. CCOPA TITO Edgar',
      fecha: '28/11/2026',
      turno: 'MAÑANA',
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '08:00',
      hora_termino: '14:00',
      cupos: 18,
      reservados: 8,
      disponibles: 10
    },
    {
      id_programacion: 3,
      nombre_medico: 'Dra. RAMIREZ LOPEZ María',
      fecha: '28/11/2026',
      turno: 'TARDE',
      actividad_medica: 'CONSULTA MÉDICA',
      hora_inicio: '14:00',
      hora_termino: '20:00',
      cupos: 20,
      reservados: 20,
      disponibles: 0
    }
  ]);

  // TOTAL DE PROGRAMACIONES
  readonly totalProgramaciones = computed(() => this.programaciones().length);

  // COLUMNAS DE LA TABLA
  readonly columnasProgramacion: TableColumn<any>[] = [
    {
      key: 'nombre_medico',
      label: 'MÉDICO',
      image: 'medico',
      imageSize: 36
    },
    {
      key: 'fecha',
      label: 'FECHA',
      align: 'center'
    },
    {
      key: 'turno',
      label: 'TURNO',
      align: 'center',
      badge: {
        texto: (_, row) => row.turno,
        clases: (_, row) =>
          row.turno === 'MAÑANA' ? 'warning' : 'info',
        icon: (_, row) =>
          row.turno === 'MAÑANA'
            ? 'fa-solid fa-sun'
            : 'fa-solid fa-moon',
        size: 'sm'
      }
    },
    {
      key: 'actividad_medica',
      label: 'ACTIVIDAD MÉDICA',
      align: 'center'
    },
    {
      key: 'cupos',
      label: 'CUPOS',
      align: 'center',
      badge: {
        texto: (_, row) => String(row.cupos),
        clases: 'primary',
        size: 'sm'
      }
    },
    {
      key: 'reservados',
      label: 'RESERVADOS',
      align: 'center',
      badge: {
        texto: (_, row) => String(row.reservados),
        clases: 'warning',
        size: 'sm'
      }
    },
    {
      key: 'disponibles',
      label: 'DISPONIBLES',
      align: 'center',
      badge: {
        texto: (_, row) => String(row.disponibles),
        clases: 'success',
        size: 'sm'
      }
    }
  ];

  // ACCIONES DE LA TABLA
  readonly accionesProgramacion: TableRowAction<any>[] = [
    {
      id: 'ver_horarios',
      icon: 'fa-regular fa-calendar-days',
      title: 'Ver horarios',
      color: 'primary',
      variant: 'outline',
      iconOnly: true
    }
  ];

  // ABRIR MODAL
  abrir(): void {
    this.modal()?.open();
  }

  // CERRAR MODAL
  cerrar(): void {
    this.modal()?.close();
  }

  // SELECCIONAR PROGRAMACIÓN
  onAccionProgramacion(event: TableActionEvent<any>): void {

    if (event.action === 'ver_horarios') {
      this.programacionSeleccionada.emit(event.row);
    }

  }

}
