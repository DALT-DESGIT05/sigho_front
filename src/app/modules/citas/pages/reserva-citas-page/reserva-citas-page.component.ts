import { ImagenPipe } from '../../../../pipes/imagen.pipe';
import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { TabItem, TabsComponent } from '../../../../components/tabs/tabs.component';
import { AlertComponent } from '../../../../components/alert/alert.component';
import { LabelComponent } from '../../../../components/label/label.component';
import { AfiliadoReserva } from '../../../../interfaces/citas/afiliado.interface';
import { CardPersonaComponent } from '../../../../components/card-persona/card-persona.component';
import { CardComponent } from '../../../../components/card/card.component';
import { CardIpressComponent } from '../../../../components/card-ipress/card-ipress.component';
import { BreadcrumbComponent,BreadcrumbItem } from '../../../../components/breadcrumb/breadcrumb.component';
import { InputFilterComponent } from '../../../../components/input-filter/input-filter.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { CardResumenItemComponent } from '../../../../components/card-resumen-item/card-resumen-item.component';
import { CalendarioComponent } from '../../../../components/calendario/calendario.component';
import { EventClickArg, EventInput } from '@fullcalendar/core';
import { ModalHorariosReservaComponent } from '../../components/reserva-citas-page/modal-horarios-reserva-citas/modal-horarios-reserva.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { Horario_grid_item } from '../../../../interfaces/citas/horario-grid.interface';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { ComprobanteCitasComponent } from '../../components/reserva-citas-page/comprobante_citas/comprobante_citas.component';
import { Router } from '@angular/router';
import { PacienteService } from '../../../../services/pacientes/paciente.service';
import { PacienteCita } from '../../../../interfaces/pacientes/pacientes_cita.interface';
import { IpressReserva } from '../../../../interfaces/citas/ipres_reserva.interface';
import { EspecialidadService } from '../../../../services/consultorios/especialidad.service';
import { EspecialidadInternet } from '../../../../interfaces/consultorios/especialidad.interface';
import { PersonalService } from '../../../../services/consultorios/personal.service';
import { MedicoInternet } from '../../../../interfaces/consultorios/medico.interface';
import { ProgramacionMedicosService } from '../../../../services/consultorios/programacion-medicos.service';
import { ProgramacionMedicoInternet } from '../../../../interfaces/consultorios/programacion-medicos.interface';
import { ActividadMedicaInternet } from '../../../../interfaces/consultorios/actividad-medica.interface';
import { ActividadMedicaService } from '../../../../services/consultorios/actividad-medica.service';
import { IpressService } from '../../../../services/admision/ipress.service';
import { CitaService } from '../../../../services/citas/cita.service';
import { firstValueFrom } from 'rxjs';
import { StoreCita } from '../../../../interfaces/citas/cita.inteface';

@Component({
  imports:[ImagenPipe, TabsComponent, AlertComponent,LabelComponent,CardPersonaComponent,CardComponent,CardIpressComponent,BreadcrumbComponent,InputFilterComponent,
            CardGeneralComponent,CardResumenItemComponent,CalendarioComponent,ModalHorariosReservaComponent,AlertDialogComponent,ComprobanteCitasComponent
          ],
  selector: 'app-reserva-citas-page',
  styleUrl: './reserva-citas-page.component.scss',
  templateUrl: './reserva-citas-page.component.html',
})
export class ReservaCitasPageComponent implements OnInit {

  readonly horariosProgramacion = signal<Horario_grid_item[]>([]);
  readonly alertDialog = viewChild(AlertDialogComponent);
  readonly comprobantePdf = signal<Blob | null>(null);
  private readonly router = inject(Router);
  private readonly paciente_service = inject(PacienteService);
  private readonly actividad_medica_service = inject(ActividadMedicaService);
  readonly actividadesMedicas = signal<ActividadMedicaInternet[]>([]);
  private readonly ipress_service = inject(IpressService);
  private readonly especialidad_service = inject(EspecialidadService);
  private readonly personal_service = inject(PersonalService);
  private readonly cita_service = inject(CitaService);
  readonly programacionesMedico = signal<ProgramacionMedicoInternet[]>([]);
  readonly afiliados = signal<AfiliadoReserva[]>([]);
  readonly codigoCita = signal<number | null>(null);
  readonly procesandoReserva = signal(false);
  readonly horaCargando = signal<string>('');




