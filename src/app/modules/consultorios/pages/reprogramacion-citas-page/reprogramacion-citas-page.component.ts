import { Component, signal, viewChild } from '@angular/core';
import {ReactiveFormsModule,FormBuilder, Validators} from '@angular/forms';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import { TableActionEvent, TableColumn, TableRowAction } from '../../../../interfaces/util.interface';
import { ModalProgramacionReprogramacionComponent } from '../../components/reprogramacion-citas.page/modal-programacion-reprogramacion/modal-programacion-reprogramacion.component';
import { ModalHorariosReprogramacionComponent } from '../../components/reprogramacion-citas.page/modal-horarios-reprogramacion/modal-horarios-reprogramacion.component';
import { Horario_grid_item } from '../../../../interfaces/citas/horario-grid.interface';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';

@Component({
  selector: 'app-reprogramacion-citas-page',
  standalone: true,
  imports:[
            ReactiveFormsModule, CardGeneralComponent,SelectComponent,InputDateComponent, ButtonComponent,TableComponent,ModalProgramacionReprogramacionComponent,
            ModalHorariosReprogramacionComponent,AlertDialogComponent
          ],
  templateUrl: './reprogramacion-citas-page.component.html',
  styleUrl: './reprogramacion-citas-page.component.scss'
})
export class ReprogramacionCitasPageComponent {

  private readonly fb = new FormBuilder();
  readonly modalProgramacion =viewChild<ModalProgramacionReprogramacionComponent>('modalProgramacion');

  readonly pacienteSeleccionado = signal<any>(null);

  readonly consultorioSeleccionado = signal<string>('');

  readonly actividadMedicaSeleccionada = signal<string>('');


  // ESTADO DE CARGA
  readonly consultando = signal(false);

  // OPCIONES DE LOS FILTROS  // DATOS FICTICIOS TEMPORALES
  private readonly actividadesMock: SelectOption[] = [
    { value: 1, label: 'CONSULTA MÉDICA' },
    { value: 2, label: 'PROCEDIMIENTOS' },
    { value: 3, label: 'INTERCONSULTA' }
  ];

  private readonly consultoriosMock = [
    { value: 1, label: 'MEDICINA GENERAL', actividad_id: 1 },
    { value: 2, label: 'CARDIOLOGÍA', actividad_id: 1 },
    { value: 3, label: 'TRAUMATOLOGÍA', actividad_id: 1 },
    { value: 4, label: 'NEUROLOGÍA', actividad_id: 1 },
    { value: 5, label: 'CARDIOLOGÍA', actividad_id: 2 },
    { value: 6, label: 'MEDICINA INTERNA', actividad_id: 3 }
  ];

  private readonly medicosMock = [
    { value: 1, label: 'Dr. CARCAMO ALFARO Luis', consultorio_id: 1 },
    { value: 2, label: 'Dr. CCOPA TITO Edgar', consultorio_id: 1 },
    { value: 3, label: 'Dra. RAMIREZ LOPEZ María', consultorio_id: 2 },
    { value: 4, label: 'Dr. FLORES TORRES Carlos', consultorio_id: 3 },
    { value: 5, label: 'Dra. GARCIA PEREZ Elena', consultorio_id: 4 },
    { value: 6, label: 'Dr. TORRES RUIZ José', consultorio_id: 5 },
    { value: 7, label: 'Dra. LOPEZ DIAZ Ana', consultorio_id: 6 }
  ];

  private readonly programacionesMock: SelectOption[] = [
    { value: 1, label: 'MAÑANA - 08:00 a 14:00' },
    { value: 2, label: 'TARDE - 14:00 a 20:00' }
  ];

  // OPCIONES DE LOS FILTROS
  readonly actividadesMedicas = signal<SelectOption[]>(this.actividadesMock);
  readonly consultorios = signal<SelectOption[]>([]);
  readonly medicos = signal<SelectOption[]>([]);
  readonly programaciones = signal<SelectOption[]>([]);
  readonly pacientesCitados = signal<any[]>([]);
  // MODAL DE HORARIOS
  readonly modalHorarios =viewChild<ModalHorariosReprogramacionComponent>('modalHorarios');
  // PROGRAMACIÓN SELECCIONADA
  readonly programacionSeleccionada = signal<any>(null);
  // HORARIOS DE LA PROGRAMACIÓN
  readonly horarios = signal<Horario_grid_item[]>([]);
  readonly alertDialog =viewChild<AlertDialogComponent>('alertDialog');

