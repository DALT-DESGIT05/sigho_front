
import { Component, signal,computed, viewChild, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { catchError, firstValueFrom, map, Observable, of } from 'rxjs';

import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { AutoCompleteComponent } from '../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { PatientSummaryComponent,PatientSummaryData } from '../../../../components/patient-summary/patient-summary.component';
import { ModalProgramacionAdicionalComponent, ProgramacionAdicional } from '../../components/adicional-page/modal-programacion-adicional/modal-programacion-adicional.component';
import { ModalHorariosAdicionalComponent } from '../../components/adicional-page/modal-horarios-adicional/modal-horarios-adicional.component';
import { Horario_grid_item } from '../../../../interfaces/citas/horario-grid.interface';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { ContactoActualizado, ModalActualizarContactoComponent, TipoContacto,} from '../../../../components/modal-actualizar-contacto/modal-actualizar-contacto.component';
import { PacienteService } from '../../../../services/pacientes/paciente.service';
import { FiltrosPaciente, PacienteFicha, PacienteListado } from '../../../../interfaces/pacientes/paciente.interface';
import { UtilService } from '../../../../services/util.service';
import { UpssService } from '../../../../services/consultorios/upss.service';
import { EspecialidadService } from '../../../../services/consultorios/especialidad.service';
import { Upss } from '../../../../interfaces/consultorios/upss.interface';
import { Especialidad } from '../../../../interfaces/consultorios/especialidad.interface';
import { ActividadMedicaService } from '../../../../services/consultorios/actividad-medica.service';
import { ActividadMedicaConsultaExterna } from '../../../../interfaces/consultorios/actividad-medica.interface';
import { ProgramacionMedicosService } from '../../../../services/consultorios/programacion-medicos.service';
import { ProgramacionMedicoDia } from '../../../../interfaces/consultorios/programacion-medicos.interface';
import { StoreCita } from '../../../../interfaces/citas/cita.inteface';
import { CitaService } from '../../../../services/citas/cita.service';


@Component({
  selector: 'app-adicional-page',
  standalone: true,
  imports: [
    ReactiveFormsModule, CardGeneralComponent, AutoCompleteComponent, ButtonComponent, PatientSummaryComponent, SelectComponent, ModalProgramacionAdicionalComponent,
    ModalHorariosAdicionalComponent, AlertDialogComponent,
    ModalActualizarContactoComponent
],
  templateUrl: './adicional-page.component.html',
  styleUrl: './adicional-page.component.scss'
})


export class AdicionalPageComponent implements OnInit {



  readonly pacienteControl = new FormControl<PacienteListado | null>(null);
  readonly pacienteSeleccionado = signal<PacienteListado | null>(null);
  readonly pacienteConsultado = signal<PacienteFicha | null>(null);
  private readonly fb = new FormBuilder();
  readonly modalProgramacion = viewChild<ModalProgramacionAdicionalComponent>('modalProgramacion');
  readonly modalHorarios =viewChild<ModalHorariosAdicionalComponent>('modalHorarios');
  readonly programacionSeleccionada =signal<ProgramacionAdicional | null>(null);
  readonly horariosDisponibles =signal<Horario_grid_item[]>([]);
  readonly registrandoCita = signal(false);
  readonly horaCargando = signal('');
  readonly alertDialog = viewChild<AlertDialogComponent>('alertDialog');
  private readonly pacienteService = inject(PacienteService);
  private readonly utilService = inject(UtilService);
  private readonly upssService = inject(UpssService);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly actividadMedicaService = inject(ActividadMedicaService);
  private readonly programacionMedicosService = inject(ProgramacionMedicosService);
  readonly programacionesData = signal<ProgramacionMedicoDia[]>([]);
  readonly cargandoProgramaciones = signal(false);
  private readonly citaService = inject(CitaService);


  ngOnInit(): void {
    this.cargarConsultorios();
    this.cargarActividadesMedicas();
  }

  private async cargarConsultorios(): Promise<void> {

    const controlConsultorio = this.consultorioForm.controls.consultorio;
    controlConsultorio.reset(null, { emitEvent: false });
    controlConsultorio.disable({ emitEvent: false });
    this.upssSeleccionada.set(null);
    this.especialidadesData.set([]);
    this.cargandoConsultorios.set(true);

    try {

      const { data: unidades } = await firstValueFrom(this.upssService.list_upss_for_programing(true));
      const upss = unidades.find( item => item.codigo_interno === 'UPSS-3' &&item.codigo_ipress_upss > 0 );

      if (!upss) {
        this.utilService.mostrar_error('No se encontró la UPSS de Consulta Externa.' );
        return;
      }

      this.upssSeleccionada.set(upss);

      // OBTENER ESPECIALIDADES ASIGNADAS A LA ENFERMERA

      const { data: especialidades } = await firstValueFrom(
        this.especialidadService.list_especialidad_by_enfermera(upss.codigo_ipress_upss,true)
      );

      this.especialidadesData.set(especialidades ?? []);

      if (this.especialidadesData().length > 0) {
        controlConsultorio.enable({ emitEvent: false });
      }

    } catch (error) {

      console.error('Error al cargar consultorios:', error);

      this.especialidadesData.set([]);
      this.utilService.mostrar_error('No se pudieron cargar los consultorios asignados.');

    } finally {
      this.cargandoConsultorios.set(false);
    }
  }

  readonly buscarPacientes = (texto: string ): Observable<readonly PacienteListado[]> => {

    const termino = texto.trim();

    if (!termino) {
      return of([]);
    }

    const filtros = this.obtenerFiltrosPaciente(termino);

    return this.pacienteService.list_pacientes(filtros, false).pipe(
      map(({ data }) => data ?? []),
      catchError(() => of([]))
    );
  };

  readonly mostrarPaciente = (paciente: PacienteListado): string => {

    const nombre_completo = [
      paciente.apellido_paterno,
      paciente.apellido_materno,
      paciente.nombres
    ].filter(Boolean).join(' ');

    return `${nombre_completo} - DOC: ${paciente.numero_documento ?? '—'}`;
  };

  seleccionarPaciente(paciente: PacienteListado): void {
    this.pacienteSeleccionado.set(paciente);
    this.pacienteConsultado.set(null);
  }

  limpiarPaciente(): void {
    this.pacienteSeleccionado.set(null);
    this.pacienteConsultado.set(null);
    this.pacienteControl.setValue(null, { emitEvent: false });
  }

  async consultarPaciente(): Promise<void> {
    const paciente = this.pacienteSeleccionado();

    if (!paciente) return;

    this.pacienteConsultado.set(null);

    try {
      const { data } = await firstValueFrom(
        this.pacienteService.find_ficha_paciente(paciente.codigo_persona, true)
      );

      if (
        this.pacienteSeleccionado()?.codigo_persona !== paciente.codigo_persona
      ) return;

      this.pacienteConsultado.set(data ?? null);

    } catch (error) {
      console.error('Error al consultar la ficha del paciente:', error);

      await this.alertDialog()?.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'Consulta de paciente',
        mensaje: 'No se pudo consultar la información del paciente.',
        texto_confirmar: 'OK',
        color_confirmar: 'primary',
        mostrar_cancelar: false
      });
    }
  }


  readonly upssSeleccionada = signal<Upss | null>(null);
  readonly especialidadesData = signal<Especialidad[]>([]);
  readonly cargandoConsultorios = signal(false);
  readonly consultorios = computed<SelectOption[]>(() =>
    this.especialidadesData().map(especialidad => ({
      value: especialidad.codigo_especialidad,
      label: especialidad.nombre_especialidad}))
  );

  readonly actividadesMedicasData = signal<ActividadMedicaConsultaExterna[]>([]);
  readonly cargandoActividadesMedicas = signal(false);

  readonly actividadesMedicas = computed<SelectOption[]>(() =>
    this.actividadesMedicasData().map(actividad => ({
      value: actividad.codigo_actividad_medica,
      label: actividad.nombre_actividad_medica
    }))
  );

  readonly consultorioForm = this.fb.group({
    consultorio: [null as number | null, Validators.required],
    actividad_medica: [null as number | null, Validators.required]
  });

  async consultarProgramacion(): Promise<void> {

    const paciente = this.pacienteConsultado();

    if ( !paciente || this.cargandoProgramaciones() || this.cargandoConsultorios() || this.cargandoActividadesMedicas()) {
      return;
    }

    const { consultorio, actividad_medica } =this.consultorioForm.getRawValue();

    if ( this.consultorioForm.invalid ||!consultorio ||!actividad_medica ) {
      this.consultorioForm.markAllAsTouched();
      return;
    }

    this.programacionesData.set([]);
    this.programacionSeleccionada.set(null);
    this.horariosDisponibles.set([]);
    this.cargandoProgramaciones.set(true);

    try {

      const { data } = await firstValueFrom(
        this.programacionMedicosService.list_prog_dia_by_ipress_especialidad(consultorio, true));

      if (
        this.pacienteConsultado()?.codigo_persona !== paciente.codigo_persona ||
        this.consultorioForm.controls.consultorio.value !== consultorio ||
        this.consultorioForm.controls.actividad_medica.value !== actividad_medica
      ) {
        return;
      }

      this.programacionesData.set(data ?? []);
      this.modalProgramacion()?.abrir();

    } catch (error) {

      console.error('Error al consultar programaciones médicas:', error);

      this.programacionesData.set([]);
      this.utilService.mostrar_error('No se pudieron consultar las programaciones médicas.');

    } finally {

      this.cargandoProgramaciones.set(false);

    }
  }
  datosPaciente = computed(() => {
    const paciente = this.pacienteConsultado();

    if (!paciente) return null;

    const prefijo = paciente.grado?.trim()|| (paciente.sexo_codigo === 'M' ? 'SR.' :paciente.sexo_codigo === 'F' ? 'SRA.' : '');
    const nombreCompleto = this.utilService.format_full_name(paciente.nombres,paciente.apellido_paterno,paciente.apellido_materno,prefijo );
    const nombreTitular = this.utilService.format_full_name( paciente.titular_nombres, paciente.titular_apellido_paterno,paciente.titular_apellido_materno,paciente.titular_cod_grado);
    const historia = paciente.nsa && paciente.codigo_parentesco? `${paciente.nsa}${paciente.codigo_parentesco}` : null;

    return {
      paciente: nombreCompleto,
      dni: paciente.numero_documento,
      edad: paciente.edad,
      sexo: paciente.sexo,
      historia: historia,
      es_titular: paciente.es_titular === true,
      parentesco: paciente.parentesco,
      titular: paciente.es_titular === true ? null : nombreTitular || null,
      telefono: paciente.telefono,
      email: paciente.correo,
      estado: paciente.situacion,
      situacion: paciente.situacion,
      forma_pago: paciente.forma_pago,
      tipo_asegurado: paciente.tipo_persona,
      unidad: paciente.unidad,
      condicion_especial: paciente.indicador_discapacitado === true  ? 'DISCAPACITADO' : null,
      foto: null
    };
  });

  get nombreConsultorio(): string {
    const codigo = this.consultorioForm.controls.consultorio.value;
    return this.consultorios().find(item => item.value === codigo)?.label ?? '';
  }

  get nombreActividadMedica(): string {
    const codigo = this.consultorioForm.controls.actividad_medica.value;
    return this.actividadesMedicas().find(item => item.value === codigo)?.label ?? '';
  }

  private convertirHoraAMinutos(hora: string): number {
    const [horas, minutos] = hora.split(':').map(Number);

    return horas * 60 + minutos;
  }

  private convertirMinutosAHora(totalMinutos: number): string {
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;

    return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
  }

  private generarHorariosAdicionales(programacion: ProgramacionMedicoDia): Horario_grid_item[] {

    const intervalo = programacion.intervalo ?? 0;
    const cupos = programacion.cantidad_cupos_adicionales ?? 0;
    const reservados = programacion.cantidad_adicionales_reservados ?? 0;

    if ( intervalo < 2 || cupos <= 0 ||!programacion.hora_inicio ||!programacion.hora_fin) {
      return [];
    }

    const inicio = this.convertirHoraAMinutos(programacion.hora_inicio);
    const fin = this.convertirHoraAMinutos(programacion.hora_fin);
    const mitadIntervalo = Math.floor(intervalo / 2);
    const horasOcupadas = new Set(programacion.atenciones .filter(atencion => !!atencion.hora_cita).map(atencion => atencion.hora_cita!.substring(0, 5)));
    const horarios: Horario_grid_item[] = [];

    for (let minuto = inicio; minuto + intervalo <= fin;minuto += intervalo) {
      const hora = this.convertirMinutosAHora( minuto + mitadIntervalo );

      horarios.push({hora,disponible: reservados < cupos && !horasOcupadas.has(hora) });
    }

    return horarios;
  }

  abrirHorarios(programacion: ProgramacionAdicional): void {

    const programacionReal = this.programacionesData().find(item =>item.codigo_programacion_medico === programacion.id_programacion);

    if (!programacionReal) {
      this.utilService.mostrar_error('No se encontró la programación médica.');
      return;
    }

    this.programacionSeleccionada.set(programacion);
    this.horariosDisponibles.set(this.generarHorariosAdicionales(programacionReal));
    this.modalHorarios()?.abrir();
  }

  async registrarCitaAdicional(horario: Horario_grid_item): Promise<void> {

    if (this.registrandoCita() || !horario.disponible) {
      return;
    }

    const paciente = this.pacienteConsultado();
    const programacion = this.programacionSeleccionada();

    if (!paciente || !programacion) {
      return;
    }

    const datos: StoreCita = {
      persona: paciente.codigo_persona,
      programacion_personal: programacion.id_programacion,
      hora_cita: horario.hora
    };

    this.registrandoCita.set(true);
    this.horaCargando.set(horario.hora);

    try {

      const { data } = await firstValueFrom(
        this.citaService.store_cita_adicional(datos, true)
      );

      this.modalHorarios()?.cerrar();
      this.modalProgramacion()?.cerrar();

      this.programacionesData.set([]);
      this.programacionSeleccionada.set(null);
      this.horariosDisponibles.set([]);

      await this.alertDialog()?.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Citas Adicionales',
        mensaje: 'La cita adicional fue registrada con éxito.',
        imagen: 'icono_de_aceptacion',
        texto_confirmar: 'OK',
        color_confirmar: 'primary',
        mostrar_cancelar: false,
        cerrar_fuera: false,
        cerrar_escape: false
      });

      console.log('Código de cita adicional:', data);

    } catch (error) {

      console.error('Error al registrar cita adicional:', error);

      this.utilService.mostrar_error(
        'No se pudo registrar la cita adicional.'
      );

    } finally {

      this.registrandoCita.set(false);
      this.horaCargando.set('');

    }
  }

  // MODAL DE ACTUALIZACIÓN DE CONTACTO
  private readonly modal_contacto = viewChild.required(ModalActualizarContactoComponent);

  abrirModalContacto(tipo: TipoContacto): void {
    const paciente = this.pacienteConsultado();

    if (!paciente) return;

    const valor_actual = tipo === 'celular'? paciente.telefono: paciente.correo;
    this.modal_contacto().abrir( tipo, paciente.codigo_persona, valor_actual,paciente.telefono, paciente.correo);
  }

  actualizarContacto(datos: ContactoActualizado): void {
    const paciente = this.pacienteConsultado();

    if (!paciente || paciente.codigo_persona !== datos.persona_id) {
      return;
    }

    this.pacienteConsultado.update(actual => {
      if (!actual) return null;

      return {...actual, ...(datos.tipo === 'celular'? { telefono: datos.valor } : { correo: datos.valor })};
    });
  }

  private obtenerFiltrosPaciente(texto: string): FiltrosPaciente {
    const termino = texto.trim().toUpperCase();

    if (/^\d{8}$/.test(termino)) {
      return {nro_documento: termino };
    }

    if (/\d/.test(termino)) {
      return {nsa_parentesco: termino};
    }

    return {
      nombres: termino
    };
  }

  private async cargarActividadesMedicas(): Promise<void> {

    const controlActividad = this.consultorioForm.controls.actividad_medica;
    controlActividad.reset(null, { emitEvent: false });
    controlActividad.disable({ emitEvent: false });
    this.actividadesMedicasData.set([]);
    this.cargandoActividadesMedicas.set(true);

    try {

      const { data } = await firstValueFrom( this.actividadMedicaService.list_actmed_for_consulta_externa(true));
      this.actividadesMedicasData.set(data ?? []);

      if (this.actividadesMedicasData().length > 0) {
        controlActividad.enable({ emitEvent: false });
      }

    } catch (error) {

      console.error('Error al cargar actividades médicas:', error);

      this.actividadesMedicasData.set([]);
      this.utilService.mostrar_error('No se pudieron cargar las actividades médicas.');

    } finally {

      this.cargandoActividadesMedicas.set(false);

    }
  }
}