  ngOnInit(): void {
    this.listarAfiliados();
    this.listarActividadesMedicas();
  }

  listarAfiliados(): void {
    this.paciente_service.my_family(true).subscribe({
      next: ({ data }) => {

        // Ordenar el grupo familiar según su parentesco.
        const afiliadosOrdenados = [...data].sort(
          (a, b) =>
            this.obtenerOrdenParentesco(a.parentesco_codigo) -
            this.obtenerOrdenParentesco(b.parentesco_codigo)
        );

        // Adaptar los datos al modelo de presentación.
        const afiliados = afiliadosOrdenados.map(
          (paciente: PacienteCita) => ({ codigo: String(paciente.codigo_persona),

            // Apellidos en mayúsculas y nombres capitalizados.
            nombreCompleto: [
              paciente.apellido_paterno.trim().toLocaleUpperCase('es'),
              paciente.apellido_materno.trim().toLocaleUpperCase('es'),
              this.formatearNombres(paciente.nombres)
            ].filter(Boolean).join(' '),

            dni: paciente.numero_documento,
            fotoUrl: null
          })
        );

        // Actualizar el listado de afiliados.
        this.afiliados.set(afiliados);
      },

      error: (error) => {
        this.afiliados.set([]);
        console.error('Error al obtener el grupo familiar:', error);
      }
    });
  }

  /** Lista las actividades médicas disponibles para internet. */
  listarActividadesMedicas(): void {
    this.actividad_medica_service.list_actmed_for_internet(true).subscribe({
      next: ({ data }) => {
        this.actividadesMedicas.set(data);
      },
      error: (error) => {
        this.actividadesMedicas.set([]);
        console.error('Error al obtener las actividades médicas:', error);
      }
    });
  }

  /** Lista las IPRESS activas y publicadas. */
  listarIpress(): void { this.ipress.set([]);

    this.ipress_service.list_publicacion(true).subscribe({
      next: ({ data }) => {

        const ipress = data.map(sede => {

          // Buscar la imagen correspondiente a la IPRESS.
          const referencia = this.catalogoImagenesIpress.find(item => item.codigo === sede.codigo_ipress);

          return {
            codigo: sede.codigo_ipress,
            nombre: sede.nombre,
            imagen: referencia?.imagen ?? ''
          };
        });

        this.ipress.set(ipress);
      },

      error: (error) => {
        this.ipress.set([]);
        console.error('Error al obtener las IPRESS:', error);
      }
    });
  }

  /** * Formatea los nombres  */
  private formatearNombres(nombres: string): string {
    return nombres
      .trim()
      .toLocaleLowerCase('es')
      .replace(/(^|\s)\p{L}/gu, letra =>
        letra.toLocaleUpperCase('es')
      );
  }

  /** * Define la prioridad de presentación del grupo familiar.* El titular siempre tendrá la primera posición. */
  private obtenerOrdenParentesco(codigo: string): number {
    const orden = [
      'A',       // Titular
      'D',       // Cónyuge
      'ZO',      // Concubino

      // Hijos del 1 al 19
      'E', 'F', 'G', 'H', 'I', 'J', 'K',
      'L', 'M', 'N', 'O', 'P', 'Q', 'R',
      'S', 'T', 'U', 'V', 'W',

      // Hijos del 20 al 28
      'I1', 'I2', 'I3', 'I4', 'I5',
      'I6', 'I7', 'I8', 'I9',

      'B',       // Padre
      'C',       // Madre
    ];

    const posicion = orden.indexOf(codigo.trim().toUpperCase());

    // Los demás parentescos se mostrarán al final.
    return posicion === -1 ? orden.length : posicion;
  }