  private readonly pacientesMock = [
    {
      hora: '08:00',
      numero_registro: '100125',
      historia_clinica: '100245',
      paciente: 'PEREZ GARCIA JUAN CARLOS',
      edad: 45,
      celular: '987654321',
      tipo_cita: 'CONSULTA MEDICA',
      pagado: true
    },
    {
      hora: '08:20',
      numero_registro: '100126',
      historia_clinica: '100246',
      paciente: 'RAMIREZ LOPEZ MARIA ELENA',
      edad: 62,
      celular: '987654322',
      tipo_cita: 'CONSULTA MEDICA',
      pagado: false
    },
    {
      hora: '08:40',
      numero_registro: '100127',
      historia_clinica: '100247',
      paciente: 'FLORES TORRES LUIS ALBERTO',
      edad: 38,
      celular: '987654323',
      tipo_cita: 'CONSULTA MEDICA',
      pagado: true
    }
  ];

  // FORMULARIO DE CONSULTA
  readonly consultaForm = this.fb.group({
    actividad_medica: [null as number | null, Validators.required],
    consultorio: [null as number | null, Validators.required],
    medico: [null as number | null, Validators.required],
    fecha_inicio: ['', Validators.required],
    programacion: [null as number | null, Validators.required]
  });

  constructor() {
    this.configurarFiltros();
  }

  // DEPENDENCIA ENTRE FILTROS
  private configurarFiltros(): void {

    const controles = this.consultaForm.controls;

    // ACTIVIDAD MÉDICA
    controles.actividad_medica.valueChanges.subscribe(actividad => {

      controles.consultorio.reset(null, { emitEvent: false });
      controles.medico.reset(null, { emitEvent: false });
      controles.programacion.reset(null, { emitEvent: false });

      this.medicos.set([]);
      this.programaciones.set([]);
      this.consultorios.set(this.consultoriosMock.filter(item => item.actividad_id === actividad ) );

    });

    // CONSULTORIO
    controles.consultorio.valueChanges.subscribe(consultorio => {

      controles.medico.reset(null, { emitEvent: false });
      controles.programacion.reset(null, { emitEvent: false });

      this.programaciones.set([]);
      this.medicos.set(this.medicosMock.filter(item => item.consultorio_id === consultorio));

    });

    // MÉDICO
    controles.medico.valueChanges.subscribe(() => {
      this.cargarProgramaciones();
    });

    // FECHA INICIO
    controles.fecha_inicio.valueChanges.subscribe(() => {
      this.cargarProgramaciones();
    });

  }

  // CONSULTAR PACIENTES CITADOS
  consultar(): void {

    if (this.consultando()) return;
    if (this.consultaForm.invalid) {this.consultaForm.markAllAsTouched();
      return;
    }

    // DATOS FICTICIOS PARA DISEÑO
    this.pacientesCitados.set(this.pacientesMock);

  }

  private cargarProgramaciones(): void {

    const controles = this.consultaForm.controls;
    controles.programacion.reset(null, { emitEvent: false });
    const medico = controles.medico.value;
    const fecha = controles.fecha_inicio.value;

    if (!medico || !fecha) { this.programaciones.set([]);
      return;
    }

    // SIMULACIÓN: posteriormente se consultará al backend.
    this.programaciones.set(this.programacionesMock);

  }

  readonly columnasPacientes: TableColumn<any>[] = [
    { key: 'hora', label: 'HORA',icon: 'fa-regular fa-clock', align: 'center' },
    { key: 'numero_registro', label: 'N° REGISTRO', align: 'center' },
    { key: 'historia_clinica', label: 'HIST. CLIN', align: 'center' },
    { key: 'paciente', label: 'APELLIDOS Y NOMBRES' },
    { key: 'edad', label: 'EDAD', align: 'center' },
    { key: 'celular', label: 'CELULAR',icon: 'fa-solid fa-mobile-screen-button', align: 'center' },
    { key: 'tipo_cita', label: 'TIPO DE CITA', align: 'center' },
    { key: 'pagado',label: 'PAGADO',align: 'center',
      badge: {
        texto: (_, row) => row.pagado ? 'Pagado' : 'Pendiente',
        clases: (_, row) => row.pagado ? 'success' : 'danger',
        size: 'sm',
        width: '110px'
      }
    },

  ];

