import {Component,computed,inject,OnInit,signal, viewChild} from '@angular/core';
import {FormBuilder,ReactiveFormsModule,Validators} from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { IpressService } from '../../../../services/admision/ipress.service';
import { UpssService } from '../../../../services/consultorios/upss.service';
import { EspecialidadService } from '../../../../services/consultorios/especialidad.service';
import { ProgramacionMedicosService } from '../../../../services/consultorios/programacion-medicos.service';
import { Especialidad } from '../../../../interfaces/consultorios/especialidad.interface';
import { ProgramacionMedicoMes,PublicacionProgramacionMedico,PublicacionProgramacionMedicoIpress} from '../../../../interfaces/consultorios/programacion-medicos.interface';
import { PersonalService } from '../../../../services/consultorios/personal.service';
import { ContadorRegistros } from '../../../../interfaces/contador-registros.interface';
import { AccionSeleccionMultiple } from '../../../../interfaces/acciones-seleccion-multiple.interface';
import { TableSelectionChange } from '../../../../interfaces/util.interface';
import { StatusCircleComponent } from '../../../../components/status-circle/status-circle.component';
import { ContadorRegistrosComponent } from '../../../../components/contador-registros/contador-registros.component';
import { AlertComponent } from '../../../../components/alert/alert.component';
import { AccionesSeleccionMultipleComponent } from '../../../../components/acciones-seleccion-multiple/acciones-seleccion-multiple.component';

@Component({
  selector: 'app-publicacion-programaciones-medicas-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,StatusCircleComponent,AlertDialogComponent,ContadorRegistrosComponent,AlertComponent,AccionesSeleccionMultipleComponent,
            CardGeneralComponent,
            SelectComponent,
            InputDateComponent,
            ButtonComponent,
            TableComponent,
            AlertDialogComponent
          ],
  templateUrl: './publicacion-programaciones-medicas-page.component.html',
  styleUrl: './publicacion-programaciones-medicas-page.component.scss'
})
export class PublicacionProgramacionesMedicasPageComponent implements OnInit {

  private readonly IPRESS_DEFAULT = 721;
  private readonly UPSS_DEFAULT = 3;

  // ==========================================
  // SERVICIOS
  // ==========================================

  private readonly fb = inject(FormBuilder);
  private readonly ipressService = inject(IpressService);
  private readonly upssService = inject(UpssService);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly personalService = inject(PersonalService);
  private readonly programacionMedicosService = inject(ProgramacionMedicosService);
  readonly alertaPublicacion =viewChild<AlertDialogComponent>('alertaPublicacion');

  // ==========================================
  // OPCIONES DE LOS FILTROS
  // ==========================================

  readonly ipressOpciones = signal<SelectOption[]>([]);
  readonly upssOpciones = signal<SelectOption[]>([]);
  readonly especialidades = signal<SelectOption[]>([]);
  readonly especialidadesData = signal<Especialidad[]>([]);
  readonly medicos = signal<SelectOption[]>([]);
  readonly estadosOpciones: SelectOption[] = [
    { value: 'todos', label: 'Todos' },
    { value: '1', label: 'Publicado' },
    { value: '0', label: 'Pendiente' }
  ];

  // ==========================================
  // ESTADOS DE CARGA
  // ==========================================

  readonly cargandoIpress = signal(false);
  readonly cargandoUpss = signal(false);
  readonly cargandoEspecialidades = signal(false);
  readonly cargandoMedicos = signal(false);
  readonly cargandoProgramaciones = signal(false);
  readonly consultaRealizada = signal(false);
  readonly procesandoPublicacion = signal(false);
  readonly errorConsulta = signal('');

  // ==========================================
  // CONTROL DE SOLICITUDES
  // ==========================================

  private solicitudUpss = 0;
  private solicitudEspecialidades = 0;
  private solicitudMedicos = 0;
  private solicitudProgramaciones = 0;

  // ==========================================
  // FECHAS
  // ==========================================