  /** Genera los eventos del calendario a partir de las programaciones reales. */
  readonly eventosDisponibilidad = computed<EventInput[]>(() => {
    return this.programacionesMedico().map(programacion => {

      const disponible = programacion.cant_cupos > programacion.cant_reservado;
      const turno = programacion.turno_descripcion.trim().split(/\s+/)[0];
      const titulo = turno.charAt(0).toUpperCase() + turno.slice(1).toLowerCase();

      return {
        id: String(programacion.codigo_programacion_medico),title: titulo,start: programacion.fecha, allDay: true,
        classNames: ['reserva-turno',
          disponible
            ? 'reserva-turno--disponible'
            : 'reserva-turno--agotado'
        ],

        extendedProps: {
          codigo_programacion_medico: programacion.codigo_programacion_medico,
          turno: turno.toUpperCase(),
          disponible
        }
      };
    });
  });



  /** Catálogo de imágenes asociado a los códigos de IPRESS. */
  private readonly catalogoImagenesIpress = [
    { codigo: 721, imagen: 'hospital_central_fap' },
    { codigo: 823, imagen: '823' }
  ];

  /** IPRESS publicadas devueltas por el backend. */
  readonly ipress = signal<IpressReserva[]>([]);



  /** Médicos disponibles devueltos por el backend. */
  readonly medicos = signal<{ codigo: string; nombreCompleto: string; cmp: string; especialidad: string; fotoUrl: string | null; }[]>([]);

  readonly ipressSeleccionada = signal<IpressReserva | null>(null);
  readonly medicoSeleccionado = signal<{ codigo: string; nombreCompleto: string; cmp: string; fotoUrl: string | null } | null>(null);

  readonly pasoActual = signal(1);
  readonly afiliadoSeleccionado = signal<AfiliadoReserva | null>(null);
  readonly busquedaEspecialidad = signal('');
  readonly especialidadSeleccionada = signal<{codigo: string; nombre: string;imagen: string; } | null>(null);
  readonly modalHorarios = viewChild(ModalHorariosReservaComponent);
  readonly programacionSeleccionada = signal<{ codigo_programacion_medico: number;fecha: string; turno: string; hora_inicio: string;hora_fin: string | null; disponible: boolean;} | null>(null);

  readonly pasoHabilitado = signal(1);

  /** Selecciona el médico y consulta sus programaciones disponibles. */
  seleccionarMedico(medico: { codigo: string; nombreCompleto: string; cmp: string; fotoUrl: string | null;especialidad: string | null; }): void {
    this.medicoSeleccionado.set(medico);

    // Limpiar las selecciones dependientes del médico.
    this.programacionSeleccionada.set(null);
    this.horariosProgramacion.set([]);
    this.comprobantePdf.set(null);
    this.pasoHabilitado.set(5);

    this.listarProgramacionesMedico();
    this.avanzarPaso();
  }

  /** Lista los médicos según la IPRESS, actividad médica y especialidad seleccionada. */
  listarMedicos(): void {
    const ipress = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();
    const codigoActividadMedica = this.codigoActividadMedica();

    this.medicos.set([]);

    if (!ipress || !especialidad || codigoActividadMedica === null) {
      return;
    }

    this.personal_service.list_medicos_by_especialidad_for_internet(Number(especialidad.codigo), codigoActividadMedica, ipress.codigo,true).subscribe({
      next: ({ data }) => {

        const medicos = data.map((medico: MedicoInternet) => ({
          codigo: String(medico.codigo_persona),
          nombreCompleto: [
            medico.apellido_paterno.trim().toLocaleUpperCase('es'),
            medico.apellido_materno.trim().toLocaleUpperCase('es'), this.formatearNombres(medico.nombres)].filter(Boolean).join(' '),

          cmp: '',
          especialidad: especialidad.nombre,
          fotoUrl: null
        }));

        this.medicos.set(medicos);
      },

      error: (error) => {
        this.medicos.set([]);
        console.error('Error al obtener los médicos:', error);
      }
    });
  }