  readonly accionesPacientes: TableRowAction<any>[] = [
    {
      id: 'reprogramar',
      icon: 'fa-solid fa-arrows-rotate',
      color: 'primary',
      variant: 'outline',
      iconOnly: true
    }
  ];

  onAccionPaciente(event: TableActionEvent<any>): void {

    if (event.action !== 'reprogramar') {
      return;
    }

    const consulta = this.consultaForm.getRawValue();

    this.pacienteSeleccionado.set(event.row);
    this.consultorioSeleccionado.set( this.consultorios().find(item => item.value === consulta.consultorio)?.label ?? '' );
    this.actividadMedicaSeleccionada.set( event.row.actividad_medica ?? '');
    this.modalProgramacion()?.abrir();

  }

  onProgramacionSeleccionada(programacion: any): void {

    this.programacionSeleccionada.set(programacion);
    this.horarios.set(this.generarHorariosMock(programacion) );
    this.modalHorarios()?.abrir();

  }

  private generarHorariosMock( programacion: any): Horario_grid_item[] {

    const [horaInicio, minutoInicio] =programacion.hora_inicio.split(':').map(Number);
    const [horaFin, minutoFin] = programacion.hora_termino.split(':').map(Number);
    const inicio = horaInicio * 60 + minutoInicio;
    const fin = horaFin * 60 + minutoFin;
    const cupos = Number(programacion.cupos);
    const disponibles = Number(programacion.disponibles);

    if (cupos <= 0 || fin <= inicio) {
      return [];
    }

    const intervalo = (fin - inicio) / cupos;

    return Array.from({ length: cupos }, (_, index) => {

      const minutos = inicio + Math.floor(index * intervalo);
      const hora = String(Math.floor(minutos / 60) ).padStart(2, '0');
      const minuto = String( minutos % 60).padStart(2, '0');

      return {
        hora: `${hora}:${minuto}`,
        disponible: index >= cupos - disponibles
      };

    });

  }

  async onHorarioSeleccionado(horario: Horario_grid_item ): Promise<void> {

    const programacion = this.programacionSeleccionada();
    const paciente = this.pacienteSeleccionado();

    if (!programacion || !paciente || !horario.disponible) {
      return;
    }

    const confirmado = await this.alertDialog()?.open({
      tipo: 'confirm',
      diseno: 'centrado',
      variante: 'estandar',
      destacar_detalles: true,
      ancho: '400px',
      titulo: 'Reprogramar cita médica',
      mensaje: '¿Está seguro de reprogramar la cita médica?',
      icono: 'fa-regular fa-calendar-check',
      texto_confirmar: 'Sí, reprogramar',
      texto_cancelar: 'Cancelar',
      color_cancelar: 'danger',
      color_confirmar: 'primary',
      variante_confirmar: 'solid',
      variante_cancelar: 'outline',
      mostrar_cancelar: true,
      cerrar_fuera: false,
      cerrar_escape: false,
      detalles: [
        {
          etiqueta: 'MÉDICO',
          valor: programacion.nombre_medico
        },
        {
          etiqueta: 'FECHA',
          valor: programacion.fecha
        },
        {
          etiqueta: 'ACTIVIDAD MÉDICA',
          valor: programacion.actividad_medica
        },
        {
          etiqueta: 'HORA',
          valor: horario.hora
        }
      ]
    });

    if (!confirmado) {
      return;
    }

    // PENDIENTE: INTEGRACIÓN CON EL BACKEND

    // CERRAR LOS MODALES
    this.modalHorarios()?.cerrar();
    this.modalProgramacion()?.cerrar();

    // LIMPIAR LOS DATOS SELECCIONADOS
    this.horarios.set([]);
    this.programacionSeleccionada.set(null);
    this.pacienteSeleccionado.set(null);

    // MOSTRAR MENSAJE DE OPERACIÓN EXITOSA
    await this.alertDialog()?.open({
      tipo: 'success',
      diseno: 'centrado',
      variante: 'estandar',
      titulo: 'Reprogramación exitosa',
      mensaje: 'La cita médica fue reprogramada correctamente.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'Aceptar',
      color_confirmar: 'primary',
      variante_confirmar: 'solid',
      mostrar_cancelar: false,
      cerrar_fuera: false,
      cerrar_escape: false
    });

  }

}
