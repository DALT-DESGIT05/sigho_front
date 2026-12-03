import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { SelectComponent } from '../../../../../components/select/select.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { TableComponent } from '../../../../../components/table/table.component';

import { AccionesPacienteCitadoComponent } from '../../../components/consulta-externa-enfermera-page/acciones_paciente_citado/acciones-paciente-citado.component';

import {
  TableColumn,
  PaletteColor
} from '../../../../../interfaces/util.interface';

interface PacienteTeleconsulta {
  id: number;
  hora: string;
  numero_registro: string;
  tipo: string;
  historia_clinica: string;
  apellidos_nombres: string;
  situacion: string;
  pago: string;
  asistio: string | null;
  mostrar_acciones: boolean;
}

@Component({
  selector: 'app-hojas-de-teleconsulta-consulta-externa-medico-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CardGeneralComponent,
    SelectComponent,
    InputDateComponent,
    ButtonComponent,
    TableComponent,
    AccionesPacienteCitadoComponent
  ],
  templateUrl: './hojas-de-teleconsulta-consulta-externa-medico-page.component.html',
  styleUrl: './hojas-de-teleconsulta-consulta-externa-medico-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HojasDeTeleconsultaConsultaExternaMedicoPageComponent {

  private readonly fb = inject(FormBuilder);

  readonly consultando = signal(false);

  readonly pacientes = signal<PacienteTeleconsulta[]>([]);

  // FILTROS

  readonly formulario = this.fb.group({
    actividad_medica: this.fb.control<number | null>(
      null, Validators.required
    ),
    consultorio: this.fb.control<number | null>(
      null, Validators.required
    ),
    fecha_inicio: this.fb.control<string | null>(
      null, Validators.required
    ),
    medico: this.fb.control<number | null>(
      null, Validators.required
    ),
    turno: this.fb.control<number | null>(
      null, Validators.required
    )
  });

  // DATOS TEMPORALES DE LOS FILTROS

  readonly actividadesMedicas = signal([
    { value: 1, label: 'TELECONSULTA' }
  ]);

  readonly consultorios = signal([
    { value: 1, label: 'MEDICINA GENERAL' },
    { value: 2, label: 'CARDIOLOGÍA' },
    { value: 3, label: 'TRAUMATOLOGÍA' }
  ]);

  readonly medicos = signal([
    { value: 1, label: 'MÉDICO DE EJEMPLO 01' },
    { value: 2, label: 'MÉDICO DE EJEMPLO 02' }
  ]);

  readonly turnos = signal([
    { value: 1, label: 'MAÑANA' },
    { value: 2, label: 'TARDE' },
    { value: 3, label: 'NOCHE' }
  ]);

  // COLUMNAS DE LA TABLA

  readonly columnas: TableColumn<PacienteTeleconsulta>[] = [
    {
      key: 'hora',
      label: 'HORA',
      icon: 'fa-regular fa-clock',
      align: 'center',
      cssClass: 'text-nowrap'
    },
    {
      key: 'numero_registro',
      label: 'N° REGISTRO',
      align: 'center',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap'
    },
    {
      key: 'tipo',
      label: 'TIPO',
      align: 'center'
    },
    {
      key: 'historia_clinica',
      label: 'HIST. CLIN.',
      align: 'center',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap'
    },
    {
      key: 'apellidos_nombres',
      label: 'APELLIDOS Y NOMBRES',
      align: 'start',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap'
    },
    {
      key: 'situacion',
      label: 'SITUACIÓN',
      align: 'center',
      badge: {
        texto: (_, row) => row.situacion,
        clases: (_, row) => this.colorSituacion(row.situacion),
        size: 'sm',
        width: '7rem'
      }
    },
    {
      key: 'pago',
      label: 'PAGO',
      align: 'center',
      badge: {
        texto: (_, row) => row.pago,
        clases: (_, row) => this.colorPago(row.pago),
        size: 'sm',
        width: '7rem'
      }
    },
    {
      key: 'asistio',
      label: 'ASISTIÓ',
      align: 'center',
      badge: {
        texto: (_, row) => row.asistio ?? '',
        clases: 'fuchsia',
        size: 'sm',
        width: '6rem'
      }
    },
    {
      key: 'acciones',
      label: 'ACCIONES',
      align: 'center'
    }
  ];

  // DATOS FICTICIOS

  private readonly pacientesEjemplo: PacienteTeleconsulta[] = [
    {
      id: 1,
      hora: '08:00',
      numero_registro: '20260000436480',
      tipo: 'N',
      historia_clinica: '605618G',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 01',
      situacion: 'Reservada',
      pago: 'Pagado',
      asistio: null,
      mostrar_acciones: true
    },
    {
      id: 2,
      hora: '08:20',
      numero_registro: '20260000436300',
      tipo: 'N',
      historia_clinica: '601385A',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 02',
      situacion: 'Atendida',
      pago: 'Coberturado',
      asistio: '08:15',
      mostrar_acciones: true
    },
    {
      id: 3,
      hora: '08:40',
      numero_registro: '20260000436388',
      tipo: 'N',
      historia_clinica: '115028ZO',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 03',
      situacion: 'Reservada',
      pago: 'Pendiente',
      asistio: null,
      mostrar_acciones: false
    },
    {
      id: 4,
      hora: '09:00',
      numero_registro: '20260000436648',
      tipo: 'N',
      historia_clinica: '607650D',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 04',
      situacion: 'Atendida',
      pago: 'Pagado',
      asistio: '08:55',
      mostrar_acciones: true
    },
    {
      id: 5,
      hora: '09:20',
      numero_registro: '20260000436918',
      tipo: 'N',
      historia_clinica: '607953C',
      apellidos_nombres: 'PACIENTE DE EJEMPLO 05',
      situacion: 'Reservada',
      pago: 'Coberturado',
      asistio: null,
      mostrar_acciones: true
    }
  ];

  // CONSULTAR PACIENTES

  consultar(): void {

    if (this.formulario.invalid || this.consultando()) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.consultando.set(true);

    try {

      console.log(
        'Filtros de teleconsulta:',
        this.formulario.getRawValue()
      );

      // Simulación hasta integrar el backend.

      this.pacientes.set(
        this.pacientesEjemplo.map(paciente => ({
          ...paciente
        }))
      );

    } finally {
      this.consultando.set(false);
    }
  }

  // SUBIR IEDCE

  subirIedce(): void {

    // Pendiente implementación del modal.

    console.log('Subir IEDCE');
  }

  // COLORES DE SITUACIÓN

  private colorSituacion(situacion: string): PaletteColor {

    switch (situacion.trim().toUpperCase()) {

      case 'RESERVADA':
        return 'warning';

      case 'ATENDIDA':
        return 'success';

      case 'FALTÓ':
      case 'ANULADA':
        return 'danger';

      default:
        return 'secondary';
    }
  }

  // COLORES DE PAGO

  private colorPago(pago: string): PaletteColor {

    switch (pago.trim().toUpperCase()) {

      case 'PAGADO':
        return 'success';

      case 'COBERTURADO':
        return 'warning';

      case 'PENDIENTE':
        return 'danger';

      default:
        return 'secondary';
    }
  }
}