  listarProgramacionesMedico(): void {

    const medico = this.medicoSeleccionado();
    const ipress = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();
    const codigoActividadMedica = this.codigoActividadMedica();

    // Limpiar las programaciones de la selección anterior.
    this.programacionesMedico.set([]);

    if (!medico || !ipress || !especialidad || codigoActividadMedica === null) {
      return;
    }

    this.cita_service.list_prog_by_medico(Number(medico.codigo),ipress.codigo,codigoActividadMedica, Number(especialidad.codigo),true
    ).subscribe({
      next: ({ data }) => {

        this.programacionesMedico.set(data);

        console.log('Programaciones del médico:', data);
      },

      error: (error) => {
        this.programacionesMedico.set([]);
        console.error('Error al obtener las programaciones:', error);
      }
    });
  }

  /** Selecciona la IPRESS y continúa al siguiente paso. */  /** Selecciona la IPRESS y consulta las especialidades disponibles. */
  seleccionarIpress(sede: IpressReserva): void {
    this.ipressSeleccionada.set(sede);

    // Limpiar las selecciones dependientes de la IPRESS.
    this.especialidadSeleccionada.set(null);
    this.medicoSeleccionado.set(null);
    this.programacionSeleccionada.set(null);
    this.horariosProgramacion.set([]);
    this.pasoHabilitado.set(3);

    this.listarEspecialidades();
    this.avanzarPaso();
  }


  readonly pasos = computed<TabItem[]>(() => {

    const habilitado = this.pasoHabilitado();
    const citaRegistrada = this.codigoCita() !== null;

    return [
      { id: '1', label: 'Afiliado' },
      { id: '2', label: 'Tipo de atención' },
      { id: '3', label: 'IPRESS' },
      { id: '4', label: 'Especialidad' },
      { id: '5', label: 'Médico' },
      { id: '6', label: 'Fecha' },
      { id: '7', label: 'Impresión' },
    ].map((paso, index) => ({
      ...paso,
      disabled: citaRegistrada
        ? paso.id !== '7'
        : index + 1 > habilitado,
    }));
  });

  readonly pasosCompletados = computed(() =>
    Array.from({ length: this.pasoActual() - 1 },(_, index) => String(index + 1))
  );


  seleccionarPaso(id: string): void {

    const paso = Number(id);

    // Impedir regresar a pasos anteriores si la cita ya fue registrada.
    if (this.codigoCita() !== null && paso !== 7) {
      return;
    }

    if (!Number.isInteger(paso) ||paso < 1 ||paso > this.pasoHabilitado() ) {
      return;
    }

    this.pasoActual.set(paso);
  }


  avanzarPaso(): void {
    const siguiente = this.pasoActual() + 1;

    if (siguiente > 7) {
      return;
    }

    this.pasoHabilitado.update(actual =>Math.max(actual, siguiente)
    );

    this.pasoActual.set(siguiente);
  }


  seleccionarAfiliado(afiliado: AfiliadoReserva): void {
    this.afiliadoSeleccionado.set(afiliado);
    this.avanzarPaso();
  }

  readonly tipoAtencionSeleccionado = signal<'PRESENCIAL' | 'VIRTUAL' | null>(null);

  /** Actividad médica correspondiente a la consulta presencial. */
  readonly actividadPresencial = computed(() =>
    this.actividadesMedicas().find(
      actividad => actividad.codigo_actividad_medica === 41
    ) ?? null
  );

  /** Actividad médica correspondiente a la consulta virtual. */
  readonly actividadVirtual = computed(() =>
    this.actividadesMedicas().find(
      actividad => actividad.codigo_actividad_medica === 48
    ) ?? null
  );

