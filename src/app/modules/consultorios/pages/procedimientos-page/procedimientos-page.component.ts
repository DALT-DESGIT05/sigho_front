import { Component, signal, computed, viewChild } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormBuilder, Validators } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { AutoCompleteComponent } from '../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { PatientSummaryComponent, PatientSummaryData } from '../../../../components/patient-summary/patient-summary.component';
import { Horario_grid_item } from '../../../../interfaces/citas/horario-grid.interface';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { InputTextComponent } from '../../../../components/input-text/input-text.component';
import { ModalProgramacionProcedimientosComponent, ProgramacionProcedimientos} from '../../components/procedimientos-page/modal-programacion-procedimientos/modal-programacion-procedimientos.component';
import { ModalHorariosProcedimientosComponent } from '../../components/procedimientos-page/modal-horarios-procedimientos/modal-horarios-procedimientos.component';

interface PacienteProcedimientos {
  codigo_paciente: number;
  historia_clinica: string;
  dni: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  celular: string;
  email: string;
}

@Component({
  selector: 'app-procedimientos-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            CardGeneralComponent,
            AutoCompleteComponent,
            ButtonComponent,
            PatientSummaryComponent,
            SelectComponent,
            ModalProgramacionProcedimientosComponent,
            ModalHorariosProcedimientosComponent,
            AlertDialogComponent,
            ModalComponent,
            InputTextComponent
          ],
  templateUrl: './procedimientos-page.component.html',
  styleUrl: './procedimientos-page.component.scss'
})
export class ProcedimientosPageComponent {

  // =========================================
  // CONTROLES Y SEÑALES
  // =========================================

  readonly pacienteControl =new FormControl<PacienteProcedimientos | null>(null);
  readonly pacienteSeleccionado =signal<PacienteProcedimientos | null>(null);
  readonly pacienteConsultado = signal<PacienteProcedimientos | null>(null);
  private readonly fb = new FormBuilder();
  readonly modalProgramacion =viewChild<ModalProgramacionProcedimientosComponent>('modalProgramacion');
  readonly modalHorarios = viewChild<ModalHorariosProcedimientosComponent>('modalHorarios');
  readonly programacionSeleccionada =signal<ProgramacionProcedimientos | null>(null);
  readonly horariosDisponibles = signal<Horario_grid_item[]>([]);
  readonly registrandoCita = signal(false);
  readonly horaCargando = signal('');
  readonly alertDialog = viewChild<AlertDialogComponent>('alertDialog');

  // =========================================
  // DATOS FICTICIOS
  // =========================================

  private readonly pacientesMock: PacienteProcedimientos[] = [
    {
      codigo_paciente: 1,
      historia_clinica: '100245',
      dni: '45678912',
      nombres: 'JUAN CARLOS',
      apellido_paterno: 'PEREZ',
      apellido_materno: 'GARCIA',
      celular: '987654321',
      email: 'juan.perez@example.com'
    },
    {
      codigo_paciente: 2,
      historia_clinica: '100246',
      dni: '47896521',
      nombres: 'MARIA ELENA',
      apellido_paterno: 'RAMIREZ',
      apellido_materno: 'LOPEZ',
      celular: '956123478',
      email: 'maria.ramirez@example.com'
    },
    {
      codigo_paciente: 3,
      historia_clinica: '100247',
      dni: '42589631',
      nombres: 'LUIS ALBERTO',
      apellido_paterno: 'FLORES',
      apellido_materno: 'TORRES',
      celular: '945789632',
      email: 'luis.flores@example.com'
    }
  ];

  // =========================================
  // BÚSQUEDA DE PACIENTES
  // =========================================

  readonly buscarPacientes = (texto: string ): Observable<readonly PacienteProcedimientos[]> => {

    const termino = this.normalizarTexto(texto);

    if (!termino) {
      return of([]);
    }

    const resultados = this.pacientesMock.filter(paciente => {

      const contenido = [
        paciente.historia_clinica,
        paciente.dni,
        paciente.nombres,
        paciente.apellido_paterno,
        paciente.apellido_materno,
        `${paciente.apellido_paterno} ${paciente.apellido_materno} ${paciente.nombres}`
      ].map(valor => this.normalizarTexto(valor));

      return contenido.some(valor => valor.includes(termino));
    });

    return of(resultados);
  };

