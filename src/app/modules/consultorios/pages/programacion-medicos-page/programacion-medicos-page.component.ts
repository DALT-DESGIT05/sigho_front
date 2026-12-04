
import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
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
import { ProgramacionMedicoMes, StoreProgramacionMedico,FiltrosProgramacionMedicoMes,ProgramacionMedico, } from '../../../../interfaces/consultorios/programacion-medicos.interface';
import { forkJoin, firstValueFrom } from 'rxjs';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { BadgeComponent } from '../../../../components/badge/badge.component';
import { UpssService } from '../../../../services/consultorios/upss.service';
import { Upss } from '../../../../interfaces/consultorios/upss.interface';
import { Especialidad } from '../../../../interfaces/consultorios/especialidad.interface';


@Component({
  selector: 'app-programacion-medicos-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,CardGeneralComponent, SelectComponent,InputDateComponent,ButtonComponent, TableComponent, ModalProgramacionComponent,AlertDialogComponent,
            BadgeComponent

          ],
  templateUrl: './programacion-medicos-page.component.html',
  styleUrl: './programacion-medicos-page.component.scss'
})
export class ProgramacionMedicosPage implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly personalService = inject(PersonalService);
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



  readonly cargandoProgramaciones = signal(false);
  private solicitudProgramaciones = 0;
  readonly medicos = signal<SelectOption[]>([]);
  readonly cargandoMedicos = signal(false);
  private solicitudMedicos = 0;
  readonly totalMinutosMes = signal(0);
  readonly fechaMinimaTermino = signal('');
  readonly fechaMaximaTermino = signal('');


  readonly filtrosForm = this.fb.group({
    especialidad: [null as number | null, Validators.required],
    medico: [{ value: null as number | null, disabled: true },Validators.required],
    fecha_inicio: ['', Validators.required],
    fecha_termino: ['', Validators.required]
  });

  constructor() {
    this.filtrosForm.controls.especialidad.valueChanges.subscribe(codigo_especialidad => this.cambiarEspecialidad(codigo_especialidad) );
    this.filtrosForm.valueChanges.subscribe(() => {this.consultaRealizada.set(false);this.programaciones.set([]);this.totalMinutosMes.set(0);});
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
    this.cargandoUpss.set(true);
    this.upssService.list_upss_for_programing(true).subscribe({
      next: ({ data }) => {
        this.unidadesProductoras.set(data);
        const upss = data.find(item => item.sigla === 'CEXT') ?? null;
        this.upssSeleccionada.set(upss);
        this.cargandoUpss.set(false);

        if (!upss) {
          this.especialidadesData.set([]); // NUEVO
          this.especialidades.set([]);
          console.warn('La IPRESS no tiene configurada Consulta Externa.');
          return;
        }

        if (!upss.codigo_ipress_upss) {
          this.especialidadesData.set([]); // NUEVO
          this.especialidades.set([]);
          console.warn('No se encontró el identificador de IPRESS-UPSS.');
          return;
        }

        this.cargarEspecialidades(upss.codigo_ipress_upss);
      },
      error: (error) => {
        console.error('Error al cargar UPSS:', error);

        this.unidadesProductoras.set([]);
        this.upssSeleccionada.set(null);
        this.especialidadesData.set([]); // NUEVO
        this.especialidades.set([]);
        this.cargandoUpss.set(false);
      }
    });
  }

  cargarEspecialidades(ipress_unidad_productora: number): void {
    this.cargandoEspecialidades.set(true);

    this.especialidadService.list_especialidad_by_enfermera(ipress_unidad_productora)
      .subscribe({
        next: ({ data }) => {

          this.especialidadesData.set(data);
          this.especialidades.set(
            data.map(especialidad => ({
              value: especialidad.codigo_especialidad,
              label: especialidad.nombre_especialidad
            }))
          );

          this.cargandoEspecialidades.set(false);
        },
        error: (error) => {
          console.error('Error al cargar especialidades:', error);

          this.especialidadesData.set([]);
          this.especialidades.set([]);
          this.cargandoEspecialidades.set(false);
        }
      });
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

        const medicos_ordenados = [...data].sort((primero, segundo) => {
          const nombre_primero = [primero.nombres, primero.apellido_paterno, primero.apellido_materno].filter(Boolean).join(' ').trim();
          const nombre_segundo = [segundo.nombres, segundo.apellido_paterno, segundo.apellido_materno].filter(Boolean).join(' ').trim();

          return nombre_primero.localeCompare(nombre_segundo, 'es', { sensitivity: 'base' });
        });

        this.medicos.set(medicos_ordenados.map(medico => ({
            value: medico.codigo_persona,
            label: [medico.prefijo,medico.nombres, medico.apellido_paterno, medico.apellido_materno].filter(Boolean).join(' ')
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
      return;
    }

    const filtros = this.filtrosForm.getRawValue();

    if (
      filtros.medico == null ||
      filtros.especialidad == null ||
      !filtros.fecha_inicio ||
      !filtros.fecha_termino ||
      filtros.fecha_inicio > filtros.fecha_termino
    ) {
      this.programaciones.set([]);
      this.consultaRealizada.set(false);
      return;
    }

    const solicitudActual = ++this.solicitudProgramaciones;
    const fechaInicio = filtros.fecha_inicio;
    const fechaFin = filtros.fecha_termino;
    const medico = filtros.medico;
    const [anioInicio, mesInicio] = fechaInicio.split('-').map(Number);
    const [anioFin, mesFin] = fechaFin.split('-').map(Number);
    const consultas = []; let anio = anioInicio;let mes = mesInicio;

    while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
      consultas.push(
        this.programacionMedicosService.list_prog_medico_by_mes(
          {
            persona: medico,
            especialidad: filtros.especialidad,
            mes,
            anio
          },
          true
        )
      );
      mes++;

      if (mes > 12) { mes = 1; anio++;}
    }

    this.cargandoProgramaciones.set(true);
    this.consultaRealizada.set(false);
    this.programaciones.set([]);

    forkJoin(consultas).subscribe({
      next: (respuestas) => {
        if (solicitudActual !== this.solicitudProgramaciones) return;

        const todosLosRegistros = respuestas.flatMap(respuesta => respuesta.data );

        // Consolidado del mes correspondiente a la fecha inicial
        const minutosMes = todosLosRegistros
          .filter(item => item.fecha.startsWith(`${anioInicio}-${String(mesInicio).padStart(2, '0')}`))
          .reduce( (total, item) =>total + Number(item.cant_cupos) * Number(item.intervalo),0);

        this.totalMinutosMes.set(minutosMes);

        // La tabla sigue respetando el rango de fechas
        const registros = todosLosRegistros.filter(item => item.fecha >= fechaInicio && item.fecha <= fechaFin);

        this.programaciones.set( registros.map(item => this.adaptarProgramacion(item)));
        this.consultaRealizada.set(true);
        this.cargandoProgramaciones.set(false);
      },
      error: (error) => {
        if (solicitudActual !== this.solicitudProgramaciones) return;

        console.error('Error al consultar programaciones:', error);
        this.programaciones.set([]);
        this.consultaRealizada.set(false);
        this.cargandoProgramaciones.set(false);
      }
    });
  }

  obtenerNombreMedico(): string {
    const codigo_medico = this.filtrosForm.controls.medico.value;

    return this.medicos().find(medico => String(medico.value) === String(codigo_medico))?.label ?? '';
  }

  obtenerNombreEspecialidad(): string {
    const codigo_especialidad =this.filtrosForm.controls.especialidad.value;

    return this.especialidades().find( especialidad => String(especialidad.value) === String(codigo_especialidad))?.label ?? '';
  }

  abrirModalProgramacion(): void {
    if (!this.consultaRealizada()) return;

    const filtros = this.filtrosForm.getRawValue();

    if (
      filtros.especialidad === null ||
      filtros.medico === null ||
      !filtros.fecha_inicio ||
      !filtros.fecha_termino
    ) return;

    this.modalProgramacionHijo()?.abrir({
      codigo_especialidad: filtros.especialidad,
      nombre_especialidad: this.obtenerNombreEspecialidad(),
      codigo_medico: filtros.medico,
      nombre_medico: this.obtenerNombreMedico(),
      fecha_inicio: filtros.fecha_inicio,
      fecha_termino: filtros.fecha_termino
    });
  }

  readonly columnasProgramacion = [
    { key: 'fecha', label: 'FECHA', align: 'center' as const },
    { key: 'turno', label: 'TURNO', align: 'center' as const },
    { key: 'actividad_medica', label: 'ACTIVIDAD MÉDICA', align: 'center' as const },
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
      key: 'cupos',
      label: 'CUPOS',
      align: 'center' as const,
      badge: { clases: 'primary', size: 'sm' as const }
    },
    {
      key: 'reservados',
      label: 'RESERVADOS',
      align: 'center' as const,
      badge: { clases: 'warning', size: 'sm' as const }
    },
    {
      key: 'adicionales',
      label: 'ADICIONALES',
      align: 'center' as const,
      badge: { clases: 'warning', size: 'sm' as const }
    },
    {
      key: 'disponibles',
      label: 'DISPONIBLES',
      align: 'center' as const,
      badge: { clases: 'success', size: 'sm' as const }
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



  private adaptarProgramacion(
    item: ProgramacionMedicoMes
  ): ProgramacionMedico {
    return {
      id: item.codigo_programacion_medico,
      fecha: this.formatearFecha(item.fecha),

      // Mostrar descripciones en lugar de códigos
      turno: item.turno_descripcion
        ?.replace(/^\d+\s*-\s*/, '')
        .replace(/\s*\(\s*\d+\s*h\s*\)/gi, '')
        .trim() ?? String(item.turno),
      actividad_medica: item.actividad_medica_descripcion ?? String(item.actividad_medica_ipress),
      hora_inicio: item.hora_inicio ?? '',
      hora_termino: item.hora_fin ?? '',
      cupos: item.cant_cupos,
      reservados: '—',
      adicionales: '—',
      disponibles: '—'
    };
  }

  private formatearFecha(fecha: string): string {
    if (!fecha) return '';

    const [anio, mes, dia] = fecha.split('-');

    return `${dia}/${mes}/${anio}`;
  }

  totalHorasMes(): string {
    const minutos = this.totalMinutosMes();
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
}