  /** Obtiene el código de la actividad médica seleccionada. */
  readonly codigoActividadMedica = computed<number | null>(() => {
    switch (this.tipoAtencionSeleccionado()) {
      case 'PRESENCIAL':
        return this.actividadPresencial()?.codigo_actividad_medica ?? null;

      case 'VIRTUAL':
        return this.actividadVirtual()?.codigo_actividad_medica ?? null;

      default:
        return null;
    }
  });

  /** Selecciona el tipo de atención y continúa al siguiente paso. */
  seleccionarTipoAtencion(tipo: 'PRESENCIAL' | 'VIRTUAL'): void {
    const actividad = tipo === 'PRESENCIAL'? this.actividadPresencial(): this.actividadVirtual();

    if (!actividad) {
      return;
    }

    this.tipoAtencionSeleccionado.set(tipo);
    // Limpiar las selecciones dependientes del tipo de atención.
    this.ipressSeleccionada.set(null);
    this.especialidadSeleccionada.set(null);
    this.medicoSeleccionado.set(null);
    this.programacionSeleccionada.set(null);
    this.especialidades.set([]);
    this.medicos.set([]);
    this.programacionesMedico.set([]);
    this.horariosProgramacion.set([]);
    this.busquedaEspecialidad.set('');
    this.comprobantePdf.set(null);
    this.pasoHabilitado.set(2);
    this.listarIpress();
    this.avanzarPaso();
  }

  readonly resumenSelecciones = computed<BreadcrumbItem[]>(() => {
    const paso = this.pasoActual();
    const items: BreadcrumbItem[] = [];
    const afiliado = this.afiliadoSeleccionado();
    const tipo = this.tipoAtencionSeleccionado();
    const sede = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();

    if (paso >= 2 && afiliado) {
      items.push({label: `AFILIADO: ${afiliado.nombreCompleto}`});
    }

    if (paso >= 3 && tipo) {
      items.push({label: `TIPO DE ATENCIÓN: ${tipo === 'PRESENCIAL'? 'CONSULTA PRESENCIAL': 'CONSULTA VIRTUAL'}`
      });
    }

    if (paso >= 4 && sede) {
      items.push({label: `IPRESS: ${sede.nombre}`
      });
    }
    if (paso >= 5 && especialidad) {
      items.push({label: `ESPECIALIDAD: ${especialidad.nombre}`
      });
    }



    return items;
  });

  /** Catálogo de imágenes asociado a los códigos reales de especialidades. */
private readonly catalogoImagenesEspecialidades = [
  { codigo: '2', nombre: 'CARDIOLOGÍA', imagen: 'cardiologia' },
  { codigo: '34', nombre: 'CIRUGÍA GENERAL', imagen: 'cirugia_general' },
  { codigo: '37', nombre: 'CIRUGÍA PLÁSTICA', imagen: 'cirugia_plastica' },
  { codigo: '31', nombre: 'UROLOGÍA', imagen: 'urologia' },
  { codigo: '30', nombre: 'OTORRINOLARINGOLOGÍA', imagen: 'otorrinolaringologia' },
  { codigo: '29', nombre: 'OFTALMOLOGÍA', imagen: 'oftalmologia' },
  { codigo: '6', nombre: 'GASTROENTEROLOGÍA', imagen: 'gastroenterologia' },
  { codigo: '15', nombre: 'MEDICINA INTERNA', imagen: 'medicina_interna' },
  { codigo: '54', nombre: 'PSICOLOGÍA', imagen: 'psicologia' },
  { codigo: '25', nombre: 'PSIQUIATRÍA', imagen: 'psiquiatria' },
  { codigo: '18', nombre: 'NEUMOLOGÍA', imagen: 'neumologia' },
  { codigo: '19', nombre: 'NEUROLOGÍA', imagen: 'neurologia' },
  { codigo: '32', nombre: 'CIRUGÍA CARDIOVASCULAR', imagen: 'cirugia_torax_y_cardiovascular' },
  { codigo: '33', nombre: 'CIRUGÍA DE TÓRAX', imagen: 'cirugia_torax_y_cardiovascular' },
  { codigo: '4', nombre: 'DERMATOLOGÍA', imagen: 'dermatologia' },
  { codigo: '13', nombre: 'MEDICINA FÍSICA Y REHABILITACIÓN', imagen: 'medicina_fisica_y_rehabilitacion' },
  { codigo: '26', nombre: 'REUMATOLOGÍA', imagen: 'reumatologia' },
  { codigo: '27', nombre: 'TRAUMATOLOGÍA', imagen: 'traumatologia' },
  { codigo: '16', nombre: 'NEFROLOGÍA', imagen: 'nefrologia' },
  { codigo: '5', nombre: 'ENDOCRINOLOGÍA', imagen: 'endocrinologia' },
  { codigo: '23', nombre: 'ONCOLOGÍA MÉDICA', imagen: 'oncologia' },
  { codigo: '10', nombre: 'HEMATOLOGÍA', imagen: 'hematologia' },
  { codigo: '11', nombre: 'INFECTOLOGÍA', imagen: 'infectologia' }
];
  /** Especialidades disponibles devueltas por el backend. */
  readonly especialidades = signal<{codigo: string;nombre: string; imagen: string;}[]>([]);