  readonly mostrarPaciente = (paciente: PacienteProcedimientos): string => {

    return [
      paciente.apellido_paterno,
      paciente.apellido_materno,
      paciente.nombres ].join(' ') + ` - HC: ${paciente.historia_clinica} - DNI: ${paciente.dni}`;
  };

  seleccionarPaciente(paciente: PacienteProcedimientos): void {
    this.pacienteSeleccionado.set(paciente);
    this.pacienteConsultado.set(null);
  }

  limpiarPaciente(): void {
    this.pacienteSeleccionado.set(null);
    this.pacienteConsultado.set(null);
    this.pacienteControl.setValue(null, { emitEvent: false });
  }

  private normalizarTexto(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '') .toUpperCase() .trim();
  }

  consultarPaciente(): void {

    const paciente = this.pacienteSeleccionado();

    if (!paciente) return;

    this.pacienteConsultado.set(paciente);
  }

  // =========================================
  // CONSULTORIOS Y ACTIVIDADES MÉDICAS
  // =========================================

  readonly consultorios = signal<SelectOption[]>([
    { value: 1, label: 'MEDICINA GENERAL' },
    { value: 2, label: 'CARDIOLOGÍA' },
    { value: 3, label: 'TRAUMATOLOGÍA' },
    { value: 4, label: 'NEUROLOGÍA' }
  ]);

  readonly actividadesMedicas = signal<SelectOption[]>([
    { value: 1, label: 'PROCEDIMIENTO' },
    { value: 2, label: 'INTERVENCIÓN QUIRÚRGICA' }
  ]);

  readonly consultorioForm = this.fb.group({
    consultorio: [null as number | null, Validators.required],
    actividad_medica: [null as number | null, Validators.required]
  });

  consultarProgramacion(): void {

    const paciente = this.pacienteConsultado();

    if (!paciente) return;

    if (this.consultorioForm.invalid) {
      this.consultorioForm.markAllAsTouched();
      return;
    }

    this.modalProgramacion()?.abrir();
  }

  // =========================================
  // RESUMEN DEL PACIENTE
  // =========================================

  readonly datosPaciente = computed<PatientSummaryData | null>(() => {

    const paciente = this.pacienteConsultado();

    if (!paciente) return null;

    return {
      paciente: [paciente.apellido_paterno,paciente.apellido_materno,paciente.nombres].join(' '),
      historia: paciente.historia_clinica,
      dni: paciente.dni,
      edad: 74,
      sexo: 'M',
      grupo_sanguineo: 'O+',
      nombre_titular: 'TITULAR DE PRUEBA',

      // DATOS FICTICIOS
      situacion: 'EN RETIRO',
      condicion_especial: 'DISCAPACITADO',
      estado: 'ACTIVO',

      celular: paciente.celular,
      email: paciente.email,
      foto: null
    };
  });

  get nombreConsultorio(): string {

    const codigo = this.consultorioForm.controls.consultorio.value;
    return this.consultorios().find(item => item.value === codigo)?.label ?? '';
  }

  get nombreActividadMedica(): string {

    const codigo = this.consultorioForm.controls.actividad_medica.value;
    return this.actividadesMedicas().find( item => item.value === codigo)?.label ?? '';
  }

  // =========================================
  // PROGRAMACIÓN Y HORARIOS
  // =========================================

  private generarHorariosMock(
    programacion: ProgramacionProcedimientos
  ): Horario_grid_item[] {

    const horarios: Horario_grid_item[] = [];
    const [horas, minutos] =programacion.hora_inicio.split(':').map(Number);
    const inicio = horas * 60 + minutos;

    for (let i = 0; i < programacion.cupos; i++) {

      const totalMinutos = inicio + i * 20;
      const hora = Math.floor(totalMinutos / 60);
      const minuto = totalMinutos % 60;

      horarios.push({
        hora: `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`,
        disponible: !( programacion.id_programacion === 2 && (i === 0 || i === 5))});
    }

    return horarios;
  }

  abrirHorarios(programacion: ProgramacionProcedimientos): void {

    this.programacionSeleccionada.set(programacion);
    this.horariosDisponibles.set(this.generarHorariosMock(programacion));
    this.modalHorarios()?.abrir();
  }

  // =========================================
  // REGISTRAR CITA DE PROCEDIMIENTO
  // =========================================

  async registrarCitaProcedimiento( horario: Horario_grid_item ): Promise<void> {

    if (this.registrandoCita() || !horario.disponible) {
      return;
    }

    const programacion = this.programacionSeleccionada();

    if (!programacion) {
      return;
    }

    this.registrandoCita.set(true);
    this.horaCargando.set(horario.hora);

    // SIMULACIÓN:
    // Posteriormente se registrará mediante el backend.

    this.registrandoCita.set(false);
    this.horaCargando.set('');
    this.modalHorarios()?.cerrar();
    this.modalProgramacion()?.cerrar();

    await this.alertDialog()?.open({
      tipo: 'success',
      diseno: 'centrado',
      titulo: 'Cita de Procedimiento',
      mensaje: 'La cita de procedimiento fue registrada con éxito.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'OK',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      cerrar_fuera: false,
      cerrar_escape: false
    });
  }

  // =========================================
  // MODAL DE ACTUALIZACIÓN DE CONTACTO
  // =========================================

  readonly modalActualizarContacto =viewChild<ModalComponent>('modalActualizarContacto');
  readonly tipoContacto =signal<'celular' | 'correo'>('celular');
  readonly contactoControl = new FormControl('', { nonNullable: true,validators: [Validators.required] });
  readonly tituloModalContacto = computed(() => this.tipoContacto() === 'celular' ? 'Actualizar celular' : 'Actualizar correo electrónico');
  readonly iconoModalContacto = computed(() =>this.tipoContacto() === 'celular'? 'fa-solid fa-phone': 'fa-regular fa-envelope' );
  readonly labelContacto = computed(() =>this.tipoContacto() === 'celular'? 'Número de celular' : 'Correo electrónico');

  abrirModalContacto(tipo: 'celular' | 'correo'): void {

    const paciente = this.pacienteConsultado();

    if (!paciente) return;

    this.tipoContacto.set(tipo);

    if (tipo === 'celular') {

      this.contactoControl.setValidators([Validators.required, Validators.pattern(/^9[0-9]{8}$/)]);
      this.contactoControl.reset(paciente.celular);

    } else {

      this.contactoControl.setValidators([ Validators.required, Validators.email ]);
      this.contactoControl.reset(paciente.email);
    }

    this.contactoControl.updateValueAndValidity();
    this.modalActualizarContacto()?.open();
  }

  async actualizarContacto(): Promise<void> {

    const paciente = this.pacienteConsultado();

    if (!paciente) return;

    if (this.contactoControl.invalid) {this.contactoControl.markAsTouched();
      return;
    }

    const valor = this.contactoControl.value.trim();

    // SIMULACIÓN:
    // Posteriormente se actualizará mediante el backend.

    const pacienteActualizado: PacienteProcedimientos = { ...paciente,...(this.tipoContacto() === 'celular' ? { celular: valor } : { email: valor }) };

    // ACTUALIZAR DATOS FICTICIOS

    const indice = this.pacientesMock.findIndex(item => item.codigo_paciente === paciente.codigo_paciente);

    if (indice !== -1) {
      this.pacientesMock[indice] = pacienteActualizado;
    }

    // ACTUALIZAR SEÑALES

    this.pacienteConsultado.set(pacienteActualizado);
    this.pacienteSeleccionado.set(pacienteActualizado);
    this.pacienteControl.setValue( pacienteActualizado, { emitEvent: false });
    this.modalActualizarContacto()?.close();

    await this.alertDialog()?.open({
      tipo: 'success',
      diseno: 'centrado',
      titulo: 'Actualización exitosa',
      mensaje: this.tipoContacto() === 'celular'? 'El número de celular se actualizó correctamente.' : 'El correo electrónico se actualizó correctamente.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'OK',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      cerrar_fuera: false,
      cerrar_escape: false
    });
  }
}