  readonly fechaMinimaTermino = signal('');
  readonly fechaMaximaTermino = signal('');

  // ==========================================
  // FORMULARIO
  // ==========================================

  readonly filtrosForm = this.fb.group({

    ipress: [{ value: null as number | null, disabled: true },Validators.required],
    upss: [{ value: null as number | null, disabled: true },Validators.required],
    especialidad: [{ value: null as number | null, disabled: true }, Validators.required],
    medico: [{ value: null as number | null, disabled: true },Validators.required],
    fecha_inicio: ['', Validators.required],
    fecha_termino: ['', Validators.required],
    estado: ['todos']

  });

  // ==========================================
  // PROGRAMACIONES
  // ==========================================

  readonly programaciones =signal<PublicacionProgramacionMedico[]>([]);
  readonly estadoSeleccionado = signal('todos');
  readonly programacionesFiltradas = computed(() => {

    const estado = this.estadoSeleccionado();

    if (estado === 'todos') {
      return this.programaciones();
    }

    return this.programaciones().filter(item => String(item.publicado) === estado
    );

  });

  // ==========================================
  // CONTADORES
  // ==========================================

    readonly totalProgramaciones = computed(() =>this.programaciones().length);
    readonly totalPublicadas = computed(() =>this.programaciones().filter(item => item.publicado === 1).length);
    readonly totalPendientes = computed(() =>this.programaciones().filter(item => item.publicado === 0).length );
    readonly contadoresPublicacion = computed<ContadorRegistros[]>(() => [
      {
        id: 'total',
        etiqueta: 'Total',
        valor: this.totalProgramaciones(),
        color: 'fap',
        icono: 'fa-regular fa-calendar-days'
      },
      {
        id: 'publicadas',
        etiqueta: 'Publicadas',
        valor: this.totalPublicadas(),
        color: 'success',
        indicador_circular: true
      },
      {
        id: 'pendientes',
        etiqueta: 'Pendientes',
        valor: this.totalPendientes(),
        color: 'warning',
        indicador_circular: true
      }
    ]);

 // ==========================================
  // SELECCIÓN DE PROGRAMACIONES
  // ==========================================

  readonly seleccionados = signal<number[]>([]);
  readonly programacionesSeleccionadas = computed(() => {

    const ids = new Set(this.seleccionados());

    return this.programacionesFiltradas().filter(
      item => ids.has(item.id)
    );

  });

  readonly totalSeleccionadas = computed(() =>this.programacionesSeleccionadas().length);
  readonly puedePublicar = computed(() => {

    const seleccionadas = this.programacionesSeleccionadas();

    return this.consultaRealizada() &&
      !this.procesandoPublicacion() &&
      !this.cargandoProgramaciones() &&
      seleccionadas.length > 0 &&
      seleccionadas.every(item => item.publicado === 0);

  });

  readonly puedeDespublicar = computed(() => {

    const seleccionadas = this.programacionesSeleccionadas();

    return this.consultaRealizada() &&
      !this.procesandoPublicacion() &&
      !this.cargandoProgramaciones() &&
      seleccionadas.length > 0 &&
      seleccionadas.every(item => item.publicado === 1);

  });

  readonly seleccionMixta = computed(() => {

    const seleccionadas = this.programacionesSeleccionadas();

    return seleccionadas.some(item => item.publicado === 0) &&
      seleccionadas.some(item => item.publicado === 1);

  });

  // ==========================================
  // ACCIONES DE SELECCIÓN MÚLTIPLE
  // ==========================================

  readonly accionesPublicacion = computed<AccionSeleccionMultiple[]>(() => [
    {
      id: 'publicar',
      label: 'Publicar',
      icon: 'fa-solid fa-circle-check',
      color: 'success',
      variant: 'outline',
      outlineHover: 'fill',
      disabled: !this.puedePublicar()
    },
    {
      id: 'despublicar',
      label: 'Despublicar',
      icon: 'fa-solid fa-eye-slash',
      color: 'warning',
      variant: 'outline',
      outlineHover: 'fill',
      disabled: !this.puedeDespublicar()
    }
  ]);