  /** Lista las especialidades según el afiliado y la IPRESS seleccionada. */
  /** Lista las especialidades según el afiliado, actividad médica e IPRESS seleccionada. */
  listarEspecialidades(): void {
    const afiliado = this.afiliadoSeleccionado();
    const ipress = this.ipressSeleccionada();
    const codigoActividadMedica = this.codigoActividadMedica();

    // Limpiar las especialidades de la selección anterior.
    this.especialidades.set([]);
    this.busquedaEspecialidad.set('');

    if (!afiliado || !ipress || codigoActividadMedica === null) {
      return;
    }

    this.especialidad_service.list_especialidad_for_internet( Number(afiliado.codigo), codigoActividadMedica, ipress.codigo, true
    ).subscribe({
      next: ({ data }) => {

        const especialidades = data.map(
          (especialidad: EspecialidadInternet) => {

            // Buscar la imagen correspondiente a la especialidad.
            const referencia = this.catalogoImagenesEspecialidades.find( item => Number(item.codigo) === especialidad.codigo_especialidad);

            return {
              codigo: String(especialidad.codigo_especialidad),
              nombre: especialidad.nombre_especialidad,
              imagen: referencia?.imagen ?? ''
            };
          }
        );

        this.especialidades.set(especialidades);
      },

      error: (error) => {
        this.especialidades.set([]);
        console.error('Error al obtener las especialidades:', error);
      }
    });
  }

  readonly especialidadesFiltradas = computed(() => {
    const busqueda = this.busquedaEspecialidad().trim() .toLocaleLowerCase('es');

    if (!busqueda) {
      return this.especialidades();
    }

    return this.especialidades().filter(especialidad =>especialidad.nombre.toLocaleLowerCase('es').includes(busqueda));
  });



  /** Selecciona la especialidad y consulta los médicos disponibles. */
  seleccionarEspecialidad(especialidad: {codigo: string; nombre: string;imagen: string; }): void {
    this.especialidadSeleccionada.set(especialidad);

    // Limpiar las selecciones dependientes de la especialidad.
    this.medicoSeleccionado.set(null);
    this.programacionSeleccionada.set(null);
    this.horariosProgramacion.set([]);
    this.comprobantePdf.set(null);
    this.pasoHabilitado.set(4);

    this.listarMedicos();
    this.avanzarPaso();
  }

