
import { ChangeDetectionStrategy,Component,computed, inject, input,output, signal, TemplateRef, viewChild} from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { TableColumn, TableRowAction,TableActionEvent } from '../../../../../interfaces/util.interface';
import { TableComponent } from '../../../../../components/table/table.component';
import { CardResumenItemComponent } from '../../../../../components/card-resumen-item/card-resumen-item.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { UtilService } from '../../../../../services/util.service';
import { ProgramacionMedicoDia } from '../../../../../interfaces/consultorios/programacion-medicos.interface';


export interface ProgramacionAdicional {
  id_programacion: number;
  codigo_medico: string;
  nombre_medico: string;
  fecha: string;
  turno: string;
  hora_inicio: string;
  hora_termino: string;
  horario: string;
  cupos: number;
  reservados: number;
  disponibles: number;
}

@Component({
  selector: 'app-modal-programacion-adicional',
  standalone: true,
  imports: [ModalComponent,TableComponent,CardResumenItemComponent,ButtonComponent],
  templateUrl: './modal-programacion-adicional.component.html',
  styleUrl: './modal-programacion-adicional.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalProgramacionAdicionalComponent {


  readonly modal = viewChild<ModalComponent>('modalProgramacion');
  readonly consultorio = input<string>('');
  readonly actividadMedica = input<string>('');
  readonly programacionSeleccionada = output<ProgramacionAdicional>();
  private readonly utilService = inject(UtilService);
  readonly programacionesData = input<ProgramacionMedicoDia[]>([]);


  // PROGRAMACIONES MÉDICAS PARA LA TABLA
  readonly programaciones = computed<ProgramacionAdicional[]>(() =>
    [...this.programacionesData()].sort((a, b) =>
        a.apellido_paterno.localeCompare(b.apellido_paterno, 'es') ||
        (a.apellido_materno ?? '').localeCompare(b.apellido_materno ?? '', 'es') ||
        a.nombres.localeCompare(b.nombres, 'es')
      )
      .map(programacion => {

      const cupos = programacion.cantidad_cupos_adicionales ?? 0;
      const reservados = programacion.cantidad_adicionales_reservados ?? 0;
      const prefijo = programacion.sexo === 'M'? 'Dr.' : programacion.sexo === 'F' ? 'Dra.' : '';
      const nombre_completo = this.utilService.format_full_name(programacion.nombres,programacion.apellido_paterno,programacion.apellido_materno);
      const nombre_medico = `${prefijo} ${nombre_completo}`.trim();      const turno = (programacion.turno ?? '') .replace(/\s*\([^)]*\)/g, '').trim() .toUpperCase();
      const hora_inicio = programacion.hora_inicio;
      const hora_termino = programacion.hora_fin ?? '';

      return {
        id_programacion: programacion.codigo_programacion_medico,
        codigo_medico: String(programacion.codigo_persona),
        nombre_medico,
        fecha: programacion.fecha.split('-').reverse().join('/'),
        turno,
        hora_inicio,
        hora_termino,
        horario: `${hora_inicio} – ${hora_termino || '—'}`,
        cupos,
        reservados,
        disponibles: Math.max(0, cupos - reservados)
      };

    })
  );

  // TOTAL DE PROGRAMACIONES
  readonly totalProgramaciones = computed(
    () => this.programaciones().length
  );

  // ABRIR MODAL
  abrir(): void {
    this.modal()?.open();
  }

  // CERRAR MODAL
  cerrar(): void {
    this.modal()?.close();
  }

  // SELECCIONAR PROGRAMACIÓN
    seleccionarProgramacion(programacion: ProgramacionAdicional): void {
      if (programacion.disponibles <= 0) return;

      this.programacionSeleccionada.emit(programacion);

    }


readonly columnasProgramacion: TableColumn<ProgramacionAdicional>[] = [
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
    key: 'horario',
    label: 'HORARIO',
    align: 'center'
  },
  {
    key: 'cupos',
    label: 'ADICIONAL',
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


  readonly accionesProgramacion: TableRowAction<ProgramacionAdicional>[] = [
    {
      id: 'ver_horarios',
      icon: 'fa-regular fa-calendar-days',
      color: 'primary',
      variant: 'outline',
      iconOnly: false,
      disabled: (row) => row.disponibles <= 0
    }
  ];

  onAccionProgramacion(event: TableActionEvent<ProgramacionAdicional>): void {
    if (event.action === 'ver_horarios') {this.seleccionarProgramacion(event.row);
    }
  }

}
