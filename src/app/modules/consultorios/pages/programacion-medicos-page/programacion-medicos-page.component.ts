
import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import { EspecialidadService } from '../../../../services/consultorios/especialidad.service';
import { PersonalService } from '../../../../services/consultorios/personal.service';
import { ModalProgramacionComponent } from '../../components/programacion-medicos-page/modal-programacion/modal-programacion.component';
import { ProgramacionMedicosService } from '../../../../services/consultorios/programacion-medicos.service';
import { ProgramacionMedicoMes, ProgramacionMedico} from '../../../../interfaces/consultorios/programacion-medicos.interface';
import { forkJoin, firstValueFrom, of, catchError } from 'rxjs';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { UpssService } from '../../../../services/consultorios/upss.service';
import { Upss } from '../../../../interfaces/consultorios/upss.interface';
import { Especialidad } from '../../../../interfaces/consultorios/especialidad.interface';
import { UtilService } from '../../../../services/util.service';


@Component({
  selector: 'app-programacion-medicos-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,CardGeneralComponent, SelectComponent,InputDateComponent,ButtonComponent, TableComponent, ModalProgramacionComponent,AlertDialogComponent,


          ],
  templateUrl: './programacion-medicos-page.component.html',
  styleUrl: './programacion-medicos-page.component.scss'
})
export class ProgramacionMedicosPage implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly personalService = inject(PersonalService);
  private readonly utilService = inject(UtilService);
  readonly modalProgramacionHijo = viewChild<ModalProgramacionComponent>('modalProgramacionHijo');
  readonly programaciones = signal<ProgramacionMedico[]>([]);
  readonly consultaRealizada = signal(false);
  readonly especialidades = signal<SelectOption[]>([]);
  readonly especialidadesData = signal<Especialidad[]>([]);
  readonly cargandoEspecialidades = signal(false);
  private readonly programacionMedicosService = inject(ProgramacionMedicosService);
  readonly alertaEliminacion =viewChild<AlertDialogComponent>('alertaEliminacion');
  readonly eliminandoProgramacion = signal(false);
  private readonly upssService = inject(UpssService);
  readonly unidadesProductoras = signal<Upss[]>([]);
  readonly upssSeleccionada = signal<Upss | null>(null);
  readonly cargandoUpss = signal(false);
  readonly upssOpciones = computed<SelectOption[]>(() =>this.unidadesProductoras().map(upss => ({value: upss.codigo_ipress_upss,label: upss.nombre })));
  private solicitudEspecialidades = 0;
  readonly cargandoProgramaciones = signal(false);
  private solicitudProgramaciones = 0;
  readonly medicos = signal<SelectOption[]>([]);
  readonly cargandoMedicos = signal(false);
  private solicitudMedicos = 0;
  readonly totalMinutosMes = signal<number | null>(null);
  readonly fechaMinimaTermino = signal('');
  readonly fechaMaximaTermino = signal('');
  readonly filtrosForm = this.fb.group({
    upss: [{ value: null as number | null, disabled: true }, Validators.required],
    especialidad: [{ value: null as number | null, disabled: true }, Validators.required],
    medico: [{ value: null as number | null, disabled: true }, Validators.required],
    fecha_inicio: ['', Validators.required],
    fecha_termino: ['', Validators.required]
  });

  constructor() {

    this.filtrosForm.controls.upss.valueChanges.subscribe(codigo_ipress_upss => this.cambiarUpss(codigo_ipress_upss));
    this.filtrosForm.controls.especialidad.valueChanges.subscribe(codigo_especialidad => this.cambiarEspecialidad(codigo_especialidad));
    this.filtrosForm.valueChanges.subscribe(() => { ++this.solicitudProgramaciones;

      this.consultaRealizada.set(false);
      this.programaciones.set([]);
      this.totalMinutosMes.set(null);
      this.cargandoProgramaciones.set(false);
    });

    this.filtrosForm.controls.fecha_inicio.valueChanges.subscribe(fechaInicio => {

      const controlFechaTermino = this.filtrosForm.controls.fecha_termino;

      if (!fechaInicio) {
        this.fechaMinimaTermino.set('');
        this.fechaMaximaTermino.set('');
        controlFechaTermino.setValue('');
        return;
      }

      const [anio, mes] = fechaInicio.split('-').map(Number);
      const ultimoDia = new Date(anio, mes, 0).getDate();
      const fechaTermino = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;

      this.fechaMinimaTermino.set(fechaInicio);
      this.fechaMaximaTermino.set(fechaTermino);
      controlFechaTermino.setValue(fechaTermino);
    });
  }

  ngOnInit(): void {
    this.cargarUpss();
  }

  cargarUpss(): void {

    const controlUpss = this.filtrosForm.controls.upss;
    controlUpss.disable({ emitEvent: false });
    controlUpss.reset(null, { emitEvent: false });
    this.cambiarUpss(null);
    this.unidadesProductoras.set([]);
    this.cargandoUpss.set(true);
    this.upssService.list_upss_for_programing(true).subscribe({

      next: ({ data }) => {

        const unidades = data.filter( upss => upss.codigo_ipress_upss > 0 );
        this.unidadesProductoras.set(unidades);
        this.cargandoUpss.set(false);

        if (!unidades.length) return;

        controlUpss.enable({ emitEvent: false });

      },

      error: (error) => {

        console.error('Error al cargar UPSS:', error);

        this.unidadesProductoras.set([]);
        this.cargandoUpss.set(false);
      }
    });
  }

  cargarEspecialidades(ipress_unidad_productora: number): void {

    const solicitudActual = ++this.solicitudEspecialidades;
    const controlEspecialidad =this.filtrosForm.controls.especialidad;
    this.cargandoEspecialidades.set(true);
    this.especialidadService.list_especialidad_by_enfermera(ipress_unidad_productora)
      .subscribe({

        next: ({ data }) => {

          if (solicitudActual !== this.solicitudEspecialidades) return;

          this.especialidadesData.set(data);
          this.especialidades.set(
            data.map(especialidad => ({
              value: especialidad.codigo_especialidad,
              label: especialidad.nombre_especialidad
            }))
          );

          if (data.length > 0) {
            controlEspecialidad.enable({ emitEvent: false });
          }

          this.cargandoEspecialidades.set(false);
        },

        error: (error) => {

          if (solicitudActual !== this.solicitudEspecialidades) return;

          console.error('Error al cargar especialidades:', error);

          this.especialidadesData.set([]);
          this.especialidades.set([]);
          this.cargandoEspecialidades.set(false);
        }
      });
  }

  cambiarUpss(codigo_ipress_upss: number | null): void {

    ++this.solicitudEspecialidades;
    ++this.solicitudProgramaciones;
    const controlEspecialidad = this.filtrosForm.controls.especialidad;
    controlEspecialidad.reset(null, { emitEvent: false });
    controlEspecialidad.disable({ emitEvent: false });
    this.especialidadesData.set([]);
    this.especialidades.set([]);
    this.cargandoEspecialidades.set(false);
    this.cambiarEspecialidad(null);
    this.programaciones.set([]);
    this.consultaRealizada.set(false);
    this.totalMinutosMes.set(null);
    this.cargandoProgramaciones.set(false);
    const upss = this.unidadesProductoras().find( item => item.codigo_ipress_upss === codigo_ipress_upss) ?? null;
    this.upssSeleccionada.set(upss);

    if (!upss) return;

    this.cargarEspecialidades(upss.codigo_ipress_upss);
  }

  cambiarEspecialidad(codigo_especialidad: number | null): void {

    const solicitud_actual = ++this.solicitudMedicos;
    const controlMedico = this.filtrosForm.controls.medico;
    controlMedico.reset(null, { emitEvent: false });
    controlMedico.disable({ emitEvent: false });

    this.medicos.set([]);
    this.cargandoMedicos.set(false);

    if (codigo_especialidad === null) return;

    this.cargandoMedicos.set(true);
    this.personalService.find_medico_by_especialidad(codigo_especialidad, true)
      .subscribe({

        next: ({ data }) => {

          if (solicitud_actual !== this.solicitudMedicos) return;

          // ORDENAR POR APELLIDOS Y NOMBRES

          const medicos_ordenados = [...data].sort((primero, segundo) => {

            const nombre_primero = [
              primero.apellido_paterno,
              primero.apellido_materno,
              primero.nombres
            ].filter(Boolean).join(' ').trim();

            const nombre_segundo = [
              segundo.apellido_paterno,
              segundo.apellido_materno,
              segundo.nombres
            ].filter(Boolean).join(' ').trim();

            return nombre_primero.localeCompare( nombre_segundo, 'es',{ sensitivity: 'base' });

          });

          // FORMATEAR MEDIANTE UTIL SERVICE

          this.medicos.set(
            medicos_ordenados.map(medico => ({
              value: medico.codigo_persona,
              label: this.utilService.format_full_name(
                medico.nombres,
                medico.apellido_paterno,
                medico.apellido_materno,
                medico.prefijo
              )
            }))
          );

          if (data.length > 0) {
            controlMedico.enable({ emitEvent: false });
          }

          this.cargandoMedicos.set(false);

        },

        error: (error) => {

          if (solicitud_actual !== this.solicitudMedicos) return;

          console.error('Error al cargar médicos:', error);

          this.medicos.set([]);
          this.cargandoMedicos.set(false);

        }

      });
  }

  consultar(): void {

    if (this.filtrosForm.invalid) {
      this.filtrosForm.markAllAsTouched();
      this.programaciones.set([]);
      this.consultaRealizada.set(false);
      this.totalMinutosMes.set(null);
      return;
    }

    const filtros = this.filtrosForm.getRawValue();
    const especialidad = this.obtenerEspecialidadSeleccionada();

    if (
      filtros.upss == null ||
      filtros.medico == null ||
      filtros.especialidad == null ||
      !especialidad?.codigo_upss_especialidad ||
      !filtros.fecha_inicio ||
      !filtros.fecha_termino ||
      filtros.fecha_inicio > filtros.fecha_termino
    ) {
      this.programaciones.set([]);
      this.consultaRealizada.set(false);
      this.totalMinutosMes.set(null);
      return;
    }

    const solicitudActual = ++this.solicitudProgramaciones;

    const fechaInicio = filtros.fecha_inicio;
    const fechaFin = filtros.fecha_termino;
    const medico = filtros.medico;
    const codigo_upss_especialidad =especialidad.codigo_upss_especialidad;
    const [anioInicio, mesInicio] =fechaInicio.split('-').map(Number);
    const [anioFin, mesFin] = fechaFin.split('-').map(Number);
    const consultas = [];

    let anio = anioInicio;
    let mes = mesInicio;

    // CONSULTAR PROGRAMACIONES DEL PERÍODO

    while ( anio < anioFin ||(anio === anioFin && mes <= mesFin)) {

      consultas.push(
        this.programacionMedicosService.list_prog_medico_by_mes(
          {
            persona: medico,
            upss_especialidad: codigo_upss_especialidad,
            mes,
            anio
          },
          true
        )
      );

      mes++;

      if (mes > 12) {
        mes = 1;
        anio++;
      }
    }

    // CONSULTAR HORAS ACUMULADAS DEL MES

    const consultaHoras =
      this.programacionMedicosService
        .find_cant_horas_prog_medico_by_periodo(
          {
            persona: medico,
            upss_especialidad: codigo_upss_especialidad,
            hor_mes: mesInicio,
            hor_anio: anioInicio
          },
          true
        ).pipe(
          catchError(error => {
            console.error(
              'Error al consultar horas programadas:',
              error
            );

            return of(null);
          })
        );

    // REINICIAR RESULTADOS

    this.cargandoProgramaciones.set(true);
    this.consultaRealizada.set(false);
    this.programaciones.set([]);
    this.totalMinutosMes.set(null);

    // EJECUTAR CONSULTAS EN PARALELO

    forkJoin({
      programaciones: forkJoin(consultas),
      horas: consultaHoras
    }).subscribe({

      next: ({ programaciones, horas }) => {

        if (
          solicitudActual !== this.solicitudProgramaciones
        ) return;

        const todosLosRegistros = programaciones.flatMap(respuesta => respuesta.data);
        const registros = todosLosRegistros.filter(item =>item.fecha >= fechaInicio && item.fecha <= fechaFin);
        this.programaciones.set(registros.map(item => this.adaptarProgramacion(item)));
        this.totalMinutosMes.set(horas?.data?.cant_minutos ?? null);
        this.consultaRealizada.set(true);
        this.cargandoProgramaciones.set(false);
      },

      error: (error) => {

        if (
          solicitudActual !== this.solicitudProgramaciones
        ) return;

        console.error(
          'Error al consultar programaciones:',
          error
        );

        this.programaciones.set([]);
        this.consultaRealizada.set(false);
        this.cargandoProgramaciones.set(false);
        this.totalMinutosMes.set(null);
      }
    });
  }

  obtenerNombreMedico(): string {
    const codigo_medico = this.filtrosForm.controls.medico.value;

    return this.medicos().find(medico => String(medico.value) === String(codigo_medico))?.label ?? '';
  }
  obtenerNombreUpss(): string {
    return this.upssSeleccionada()?.nombre ?? '';
  }

  obtenerNombreEspecialidad(): string {
    const codigo_especialidad =this.filtrosForm.controls.especialidad.value;

    return this.especialidades().find( especialidad => String(especialidad.value) === String(codigo_especialidad))?.label ?? '';
  }

 abrirModalProgramacion(): void {
    if (!this.consultaRealizada()) return;

    const filtros = this.filtrosForm.getRawValue();
    const especialidad = this.obtenerEspecialidadSeleccionada();

    if (
      filtros.upss == null ||
      filtros.especialidad == null ||
      filtros.medico == null ||
      especialidad?.codigo_upss_especialidad == null ||
      !filtros.fecha_inicio ||
      !filtros.fecha_termino
    ) return;

    this.modalProgramacionHijo()?.abrir({
      codigo_upss_especialidad: especialidad.codigo_upss_especialidad,
      nombre_upss: this.obtenerNombreUpss(),
      codigo_especialidad: filtros.especialidad,
      nombre_especialidad: this.obtenerNombreEspecialidad(),
      codigo_medico: filtros.medico,
      nombre_medico: this.obtenerNombreMedico(),
      fecha_inicio: filtros.fecha_inicio,
      fecha_termino: filtros.fecha_termino
    });
  }

  readonly columnasProgramacion = [
    {
      key: 'ipress',
      label: 'IPRESS',
      align: 'center' as const,
      badge: {
        clases: 'primary-fap',
        size: 'sm' as const
      }
    },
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
      key: 'hora_inicio',
      label: 'HORA INICIO',
      align: 'center' as const,
      icon: 'fa-regular fa-clock'
    },
    {
      key: 'hora_termino',
      label: 'HORA TÉRMINO',
      align: 'center' as const,
      icon: 'fa-regular fa-clock'
    },
    {
      key: 'reservados',
      label: 'RESERVADOS',
      align: 'center' as const,
      badge: {
        clases: 'primary',
        size: 'sm' as const
      }
    },
    {
      key: 'adicionales',
      label: 'ADICIONALES',
      align: 'center' as const,
      badge: {
        clases: 'warning',
        size: 'sm' as const
      }
    }
  ];
  readonly accionesProgramacion = [
    {
      id: 'eliminar',
      action: 'delete' as const,
      iconOnly: true,
      title: 'Eliminar programación',
      variant: 'outline' as const
    }
  ];


  async onAccionProgramacion(event: { action: string; row: ProgramacionMedico }): Promise<void> {

    if (event.action !== 'eliminar' || this.eliminandoProgramacion()) {
      return;
    }

    const programacion = event.row;
    const alerta = this.alertaEliminacion();

    if (!alerta) return;

    const confirmado = await alerta.open({
      tipo: 'confirm',
      diseno: 'centrado',
      titulo: 'Eliminar programación médica',
      mensaje: `¿Está seguro de eliminar la programación del ${programacion.fecha}, correspondiente al turno ${programacion.turno}?`,
       imagen: 'emblema_de_preguntas_medicas',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
      mostrar_cancelar: true,
      cerrar_fuera: false,
      cerrar_escape: false
    });

    if (!confirmado || this.eliminandoProgramacion()) return;

    this.eliminandoProgramacion.set(true);

    try {
      const respuesta = await firstValueFrom(
        this.programacionMedicosService.delete_prog_medico(
          programacion.id,
          true
        )
      );

      this.consultar();

      await alerta.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Programación eliminada',
        mensaje: respuesta.message || 'La programación médica se eliminó correctamente.',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_aceptacion'
      });

    } catch (error: any) {
      console.error('Error al eliminar programación médica:', error);

      const mensaje = error?.data?.message || 'No se pudo eliminar la programación médica. Inténtelo nuevamente.';

      await alerta.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'No se pudo eliminar',
        mensaje,
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_no_aceptacion'
      });

    } finally {
      this.eliminandoProgramacion.set(false);
    }
  }



  private adaptarProgramacion(item: ProgramacionMedicoMes): ProgramacionMedico {

    return {
      id: item.codigo_programacion_medico,
      fecha: this.formatearFecha(item.fecha),
      turno: item.turno_descripcion ?.replace(/^\d+\s*-\s*/, '').replace(/\s*\(\s*\d+\s*h\s*\)/gi, '') .trim() ?? String(item.turno),
      actividad_medica: item.actividad_medica_descripcion?? String(item.actividad_medica_especialidad),
      ipress: item.ipress_ejecucion_sigla?? String(item.cod_ipress_ejecucion),
      hora_inicio: item.hora_inicio ?? '',
      hora_termino: item.hora_fin ?? '',
      reservados:
        item.cant_reservado != null && item.cant_cupos != null
          ? `${item.cant_reservado}/${item.cant_cupos}`
          : '—',
      adicionales:
        item.cant_reservado_adi != null && item.canti_adi != null
          ? `${item.cant_reservado_adi}/${item.canti_adi}`
          : '—',
      disponibles:
        item.cant_cupos != null && item.cant_reservado != null
          ? Math.max(0, item.cant_cupos - item.cant_reservado)
          : '—'
    };
  }

  private formatearFecha(fecha: string): string {
    if (!fecha) return '';

    const [anio, mes, dia] = fecha.split('-');

    return `${dia}/${mes}/${anio}`;
  }

  totalHorasMes(): string {

    const minutos = this.totalMinutosMes();

    if (minutos === null) {
      return '—';
    }

    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;

    return `${horas} h ${minutosRestantes} min`;
  }

  mesConsulta(): string {
    const fechaInicio = this.filtrosForm.get('fecha_inicio')?.value;

    if (!fechaInicio) return '';

    const [anio, mes] = fechaInicio.split('-');

    const meses = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL',
      'MAYO', 'JUNIO', 'JULIO', 'AGOSTO',
      'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ];

    return `${meses[Number(mes) - 1]} ${anio}`;
  }

  private obtenerEspecialidadSeleccionada(): Especialidad | null {

    const codigo_especialidad =this.filtrosForm.controls.especialidad.value;

    return this.especialidadesData().find(
      especialidad => especialidad.codigo_especialidad === codigo_especialidad) ?? null;
  }
}
