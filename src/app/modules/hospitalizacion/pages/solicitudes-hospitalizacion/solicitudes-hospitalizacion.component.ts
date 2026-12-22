import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval, filter, switchMap } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { DropdownAction, DropdownActionsComponent } from '../../../../components/dropdown-actions/dropdown-actions.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { EmergencyPatientCardComponent } from '../../../emergencia/pages/atencion-medica-detalle/emergency-patient-card/emergency-patient-card.component';
import { SummaryCardGroup1Component, SummaryCardGroup1Item } from '../../../../components/summary-card-group-1/summary-card-group-1.component';
import { TableComponent } from '../../../../components/table/table.component';
import { BandejaHospitalizacionComponent } from '../bandeja-hospitalizacion/bandeja-hospitalizacion.component';
import { GuardarHospitalizacionPayload, TabHospitalizacionComponent } from '../../../emergencia/pages/atencion-medica-detalle/medical-tabs/tab-hospitalizacion/tab-hospitalizacion.component';
import { DetalleAtencionResponse } from '../../../../interfaces/emergencia/triaje.interface';
import { Diagnostico } from '../../../../interfaces/emergencia/diagnostico.interface';
import {
  HospitalizacionContexto,
  MotivoHospitalizacion,
  ServicioDestinoHospitalizacion,
  TipoDietaHospitalizacion,
  TipoEstanciaHospitalizacion,
} from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { PrioridadOrdenMedica } from '../../../../interfaces/emergencia/interconsulta.interface';
import { HospitalizacionService } from '../../../../services/hospitalizacion/hospitalizacion.service';
import { DocumentoVisorService } from '../../../../services/documento-visor.service';
import { colorEstadoHospitalizacion, OrdenHospitalizacion } from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { PacienteService } from '../../../../services/pacientes/paciente.service';
import { TriajeService } from '../../../../services/emergencia/triaje.service';
import { BadgeComponent } from '../../../../components/badge/badge.component';
import { TableColumn } from '../../../../interfaces/util.interface';
import { formatear_nombre_paciente } from '../../../emergencia/utils/nombre-paciente.util';

interface SolicitudPaciente {
  nombre: string;
  hc: string;
  dni: string;
  edad: string | number;
  sexo: string;
  situacion: string;
  es_titular: boolean;
}

type FiltroTarjeta = 'total' | 'pendientes' | 'urgentes' | 'asignadas_hoy' | 'observadas';