  /** Genera los horarios según la programación médica seleccionada. */
  private generarHorarios(programacion: ProgramacionMedicoInternet): Horario_grid_item[] {

    const horarios: Horario_grid_item[] = [];
    const inicio = this.horaAMinutos(programacion.hora_inicio);
    const fin = programacion.hora_fin ? this.horaAMinutos(programacion.hora_fin): null;
    const intervalo = programacion.intervalo;

    if ( !Number.isFinite(inicio) ||fin === null ||!Number.isFinite(fin) || fin <= inicio || !Number.isInteger(intervalo) ||intervalo <= 0 || programacion.cant_cupos <= 0
    ) {
      return horarios;
    }

    // Obtener las horas de las citas registradas.
    const horasOcupadas = new Set( programacion.atenciones.map(atencion => atencion.hora_cita) );
    const turnoAgotado =programacion.cant_reservado >= programacion.cant_cupos;

    // Generar los horarios respetando los cupos y límites del turno.
    for (let i = 0; i < programacion.cant_cupos; i++) {

      const minutos = inicio + (i * intervalo);

      if (minutos + intervalo > fin) {
        break;
      }

      const hora = this.minutosAHora(minutos);

      horarios.push({
        hora,
        disponible: !turnoAgotado && !horasOcupadas.has(hora)});
    }

    return horarios;
  }

  /** Convierte una hora HH:mm a minutos. */
  private horaAMinutos(hora: string): number {
    const [horas, minutos] = hora.split(':').map(Number);

    return (horas * 60) + minutos;
  }

  /** Convierte minutos a una hora con formato HH:mm. */
  private minutosAHora(minutos: number): string {
    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;

    return `${String(horas).padStart(2, '0')}:${String(minutosRestantes).padStart(2, '0')}`;
  }


  /** Selecciona una programación y muestra sus horarios reales. */
  seleccionarEventoCalendario(arg: EventClickArg): void {

    const codigo = Number(arg.event.id);
    const programacion = this.programacionesMedico().find(item => item.codigo_programacion_medico === codigo );

    if (!programacion) {
      return;
    }

    const horarios = this.generarHorarios(programacion);

    this.programacionSeleccionada.set({
      codigo_programacion_medico: programacion.codigo_programacion_medico,
      fecha: programacion.fecha,
      turno: arg.event.extendedProps['turno'],
      hora_inicio: programacion.hora_inicio,
      hora_fin: programacion.hora_fin,
      disponible: horarios.some(horario => horario.disponible)
    });

    this.horariosProgramacion.set(horarios);
    this.modalHorarios()?.abrir();
  }

  /** Confirma y registra la cita seleccionada. */
  async confirmarHorarioReserva(horario: Horario_grid_item): Promise<void> {

    if (!horario.disponible || this.procesandoReserva() || this.codigoCita() !== null) {
      return;
    }

    const afiliado = this.afiliadoSeleccionado();
    const tipoAtencion = this.tipoAtencionSeleccionado();
    const ipress = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();
    const medico = this.medicoSeleccionado();
    const programacion = this.programacionSeleccionada();

    if ( !afiliado ||!tipoAtencion || !ipress || !especialidad || !medico ||!programacion ||!programacion.disponible
    ) {
      return;
    }

    this.procesandoReserva.set(true);

    try {

      // Confirmar los datos de la reserva.
      const confirmado = await this.alertDialog()?.open({
        tipo: 'confirm',
        variante: 'reserva-cita',
        diseno: 'centrado',
        titulo: '¿Estás seguro de reservar la cita?',
        mensaje: 'Verifica los datos de tu cita antes de confirmar.',
        imagen: 'doctor_citas',
        ancho: '440px',
        texto_confirmar: 'Sí, estoy seguro',
        texto_cancelar: 'No',
        detalles: [
          { etiqueta: 'AFILIADO', valor: afiliado.nombreCompleto },
          { etiqueta: 'TIPO DE ATENCIÓN', valor: tipoAtencion },
          { etiqueta: 'IPRESS', valor: ipress.nombre },
          { etiqueta: 'ESPECIALIDAD', valor: especialidad.nombre },
          { etiqueta: 'MÉDICO', valor: medico.nombreCompleto },
          { etiqueta: 'DÍA', valor: programacion.fecha },
          { etiqueta: 'TURNO', valor: programacion.turno },
          { etiqueta: 'HORA', valor: horario.hora }
        ]
      });

      if (!confirmado) {
        return;
      }

      this.horaCargando.set(horario.hora);

      // Preparar los datos requeridos por Laravel.
      const datos: StoreCita = {
        persona: Number(afiliado.codigo),
        programacion_personal: programacion.codigo_programacion_medico,
        hora_cita: horario.hora
      };

      // Registrar la cita en el backend.
      const { data } = await firstValueFrom(
        this.cita_service.store_cita(datos, true)
      );

      // Guardar el identificador de la cita registrada.
      this.codigoCita.set(data);

    } catch (error: any) {

      console.error('Error al registrar la cita:', error);

      await this.alertDialog()?.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'No se pudo completar la reserva',
        mensaje: error?.data?.message || 'Ocurrió un error al registrar la cita. Inténtelo nuevamente.',
        texto_confirmar: 'Entendido',
        mostrar_cancelar: false,
        ancho: '440px'
      });