  // ==========================================
  // COLUMNAS
  // ==========================================

  readonly columnasProgramacion = [
    {
      key: 'fecha',
      label: 'FECHA',
      align: 'center' as const
    },
    {
      key: 'turno',
      label: 'TURNO',
      align: 'center' as const
    },
    {
      key: 'actividad_medica',
      label: 'ACTIVIDAD MÉDICA',
      align: 'center' as const
    },
    {
      key: 'ipress',
      label: 'IPRESS',
      align: 'center' as const
    },
    {
      key: 'horario',
      label: 'HORARIO',
      align: 'center' as const
    },
    {
      key: 'publicado',
      label: 'ESTADO',
      align: 'center' as const
    }
  ];

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor() {

    const controles = this.filtrosForm.controls;

    controles.ipress.valueChanges.subscribe(ipress => this.cambiarIpress(ipress));
    controles.upss.valueChanges.subscribe(upss => this.cambiarUpss(upss));
    controles.especialidad.valueChanges.subscribe(especialidad => this.cambiarEspecialidad(especialidad) );
    controles.medico.valueChanges.subscribe(() => this.limpiarResultados());
    controles.fecha_inicio.valueChanges.subscribe(fechaInicio => {

      this.limpiarResultados();

      if (!fechaInicio) {

        this.fechaMinimaTermino.set('');
        this.fechaMaximaTermino.set('');

        controles.fecha_termino.setValue('', {emitEvent: false});

        return;
      }

      const [anio, mes] = fechaInicio.split('-').map(Number);
      const ultimoDia = new Date(anio, mes, 0).getDate();
      const fechaTermino =`${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
      this.fechaMinimaTermino.set(fechaInicio);
      this.fechaMaximaTermino.set(fechaTermino);

      controles.fecha_termino.setValue(fechaTermino, {emitEvent: false});

    });

    controles.fecha_termino.valueChanges.subscribe(() => this.limpiarResultados());
    controles.estado.valueChanges.subscribe(estado => {

      this.estadoSeleccionado.set(String(estado ?? 'todos'));
      this.seleccionados.set([]);

    });

  }

  ngOnInit(): void {
    this.cargarIpress();
  }

  // ==========================================
  // CARGAR IPRESS
  // ==========================================
  cargarIpress(): void {

    const control = this.filtrosForm.controls.ipress;

    control.reset(null, { emitEvent: false });
    control.disable({ emitEvent: false });

    this.cambiarIpress(null);
    this.ipressOpciones.set([]);
    this.cargandoIpress.set(true);
    this.ipressService.list_actmed(true).subscribe({

      next: ({ data }) => {

        this.ipressOpciones.set( data.map(ipress => ({value: ipress.codigo_ipress,label: `${ipress.sigla} - ${ipress.nombre}` })) );
        this.cargandoIpress.set(false);

        if (data.length > 0) {

          control.enable({ emitEvent: false });
          const ipressDefault = data.find( item => item.codigo_ipress === this.IPRESS_DEFAULT);

          if (ipressDefault) {
            control.setValue(ipressDefault.codigo_ipress);
          }

        }

      },

      error: error => {

        console.error('Error al cargar IPRESS:', error);

        this.cargandoIpress.set(false);
        this.errorConsulta.set('No se pudieron cargar las IPRESS.');

      }

    });

  }

  // ==========================================
  // CAMBIAR IPRESS Y CARGAR UPSS
  // ==========================================

  cambiarIpress(ipress: number | null): void {

    const solicitudActual = ++this.solicitudUpss;
    const control = this.filtrosForm.controls.upss;

    control.reset(null, { emitEvent: false });
    control.disable({ emitEvent: false });

    this.upssOpciones.set([]);
    this.cargandoUpss.set(false);

    this.cambiarUpss(null);

    if (ipress == null) return;

    this.cargandoUpss.set(true);
    this.upssService.list_upss_by_ipress(ipress, true).subscribe({

      next: ({ data }) => {

        if (solicitudActual !== this.solicitudUpss) return;

        this.upssOpciones.set(
          data.map(upss => ({
            value: upss.codigo_ipress_upss,
            label: upss.nombre
          }))
        );

        this.cargandoUpss.set(false);

          if (data.length > 0) {

            control.enable({ emitEvent: false });

            if (ipress === this.IPRESS_DEFAULT) {

              const upssDefault = data.find(
                item => item.codigo_ipress_upss === this.UPSS_DEFAULT
              );

              if (upssDefault) {
                control.setValue(upssDefault.codigo_ipress_upss);
              }

            }

          }

      },

      error: error => {

        if (solicitudActual !== this.solicitudUpss) return;

        console.error('Error al cargar UPSS:', error);

        this.cargandoUpss.set(false);
        this.errorConsulta.set('No se pudieron cargar las UPSS.');

      }

    });

  }

  // ==========================================
  // CAMBIAR UPSS Y CARGAR ESPECIALIDADES
  // ==========================================

  cambiarUpss(upss: number | null): void {

    const solicitudActual = ++this.solicitudEspecialidades;
    const control = this.filtrosForm.controls.especialidad;
    const ipress = this.filtrosForm.controls.ipress.value;

    control.reset(null, { emitEvent: false });
    control.disable({ emitEvent: false });

    this.especialidades.set([]);
    this.especialidadesData.set([]);
    this.cargandoEspecialidades.set(false);

    this.cambiarEspecialidad(null);

    if (ipress == null || upss == null) return;

    this.cargandoEspecialidades.set(true);
    this.especialidadService.list_especialidad_by_ipress_upss(ipress, upss, true)
      .subscribe({

        next: ({ data }) => {

          if (
            solicitudActual !== this.solicitudEspecialidades
          ) return;

          this.especialidadesData.set(data);

          this.especialidades.set(
            data.map(especialidad => ({
              value: especialidad.codigo_especialidad,
              label: especialidad.nombre_especialidad
            }))
          );

          if (data.length > 0) {
            control.enable({ emitEvent: false });
          }

          this.cargandoEspecialidades.set(false);

        },

        error: error => {

          if (
            solicitudActual !== this.solicitudEspecialidades
          ) return;

          console.error('Error al cargar especialidades:', error);

          this.cargandoEspecialidades.set(false);
          this.errorConsulta.set('No se pudieron cargar las especialidades.');

        }

      });

  }

  // ==========================================
  // CAMBIAR ESPECIALIDAD Y CARGAR MÉDICOS
  // ==========================================

  cambiarEspecialidad(especialidad: number | null): void {

    const solicitudActual = ++this.solicitudMedicos;
    const control = this.filtrosForm.controls.medico;
    const ipress = this.filtrosForm.controls.ipress.value;

    control.reset(null, { emitEvent: false });
    control.disable({ emitEvent: false });

    this.medicos.set([]);
    this.cargandoMedicos.set(false);
    this.limpiarResultados();

    if (ipress == null || especialidad == null) return;

    this.cargandoMedicos.set(true);
    this.personalService.find_medico_by_especialidad_ipress(especialidad,ipress,true )
      .subscribe({

        next: ({ data }) => {

          if (solicitudActual !== this.solicitudMedicos) return;

          const medicos = data.map(medico => ({
            value: medico.codigo_persona,
            label: [
              medico.prefijo,
              medico.nombres,
              medico.apellido_paterno,
              medico.apellido_materno
            ].filter(Boolean).join(' ')
          }));

          medicos.sort((a, b) =>a.label.localeCompare(b.label, 'es', {sensitivity: 'base'}));

          this.medicos.set(medicos);

          if (medicos.length > 0) {
            control.enable({ emitEvent: false });
          }

          this.cargandoMedicos.set(false);

        },

        error: error => {

          if (solicitudActual !== this.solicitudMedicos) return;

          console.error('Error al cargar médicos:', error);

          this.cargandoMedicos.set(false);
          this.errorConsulta.set('No se pudieron cargar los médicos.');

        }

      });

  }

  // ==========================================
  // CONSULTAR PROGRAMACIONES
  // ==========================================

  consultar(): void {

    if (this.procesandoPublicacion()) return;

    this.limpiarResultados();

    if (this.filtrosForm.invalid) {

      this.filtrosForm.markAllAsTouched();
      this.errorConsulta.set('Complete los campos obligatorios.');

      return;
    }

    const filtros = this.filtrosForm.getRawValue();
    const especialidad = this.especialidadesData().find(item => item.codigo_especialidad === filtros.especialidad);

    if (
      filtros.ipress == null ||
      filtros.upss == null ||
      filtros.especialidad == null ||
      filtros.medico == null ||
      !especialidad?.codigo_upss_especialidad ||
      !filtros.fecha_inicio ||
      !filtros.fecha_termino
    ) {

      this.errorConsulta.set('Complete los datos de consulta.');

      return;
    }

    const fechaInicio = filtros.fecha_inicio;
    const fechaTermino = filtros.fecha_termino;

    if (fechaInicio > fechaTermino) {

      this.errorConsulta.set('La fecha término no puede ser anterior a la fecha inicio.');

      return;
    }

    if ( fechaInicio.substring(0, 7) !==fechaTermino.substring(0, 7) ) {

      this.errorConsulta.set('Las fechas deben pertenecer al mismo mes.');

      return;
    }

    const [anio, mes] = fechaInicio.split('-').map(Number);
    const solicitudActual = ++this.solicitudProgramaciones;

    this.cargandoProgramaciones.set(true);
    this.programacionMedicosService.list_prog_medico_by_mes_ipress(
        {
          ipress: filtros.ipress,
          persona: filtros.medico,
          upss_especialidad: especialidad.codigo_upss_especialidad,
          mes,
          anio
        },
        true
      )
      .subscribe({

        next: ({ data }) => {

          if (solicitudActual !== this.solicitudProgramaciones
          ) return;

          const registros = data.filter(item =>item.fecha >= fechaInicio &&item.fecha <= fechaTermino);
          this.programaciones.set(registros.map(item => this.adaptarProgramacion(item)));
          this.consultaRealizada.set(true);
          this.cargandoProgramaciones.set(false);

        },

        error: error => {

          if (solicitudActual !== this.solicitudProgramaciones) return;

          console.error('Error al consultar programaciones:', error);

          this.cargandoProgramaciones.set(false);
          this.errorConsulta.set(error?.data?.message ||'No se pudieron consultar las programaciones médicas.');

        }

      });

  }

 // ==========================================
  // CAMBIO DE SELECCIÓN DE LA TABLA
  // ==========================================

  onSeleccionChange(evento: TableSelectionChange<PublicacionProgramacionMedico>): void {

    if (
      this.procesandoPublicacion() ||
      this.cargandoProgramaciones()
    ) return;

    const idsSeleccionados = new Set(evento.selectedKeys.map(id => String(id)));
    const ids = this.programacionesFiltradas().filter(item => idsSeleccionados.has(String(item.id))) .map(item => item.id);
    this.seleccionados.set(ids);

  }

  // ==========================================
  // EJECUTAR ACCIÓN DE SELECCIÓN MÚLTIPLE
  // ==========================================

  onAccionPublicacion(accion: AccionSeleccionMultiple): void {

    switch (accion.id) {

      case 'publicar':
        void this.ejecutarPublicacion(true);
        break;

      case 'despublicar':
        void this.ejecutarPublicacion(false);
        break;

    }

  }
  // ==========================================
  // PUBLICAR / DESPUBLICAR
  // ==========================================

  async ejecutarPublicacion(publicar: boolean): Promise<void> {

    if (publicar? !this.puedePublicar(): !this.puedeDespublicar()
    ) return;

    const alerta = this.alertaPublicacion();
    const ipress = this.filtrosForm.controls.ipress.value;

    if (!alerta || ipress == null) return;

    const ids = this.programacionesSeleccionadas().map(item => item.id );
    const solicitudConsulta = this.solicitudProgramaciones;
    const datos: PublicacionProgramacionMedicoIpress = {ipress,programacion_medico: ids};
    const accion = publicar ? 'publicar' : 'despublicar';
    this.procesandoPublicacion.set(true);
    let operacionRealizada = false;

    try {

      const confirmado = await alerta.open({
        tipo: 'confirm',
        diseno: 'centrado',
        titulo: publicar ? 'Publicar programaciones médicas': 'Despublicar programaciones médicas',
        mensaje: `¿Está seguro de ${accion} las ${ids.length} programaciones seleccionadas?`,
        imagen: 'emblema_de_preguntas_medicas',
        texto_confirmar: publicar? 'Sí, publicar': 'Sí, despublicar',
        texto_cancelar: 'Cancelar',
        color_confirmar: publicar ? 'primary' : 'danger',
        color_cancelar: 'danger',
        mostrar_cancelar: true,
        cerrar_fuera: false,
        cerrar_escape: false
      });

      if (!confirmado) return;

      if (
        solicitudConsulta !== this.solicitudProgramaciones ||
        ipress !== this.filtrosForm.controls.ipress.value ||
        ids.length !== this.seleccionados().length ||
        !ids.every(id => this.seleccionados().includes(id))
      ) return;

      const peticion = publicar? this.programacionMedicosService.publish_prog_medico_by_group_ipress(datos, true): this.programacionMedicosService.unpublish_prog_medico_by_group_ipress(datos, true);
      const respuesta = await firstValueFrom(peticion);
      operacionRealizada = true;
      this.seleccionados.set([]);

      await alerta.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Operación realizada',
        mensaje: respuesta.message ||'Las programaciones se actualizaron correctamente.',
        imagen: 'icono_de_aceptacion',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false
      });

    } catch (error: any) {

      console.error('Error al actualizar publicación:', error);

      await alerta.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'No se pudo completar la operación',
        mensaje: error?.data?.message ||'Ocurrió un error al actualizar las programaciones.',
        imagen: 'icono_de_no_aceptacion',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false
      });

    } finally {

      this.procesandoPublicacion.set(false);

      if (operacionRealizada &&solicitudConsulta === this.solicitudProgramaciones)
      {
        this.consultar();
      }

    }

  }

  // ==========================================
  // LIMPIAR RESULTADOS
  // ==========================================

  private limpiarResultados(): void {

    ++this.solicitudProgramaciones;
    this.programaciones.set([]);
    this.seleccionados.set([]);
    this.consultaRealizada.set(false);
    this.cargandoProgramaciones.set(false);
    this.errorConsulta.set('');

  }

  // ==========================================
  // ADAPTAR RESPUESTA PARA LA TABLA
  // ==========================================

  private adaptarProgramacion(item: ProgramacionMedicoMes): PublicacionProgramacionMedico {

    return {

      id: item.codigo_programacion_medico,
      fecha: this.formatearFecha(item.fecha),
      turno: item.turno_descripcion?.replace(/^\d+\s*-\s*/, '').replace(/\s*\(\s*\d+\s*h\s*\)/gi, '').trim() ?? String(item.turno),
      actividad_medica:item.actividad_medica_descripcion ??String(item.actividad_medica_especialidad),
      ipress: item.ipress_ejecucion_sigla ??String(item.cod_ipress_ejecucion),
      horario:`${item.hora_inicio ?? '—'} - ${item.hora_fin ?? '—'}`,
      publicado: item.publicado

    };

  }

  private formatearFecha(fecha: string): string {

    if (!fecha) return '';

    const [anio, mes, dia] = fecha.split('-');

    return `${dia}/${mes}/${anio}`;

  }

}