@Component({
  selector: 'app-solicitudes-hospitalizacion',
  imports: [BadgeComponent, BandejaHospitalizacionComponent, CardGeneralComponent, DropdownActionsComponent, EmergencyPatientCardComponent, ModalComponent, SummaryCardGroup1Component, TableComponent, TabHospitalizacionComponent],
  templateUrl: './solicitudes-hospitalizacion.component.html',
  styleUrl: './solicitudes-hospitalizacion.component.scss',
  providers: [DocumentoVisorService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolicitudesHospitalizacionComponent {
  private readonly hospitalizacionService = inject(HospitalizacionService);
  private readonly pacienteService = inject(PacienteService);
  private readonly triajeService = inject(TriajeService);
  private readonly documentosConsultados = new Set<string>();
  private readonly destroyRef = inject(DestroyRef);
  readonly modalDetalle = viewChild.required<ModalComponent>('modalDetalle');
  readonly modalAsignacionCama = viewChild.required<BandejaHospitalizacionComponent>('modalAsignacionCama');

  readonly ordenes = signal<OrdenHospitalizacion[]>([]);
  readonly ordenSeleccionada = signal<OrdenHospitalizacion | null>(null);
  readonly modoModal = signal<'consulta' | 'edicion'>('consulta');
  readonly guardandoOrden = signal(false);
  readonly catalogoMotivos = signal<readonly MotivoHospitalizacion[]>([]);
  readonly catalogoTiposEstancia = signal<readonly TipoEstanciaHospitalizacion[]>([]);
  readonly catalogoServiciosDestino = signal<readonly ServicioDestinoHospitalizacion[]>([]);
  readonly catalogoDietas = signal<readonly TipoDietaHospitalizacion[]>([]);
  readonly diagnosticosOrdenSeleccionada = computed(() => {
    const orden = this.ordenSeleccionada();
    if (!orden) {
      return [];
    }

    return this.ordenes().filter(
      (item) => item.orden_hospitalizacion_id === orden.orden_hospitalizacion_id,
    );
  });
  readonly detalleAtencionReal = signal<DetalleAtencionResponse | null>(null);
  readonly detalleOrdenSeleccionada = computed<DetalleAtencionResponse | null>(() => {
    const real = this.detalleAtencionReal();
    if (real) {
      return real;
    }
    const orden = this.ordenSeleccionada();
    if (!orden) {
      return null;
    }

    return {
      atencion_id: orden.atencion_id,
      programacion_personal_id: null,
      codigo_episodio: '',
      fecha_hora_ingreso: orden.fecha_registro ?? '',
      fecha_hora_llamada_med: orden.fecha_registro,
      fecha_hora_egr: null,
      estado_codigo: orden.orden_estado_codigo ?? null,
      estado_nombre: orden.orden_estado_nombre ?? null,
      estado_seguimiento: 'ATENCION_MEDICA',
      triaje_registrado: true,
      paciente: {
        paciente_id: 0,
        tipo_documento_id: null,
        tipo_documento: null,
        numero_documento: orden.paciente_documento,
        numero_historia: orden.paciente_historia_clinica,
        nombre_completo: this.nombrePaciente(orden),
        sexo_codigo: null,
        sexo: null,
        edad: null,
        grado_id: null,
        grado: null,
        grado_codigo: null,
        codigo_afiliado: null,
        nsa: null,
        celular: null,
        correo_electronico: null,
        situacion: null,
        parentesco: null,
        es_nn: false,
      },
      atencion: {
        tipo_paciente_id: 0,
        especialidad_id: 0,
        procedencia_id: 0,
        numero_historia: orden.paciente_historia_clinica,
      },
    };
  });
  readonly diagnosticosParaOrden = computed<Diagnostico[]>(() =>
    this.diagnosticosOrdenSeleccionada().map((diagnostico) => ({
      diagnostico_id: diagnostico.diagnostico_id,
      cie10_id: diagnostico.diagnostico_id,
      cie10_actual_id: diagnostico.diagnostico_id,
      cie10_mod_id: null,
      codigo: diagnostico.diagnostico_codigo,
      descripcion: diagnostico.diagnostico_nombre,
      tipo_id: 0,
      tipo_codigo: '',
      tipo_nombre: diagnostico.diagnostico_tipo_nombre ?? '',
      clasificacion_id: null,
      clasificacion_codigo: null,
      clasificacion_nombre: diagnostico.diagnostico_clasificacion_nombre ?? null,
      observacion: null,
      situ_dx: null,
    })),
  );
  readonly motivosParaOrden = computed<readonly MotivoHospitalizacion[]>(() => {
    if (this.catalogoMotivos().length > 0) {
      return this.catalogoMotivos();
    }

    const orden = this.ordenSeleccionada();
    return orden ? [{ motivo_id: orden.motivo_id, codigo: orden.motivo_codigo, nombre: orden.motivo_nombre }] : [];
  });
  readonly tiposEstanciaParaOrden = computed<readonly TipoEstanciaHospitalizacion[]>(() => {
    if (this.catalogoTiposEstancia().length > 0) {
      return this.catalogoTiposEstancia();
    }

    const orden = this.ordenSeleccionada();
    return orden && orden.tipo_estancia_id !== null && orden.tipo_estancia_id !== undefined
      ? [{ tipo_estancia_id: orden.tipo_estancia_id, codigo: orden.tipo_estancia_codigo ?? '', nombre: orden.tipo_estancia_nombre ?? '-' }]
      : [];
  });
  readonly serviciosDestinoParaOrden = computed<readonly ServicioDestinoHospitalizacion[]>(() => {
    if (this.catalogoServiciosDestino().length > 0) {
      return this.catalogoServiciosDestino();
    }

    const orden = this.ordenSeleccionada();
    return orden && orden.servicio_destino_id !== null && orden.servicio_destino_id !== undefined
      ? [{ servicio_id: orden.servicio_destino_id, nombre: orden.servicio_destino_nombre ?? '-' }]
      : [];
  });
  readonly dietasParaOrden = computed<readonly TipoDietaHospitalizacion[]>(() => {
    if (this.catalogoDietas().length > 0) {
      return this.catalogoDietas();
    }

    const orden = this.ordenSeleccionada();
    return orden && orden.tipo_dieta_id !== null && orden.tipo_dieta_id !== undefined
      ? [{ tipo_dieta_id: orden.tipo_dieta_id, codigo: '', nombre: orden.tipo_dieta_nombre ?? '-' }]
      : [];
  });
  readonly prioridadesParaOrden = computed<PrioridadOrdenMedica[]>(() => {
    const orden = this.ordenSeleccionada();
    return orden && orden.prioridad_id !== null && orden.prioridad_id !== undefined
      ? [{ prioridad_id: orden.prioridad_id, codigo: orden.prioridad_codigo ?? '', nombre: orden.prioridad_nombre ?? '-', descripcion: '', color: '' }]
      : [];
  });
  readonly datosPaciente = signal<SolicitudPaciente | null>(null);
  readonly pacientesPorDocumento = signal<Record<string, SolicitudPaciente>>({});
  readonly tarjetaPaciente = computed(() => {
    const paciente = this.datosPaciente();
    if (!paciente) {
      return null;
    }

    return {
      cabecera: {
        label: '',
        value: paciente.nombre,
        valueClass: 'summary-card-1__patient-name',
        inlineBadges: [
          { text: `HC: ${paciente.hc}`, class: 'badge-nsa' },
          { text: paciente.es_titular ? 'Titular' : 'Dependiente', class: 'badge-titular' },
          { text: paciente.situacion, class: 'badge-situacion' },
        ],
      } satisfies SummaryCardGroup1Item,
      izquierda: [
        { label: 'DNI', icon: 'fa-solid fa-id-card', value: paciente.dni },
        { label: 'Edad', icon: 'fa-solid fa-user-clock', value: `${paciente.edad} años - ${paciente.sexo}` },
      ] satisfies SummaryCardGroup1Item[],
    };
  });
  readonly filtro = signal('');
  readonly filtroOrigen = signal('');
  readonly filtroPrioridad = signal('');
  readonly filtroEstado = signal('');
  readonly filtroTarjeta = signal<FiltroTarjeta>('total');
  readonly cargando = signal(false);
  readonly origenes = ['EMERGENCIA', 'CONSULTA EXTERNA'];
  readonly prioridades = computed(() => this.opcionesDeOrden('prioridad_nombre'));
  readonly estados = computed(() => this.opcionesDeOrden('orden_estado_nombre'));
  readonly ordenesVisibles = computed(() => {
    const filtro = this.filtro().trim().toLocaleLowerCase();
    const origen = this.filtroOrigen();
    const prioridad = this.filtroPrioridad();
    const estado = this.filtroEstado();
    const tarjeta = this.filtroTarjeta();

    return this.ordenes().filter((orden) => {
      const coincideTarjeta = tarjeta === 'total'
        || (tarjeta === 'pendientes' && !orden.hospitalizacion_id && !orden.emitida)
        || (tarjeta === 'urgentes' && this.esUrgente(orden))
        || (tarjeta === 'asignadas_hoy' && this.esAsignadaHoy(orden))
        || (tarjeta === 'observadas' && this.esObservada(orden));
      const coincideTexto = !filtro || [
        this.nombrePaciente(orden),
        orden.paciente_documento,
        orden.paciente_historia_clinica,
        orden.prioridad_nombre,
        orden.diagnostico_nombre,
        orden.tipo_estancia_nombre,
        orden.servicio_destino_nombre,
        orden.orden_estado_nombre,
      ].some((valor) => String(valor ?? '').toLocaleLowerCase().includes(filtro));

      return coincideTarjeta && coincideTexto
        && (!origen || orden.servicio_origen_nombre?.toLocaleUpperCase() === origen.toLocaleUpperCase())
        && (!prioridad || orden.prioridad_nombre === prioridad)
        && (!estado || orden.orden_estado_nombre === estado);
    });
  });
  readonly resumen = computed(() => ({
    total: this.ordenes().length,
    pendientes: this.ordenes().filter((orden) => orden.orden_estado_codigo === 'REG' && !orden.hospitalizacion_id).length,
    emitidas: this.ordenes().filter((orden) => orden.emitida).length,
    urgentes: this.ordenes().filter((orden) => this.esUrgente(orden)).length,
    asignadasHoy: this.ordenes().filter((orden) => this.esAsignadaHoy(orden)).length,
    observadas: this.ordenes().filter((orden) => this.esObservada(orden)).length,
  }));
  readonly columnas: TableColumn<OrdenHospitalizacion>[] = [
    { key: 'orden_hospitalizacion_id', label: 'N.° Orden', cssClass: 'request-table__primary', formatter: (value) => this.formatearNumeroOrden(value) },
    { key: 'fecha_registro', label: 'Fecha y Hora Sol.' },
    { key: 'atencion_id', label: 'N.° Atención', formatter: (value) => this.formatearNumeroAtencion(value) },
    { key: 'paciente_historia_clinica', label: 'HC', formatter: (_value, row) => this.historiaClinica(row) },
    { key: 'paciente_nombres', label: 'Paciente Dx', formatter: (_value, row) => this.nombrePaciente(row) },
    { key: 'paciente_edad', label: 'Edad / Sexo', formatter: (_value, row) => this.edadSexo(row) },
    { key: 'servicio_origen_nombre', label: 'Origen' },
    { key: 'servicio_destino_nombre', label: 'Destino' },
    {
      key: 'prioridad_nombre',
      label: 'Prioridad',
      align: 'center',
      badge: {
        texto: (value) => String(value ?? '-'),
        clases: (_value, row) => this.clasePrioridad(row),
        size: 'sm',
      },
    },
    {
      key: 'orden_estado_nombre',
      label: 'Estado',
      align: 'center',
      badge: {
        texto: (value) => String(value ?? '-'),
        clases: (_value, row) => this.claseEstado(row),
        size: 'sm',
      },
    },
    { key: 'acciones', label: 'Acciones', align: 'center' },
  ];
  readonly accionesDropdown: DropdownAction[] = [
    { id: 'consultar', label: 'Consultar', icon: 'fa-regular fa-eye', color: 'primary' },
    { id: 'editar', label: 'Editar', icon: 'fa-solid fa-pen-to-square', color: 'warning' },
    { id: 'admitir_piso', label: 'Admitir a Piso', icon: 'fa-solid fa-bed-pulse', color: 'success' },
  ];
  constructor() {
    this.cargarOrdenes();

    interval(15000)
      .pipe(
        filter(() => !document.hidden),
        switchMap(() => this.hospitalizacionService.listar_ordenes(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.ordenes.set(this.normalizarEstados(response.data.ordenes));
        },
      });
  }

  cargarOrdenes(): void {
    this.cargando.set(true);
    this.hospitalizacionService.listar_ordenes().subscribe({
      next: (response) => {
        this.ordenes.set(this.normalizarEstados(response.data.ordenes));
        const orden = response.data.ordenes[0] ?? null;
        this.ordenSeleccionada.set(orden);
      },
      complete: () => this.cargando.set(false),
      error: () => this.cargando.set(false),
    });
  }

  seleccionarOrden(orden: OrdenHospitalizacion): void {
    this.ordenSeleccionada.set(orden);
    this.cargarDatosPaciente(orden);
  }

  seleccionarAccionDropdown(action: DropdownAction, orden: OrdenHospitalizacion): void {
    if (action.id === 'consultar') {
      this.modoModal.set('consulta');
      this.ordenSeleccionada.set(orden);
      this.detalleAtencionReal.set(null);
      this.triajeService.obtener_datos_atencion_medica(orden.atencion_id, false).subscribe({
        next: (res) => this.detalleAtencionReal.set(res.data),
      });
      this.cargarDatosPaciente(orden);
      this.modalDetalle().open();
      return;
    }

    if (action.id === 'editar') {
      this.modoModal.set('edicion');
      this.ordenSeleccionada.set(orden);
      this.cargarDatosPaciente(orden);
      this.cargarCatalogosHospitalizacion(orden);
      this.modalDetalle().open();
      return;
    }

    if (action.id === 'admitir_piso') {
      this.modalAsignacionCama().abrir_para_orden(orden);
    }
  }

  private cargarCatalogosHospitalizacion(orden: OrdenHospitalizacion): void {
    this.detalleAtencionReal.set(null);
    this.triajeService.obtener_datos_atencion_medica(orden.atencion_id, false).subscribe({
      next: (res) => this.detalleAtencionReal.set(res.data),
    });
    this.hospitalizacionService.obtener_hospitalizacion(orden.atencion_id, false).subscribe({
      next: ({ data }) => this.actualizarCatalogosHospitalizacion(data),
    });
  }

  private actualizarCatalogosHospitalizacion(data: HospitalizacionContexto): void {
    this.catalogoMotivos.set(data.motivos ?? []);
    this.catalogoTiposEstancia.set(data.tipos_estancia ?? []);
    this.catalogoServiciosDestino.set(data.servicios_destino ?? []);
    this.catalogoDietas.set(data.tipos_dieta ?? []);
  }

  guardarOrden(evento: GuardarHospitalizacionPayload): void {
    const orden = this.ordenSeleccionada();
    if (!orden || this.guardandoOrden()) {
      return;
    }

    this.guardandoOrden.set(true);
    this.hospitalizacionService
      .guardar_hospitalizacion({
        atencion_id: orden.atencion_id,
        prioridad_id: evento.prioridad_id,
        diagnostico_ids: evento.diagnostico_ids,
        motivo_id: evento.motivo_id,
        observacion: evento.observacion,
        tipo_estancia_id: evento.tipo_estancia_id,
        servicio_destino_id: evento.servicio_destino_id,
        estado_clinico: evento.estado_clinico,
        tipo_dieta_id: evento.tipo_dieta_id,
        tipo_reposo: evento.tipo_reposo,
        ind_aislamiento: evento.ind_aislamiento,
      }, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
           this.ordenes.set(this.normalizarEstados(data.ordenes));
           this.ordenSeleccionada.set(data.ordenes[0] ?? null);
           if (evento.emitir_despues_de_guardar) {
             this.guardandoOrden.set(false);
             this.emitirOrden();
           }
        },
        complete: () => this.guardandoOrden.set(false),
        error: () => this.guardandoOrden.set(false),
      });
  }

  private emitirOrden(): void {
    const orden = this.ordenSeleccionada();
    if (!orden || this.guardandoOrden()) {
      return;
    }

    this.guardandoOrden.set(true);
    this.hospitalizacionService
      .emitir_hospitalizacion(orden.atencion_id, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.ordenes.set(this.normalizarEstados(data.ordenes));
          this.ordenSeleccionada.set(data.ordenes[0] ?? null);
        },
        complete: () => this.guardandoOrden.set(false),
        error: () => this.guardandoOrden.set(false),
      });
  }

  private normalizarEstados(ordenes: readonly OrdenHospitalizacion[]): OrdenHospitalizacion[] {
    return ordenes.map((orden) => ({
      ...orden,
      orden_estado_nombre: orden.orden_estado_nombre,
    }));
  }

  private cargarDatosPaciente(orden: OrdenHospitalizacion | null): void {
    if (!orden) {
      this.datosPaciente.set(null);
      return;
    }

    this.datosPaciente.set(this.crearResumenPaciente(orden));

    const documento = orden.paciente_documento?.trim();
    if (!documento) {
      return;
    }

    const datosPaciente = this.pacientesPorDocumento()[documento];
    if (datosPaciente || this.documentosConsultados.has(documento)) {
      if (datosPaciente) {
        this.datosPaciente.set(datosPaciente);
      }
      return;
    }

    this.documentosConsultados.add(documento);
    this.pacienteService.buscar_por_termino(documento).subscribe({
      next: (response) => {
        const paciente = response.data.find((item) => item.numero_documento === documento) ?? response.data[0];
        if (paciente) {
          const datosPaciente = this.crearDatosPaciente(orden, paciente);
          this.pacientesPorDocumento.update((actuales) => ({ ...actuales, [documento]: datosPaciente }));
          this.datosPaciente.set(datosPaciente);
        }
      },
    });
  }

  private crearResumenPaciente(orden: OrdenHospitalizacion): SolicitudPaciente {
    return {
      nombre: this.nombrePaciente(orden),
      dni: orden.paciente_documento || '-',
      hc: orden.paciente_historia_clinica || '-',
      edad: '-',
      sexo: '-',
      situacion: '-',
      es_titular: false,
    };
  }

  private crearDatosPaciente(orden: OrdenHospitalizacion, paciente: {
    apellido_paterno: string | null;
    apellido_materno: string | null;
    nombres: string | null;
    numero_documento: string | null;
    nsa: string | null;
    grado_codigo?: string | null;
    grado?: string | null;
    edad: number | null;
    sexo: string;
    situacion: string | null;
    tipo_afiliado: string | null;
  }): SolicitudPaciente {
    const esTitular = paciente.tipo_afiliado === 'TITULAR';
    const situacion = paciente.situacion === 'ACTIVIDAD' ? 'ACTIVIDAD' : paciente.situacion || '-';

    return {
      nombre: formatear_nombre_paciente({
        apellido_paterno: paciente.apellido_paterno,
        apellido_materno: paciente.apellido_materno,
        nombres: paciente.nombres,
        grado_codigo: paciente.grado_codigo,
        grado: paciente.grado,
        situacion,
      }),
      dni: paciente.numero_documento || orden.paciente_documento || '-',
      hc: `${orden.paciente_historia_clinica || paciente.nsa || '-'}${esTitular ? 'A' : ''}`,
      edad: paciente.edad ?? '-',
      sexo: paciente.sexo || '-',
      situacion,
      es_titular: esTitular,
    };
  }

  seleccionarFiltroTarjeta(filtro: FiltroTarjeta): void {
    this.filtroTarjeta.set(filtro);
  }

  private esUrgente(orden: OrdenHospitalizacion): boolean {
    return `${orden.prioridad_codigo ?? ''} ${orden.prioridad_nombre ?? ''}`.toLocaleUpperCase().includes('URG');
  }

  private esAsignadaHoy(orden: OrdenHospitalizacion): boolean {
    const fecha = orden.fecha_registro ? new Date(String(orden.fecha_registro)) : null;
    const hoy = new Date();
    return Boolean(fecha)
      && fecha!.getFullYear() === hoy.getFullYear()
      && fecha!.getMonth() === hoy.getMonth()
      && fecha!.getDate() === hoy.getDate()
      && orden.emitida === true;
  }

  private esObservada(orden: OrdenHospitalizacion): boolean {
    return `${orden.orden_estado_codigo ?? ''} ${orden.orden_estado_nombre ?? ''}`.toLocaleUpperCase().includes('OBS');
  }

  private opcionesDeOrden(campo: 'servicio_origen_nombre' | 'prioridad_nombre' | 'orden_estado_nombre'): string[] {
    return [...new Set(this.ordenes()
      .map((orden) => orden[campo])
      .filter((valor): valor is string => Boolean(valor)))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }

  nombrePaciente(orden: OrdenHospitalizacion): string {
    const documento = orden.paciente_documento?.trim();
    const datosPaciente = documento ? this.pacientesPorDocumento()[documento] : null;
    if (datosPaciente) {
      return datosPaciente.nombre;
    }

    return formatear_nombre_paciente({
      apellido_paterno: orden.paciente_apellido_paterno,
      apellido_materno: orden.paciente_apellido_materno,
      nombres: orden.paciente_nombres,
      nombre_completo: null,
    });
  }

  esDiagnosticoPrincipal(orden: OrdenHospitalizacion): boolean {
    const clasificacion = `${orden.diagnostico_clasificacion_nombre ?? ''} ${orden.diagnostico_tipo_nombre ?? ''}`
      .trim()
      .toLocaleUpperCase();

    return clasificacion.includes('PRINCIPAL') || clasificacion === 'PRI';
  }

  edadSexo(orden: OrdenHospitalizacion): string {
    if (orden.paciente_edad !== null && orden.paciente_edad !== undefined) {
      return `${orden.paciente_edad} Años - ${this.sexoCorto(orden.paciente_sexo ?? '')}`;
    }

    const documento = orden.paciente_documento?.trim();
    const paciente = documento ? this.pacientesPorDocumento()[documento] : null;

    if (!paciente || paciente.edad === '-') {
      return '-';
    }

    return `${paciente.edad} Años - ${this.sexoCorto(paciente.sexo)}`;
  }

  private sexoCorto(sexo: string): string {
    const sexo_normalizado = sexo.trim().toLocaleUpperCase();

    if (sexo_normalizado.startsWith('F')) {
      return 'F';
    }

    if (sexo_normalizado.startsWith('M')) {
      return 'M';
    }

    return '-';
  }

  clasePrioridad(orden: OrdenHospitalizacion): string {
    switch ((orden.prioridad_codigo ?? '').toUpperCase()) {
      case 'MUR':
        return 'danger';
      case 'URG':
        return 'warning';
      case 'PRI':
        return 'primary';
      case 'PRG':
        return 'success';
      default:
        return 'secondary';
    }
  }

  private claseEstado(orden: OrdenHospitalizacion): string {
    return colorEstadoHospitalizacion(orden.orden_estado_codigo);
  }

  historiaClinica(orden: OrdenHospitalizacion): string {
    const documento = orden.paciente_documento?.trim();
    const paciente = documento ? this.pacientesPorDocumento()[documento] : null;

    return paciente?.hc || orden.paciente_historia_clinica || '-';
  }

  formatearFecha(fecha: unknown): string {
    return fecha
      ? new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(String(fecha)))
      : '-';
  }

  formatearHora(fecha: unknown): string {
    return fecha
      ? new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(String(fecha)))
      : '-';
  }

  formatearNumeroOrden(valor: unknown): string {
    const numero_orden = Number(valor);

    if (!Number.isFinite(numero_orden)) {
      return '-';
    }

    return `HOS-${String(numero_orden).padStart(6, '0')}`;
  }

  formatearNumeroAtencion(valor: unknown): string {
    const numero_atencion = Number(valor);

    if (!Number.isFinite(numero_atencion)) {
      return '-';
    }

    return `EME-${String(numero_atencion).padStart(6, '0')}`;
  }

}