      return;

    } finally {

      this.procesandoReserva.set(false);
      this.horaCargando.set('');
    }

    // Cerrar el modal después del registro exitoso.
    this.modalHorarios()?.cerrar();

    // Mostrar la confirmación de la reserva.
    await this.alertDialog()?.open({
      tipo: 'success',
      variante: 'reserva-exitosa',
      diseno: 'centrado',
      titulo: '¡Cita reservada con éxito!',
      mensaje: 'Su cita ha sido registrada correctamente.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'Entendido',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      ancho: '480px',
      informacion: {
        titulo: 'INFORMACIÓN IMPORTANTE',
        mensaje:
          'Si desea pagar en línea mediante nuestra pasarela de pagos, ' +
          'debe realizar el pago hasta 72 horas antes de la cita.\n\n' +
          'Si prefiere pagar en caja o ventanilla, puede hacerlo el mismo día de su cita. ' +
          'De no registrar el pago, no podrá recibir la atención correspondiente.',
        nota: 'Los pacientes exonerados no requieren realizar ningún pago.'
      }
    });

    // Avanzar al paso de impresión.
    this.avanzarPaso();
    // Obtener el comprobante de la cita registrada.
    await this.obtenerComprobanteCita();
  }

  /** Obtiene el comprobante PDF de la cita registrada. */
  async obtenerComprobanteCita(): Promise<void> {

    const codigo = this.codigoCita();

    if (codigo === null) {
      return;
    }

    this.comprobantePdf.set(null);

    try {

      const archivo = await firstValueFrom(this.cita_service.pdf_cita(codigo, true));
      this.comprobantePdf.set(archivo);

    } catch (error) {

      console.error('Error al obtener el comprobante:', error);

      await this.alertDialog()?.open({
        tipo: 'warning',
        diseno: 'centrado',
        titulo: 'Comprobante no disponible',
        mensaje: 'Su cita fue registrada correctamente, pero no se pudo obtener el comprobante.',
        texto_confirmar: 'Entendido',
        mostrar_cancelar: false,
        ancho: '440px'
      });
    }
  }
  cerrarReserva(): void {
    this.router.navigate(['/citas/menu_reservas']);
  }

    /** Reinicia el proceso de reserva de citas. */
  iniciarNuevaReserva(): void {

    // Limpiar las selecciones anteriores.
    this.afiliadoSeleccionado.set(null);
    this.tipoAtencionSeleccionado.set(null);
    this.ipressSeleccionada.set(null);
    this.especialidadSeleccionada.set(null);
    this.medicoSeleccionado.set(null);

    // Limpiar búsqueda y programación.
    this.busquedaEspecialidad.set('');
    this.programacionSeleccionada.set(null);
    this.programacionesMedico.set([]);
    this.horariosProgramacion.set([]);

    // Limpiar los datos de la reserva.
    this.codigoCita.set(null);
    this.procesandoReserva.set(false);
    this.horaCargando.set('');

    // Limpiar comprobante.
    this.comprobantePdf.set(null);

    // Reiniciar el asistente.
    this.pasoHabilitado.set(1);
    this.pasoActual.set(1);
  }



}
