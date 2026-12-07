import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { BadgeComponent } from '../../../../../components/badge/badge.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { EstadoClinicoOpcion } from '../../../../../components/estado-clinico/estado-clinico.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { ProgressBarsComponent } from '../../../../../components/progress-bars/progress-bars.component';
import { SelectComponent, SelectOption, SelectValue } from '../../../../../components/select/select.component';
import { TabItem, TabsComponent } from '../../../../../components/tabs/tabs.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { Diagnostico, TipoDiagnostico } from '../../../../../interfaces/emergencia/diagnostico.interface';
import { OrdenLaboratorio } from '../../../../../interfaces/laboratorio/laboratorio.interface';
import {
  EvaluacionMedicaResumen,
  EvolucionMedica,
  EvolucionMedicaContexto,
} from '../../../../../interfaces/emergencia/evolucion-medica.interface';
import { PaletteColor } from '../../../../../interfaces/util.interface';
import { ControlVitalHistorial } from '../../../../../interfaces/emergencia/signos-vitales.interface';
import {
  AlergiaPaciente,
  DetalleAtencionResponse,
  TriajeDetalleRequest,
} from '../../../../../interfaces/emergencia/triaje.interface';
import { EvolucionMedicaService } from '../../../../../services/emergencia/evolucion-medica.service';
import { UtilService } from '../../../../../services/util.service';
import { EmergencyPatientCardComponent } from '../emergency-patient-card/emergency-patient-card.component';
import {
  DiagnosticoItemPayload,
  TabDiagnosticosComponent,
} from '../medical-tabs/tab-diagnosticos/tab-diagnosticos.component';
import { SignosVitalesHistorialComponent } from '../signos-vitales-historial/signos-vitales-historial.component';

export interface DiagnosticoReevaluacion {
  codigo: string;
  descripcion: string;
  tipo: string;
  es_principal: boolean;
}

export interface OrdenReevaluacion {
  numero: number;
  tipo: string;
  descripcion: string;
  estado: string;
}

interface ConductaConfig extends EstadoClinicoOpcion {
  justificaciones: readonly string[];
}

const CONDUCTAS_CONFIG: readonly ConductaConfig[] = [
  {
    codigo: 'Continuar observación',
    nombre: 'Observación',
    color: 'primary',
    justificaciones: [
      'Continuar monitoreo',
      'Pendiente resultados',
      'Reevaluar en 2 horas',
    ],
  },
  {
    codigo: 'Alta médica',
    nombre: 'Alta médica',
    color: 'success',
    justificaciones: [
      'Mejoría clínica evidente',
      'Criterios de alta cumplidos',
      'Control por consulta externa',
    ],
  },
  {
    codigo: 'Internamiento / Hospitalización',
    nombre: 'Hospitalización',
    color: 'primary',
    justificaciones: [
      'Requiere manejo endovenoso',
      'Monitoreo hospitalario continuo',
      'Pendiente resolución quirúrgica',
    ],
  },
  {
    codigo: 'Ingreso a UCI',
    nombre: 'Ingreso UCI',
    color: 'danger',
    justificaciones: [
      'Inestabilidad hemodinámica',
      'Requiere soporte ventilatorio',
      'Monitoreo crítico invasivo',
    ],
  },
  {
    codigo: 'Referencia / Traslado',
    nombre: 'Referencia',
    color: 'warning',
    justificaciones: [
      'Requiere mayor complejidad',
      'Especialidad no disponible',
      'Sin disponibilidad de camas',
    ],
  },
];

interface EvolucionTimelineItem {
  id: string;
  tipo: 'MÉDICA' | 'INGRESO';
  tipo_etiqueta: string;
  fecha_hora: string;
  profesional: string;
  subjetivo: string;
  objetivo: string;
  analisis: string;
  plan: string;
}

@Component({
  selector: 'app-reevaluacion-medica',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BadgeComponent,
    ButtonComponent,
    InputTextComponent,
    LabelComponent,
    ProgressBarsComponent,
    TabsComponent,
    TextAreaComponent,
    EmergencyPatientCardComponent,
    SignosVitalesHistorialComponent,
  ],
  templateUrl: './reevaluacion-medica.component.html',
  styleUrl: './reevaluacion-medica.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReevaluacionMedicaComponent implements OnInit {
  private readonly evolucionMedicaService = inject(EvolucionMedicaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly utilService = inject(UtilService);

  readonly modo = signal<'resumen' | 'nueva'>('resumen');
  readonly filtro_evoluciones = signal<'todas' | 'medica' | 'ingreso'>('todas');
  readonly evolucion_seleccionada_id = signal<string | null>(null);
  readonly cargando_evoluciones = signal(false);
  readonly guardando_evolucion = signal(false);
  readonly evaluacion_medica_resumen = signal<EvaluacionMedicaResumen | null>(null);
  readonly evoluciones = signal<EvolucionMedica[]>([]);

  private formatear_fecha_corta(valor: string | null | undefined): string {
    if (!valor) return '—';
    const match = valor.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}`;
    }
    return valor;
  }

  readonly lista_evoluciones_timeline = computed<EvolucionTimelineItem[]>(() => {
    const medicoDefault = this.nombre_medico_tratante() || 'Médico tratante';
    const items: EvolucionTimelineItem[] = this.evoluciones().map((ev) => ({
      id: `evol-${ev.id_evolucion}`,
      tipo: 'MÉDICA',
      tipo_etiqueta: 'Evolución Médica',
      fecha_hora: this.formatear_fecha_corta(ev.fecha_hora || ev.fecha_registro),
      profesional: medicoDefault,
      subjetivo: ev.subjetivo || 'Sin registro.',
      objetivo: ev.objetivo || 'Sin registro.',
      analisis: ev.analisis || 'Sin registro.',
      plan: ev.plan || 'Sin registro.',
    }));

    const evalIni = this.evaluacion_medica_resumen();
    if (evalIni) {
      items.push({
        id: `ingreso-${evalIni.id_eva_medica}`,
        tipo: 'INGRESO',
        tipo_etiqueta: 'Evaluación Inicial',
        fecha_hora: this.formatear_fecha_corta(evalIni.fecha_hora || this.fecha_ultima_evaluacion()),
        profesional: medicoDefault,
        subjetivo: evalIni.motivo_consulta || this.diagnostico_previo(),
        objetivo: evalIni.signos_y_sintomas || 'Evaluación clínica inicial registrada.',
        analisis: this.diagnostico_previo(),
        plan: evalIni.plan_tratamiento || 'Plan inicial registrado.',
      });
    }

    return items;
  });

  readonly numero_nueva_evolucion = computed(() =>
    String(this.evoluciones().length + 1).padStart(2, '0'),
  );

  readonly servicio_atencion = computed(
    () => this.detalle().medico_tratante?.especialidad || 'Emergencia',
  );

  readonly evoluciones_filtradas = computed<EvolucionTimelineItem[]>(() => {
    const filtro = this.filtro_evoluciones();
    const lista = this.lista_evoluciones_timeline();
    if (filtro === 'medica') return lista.filter((i) => i.tipo === 'MÉDICA');
    if (filtro === 'ingreso') return lista.filter((i) => i.tipo === 'INGRESO');
    return lista;
  });

  readonly evolucion_activa = computed<EvolucionTimelineItem | null>(() => {
    const lista = this.evoluciones_filtradas();
    if (lista.length === 0) return null;
    const sel = this.evolucion_seleccionada_id();
    return lista.find((i) => i.id === sel) ?? lista[0];
  });

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly alergias = input<AlergiaPaciente[]>([]);
  readonly signos_vitales = input<ControlVitalHistorial[]>([]);
  readonly cargando_signos_vitales = input(false);
  readonly guardando_signos_vitales = input(false);
  readonly error_guardado_signos_vitales = input<string | null>(null);
  readonly idEvaluacion = input<number | string | null>(null);
  readonly diagnosticos_registrados = input<readonly Diagnostico[]>([]);
  readonly tipos_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly clasificaciones_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly cargando_diagnosticos = input(false);
  readonly guardando_diagnostico = input(false);
  readonly ordenes_laboratorio = input<readonly OrdenLaboratorio[]>([]);
  readonly cargando_laboratorio = input(false);

  readonly volver = output<void>();
  readonly guardarBorrador = output<Record<string, unknown>>();
  readonly firmarRegistrar = output<Record<string, unknown>>();
  readonly registrarControlVitales = output<void>();
  readonly registrarSignosVitales = output<{
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
  }>();
  readonly actualizarSignosVitales = output<{
    control_vital_id: number;
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
  }>();
  readonly eliminarSignosVitales = output<ControlVitalHistorial>();
  readonly eliminarDiagnostico = output<number>();
  readonly guardarDiagnostico = output<DiagnosticoItemPayload[]>();
  readonly actualizarDiagnostico = output<{
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number;
    observacion: string;
  }>();

  readonly fecha_hora = signal(this.formatoFechaHoraActual());
  readonly medico_responsable = signal('Médico tratante');
  readonly tipo_reevaluacion = signal('Revaluación de Visita Médica (Piso)');
  readonly motivo = signal('');

  readonly subjetivo = signal('');
  readonly interrogatorio_antecedentes = signal('');
  readonly objetivo = signal('');
  readonly objetivo_interrogatorio = signal('');
  readonly fecha_objetivo = signal('');
  readonly plazo_dias = signal<number | null>(null);
  readonly resultado_esperado = signal<string | null>(null);
  readonly observacion_objetivo = signal('');
  readonly analisis = signal('');
  readonly analisis_juicio_clinico = signal('');
  readonly plan = signal('');
  readonly soap_tab_activo = signal<'subjetivo' | 'objetivo' | 'analisis' | 'plan'>('subjetivo');

  readonly plazo_dias_options: SelectOption[] = [
    { value: 1, label: '1 día' },
    { value: 2, label: '2 días' },
    { value: 3, label: '3 días' },
    { value: 5, label: '5 días' },
    { value: 7, label: '7 días' },
    { value: 14, label: '14 días' },
    { value: 30, label: '30 días' },
  ];

  readonly resultado_esperado_options: SelectOption[] = [
    { value: 'Estabilización clínica', label: 'Estabilización clínica' },
    { value: 'Resolución del cuadro', label: 'Resolución del cuadro' },
    { value: 'Control de síntomas', label: 'Control de síntomas' },
    { value: 'Alta médica', label: 'Alta médica' },
    { value: 'Referencia / Hospitalización', label: 'Referencia / Hospitalización' },
  ];

  readonly soap_tabs: readonly TabItem[] = [
    { id: 'subjetivo', label: 'S — Subjetivo *' },
    { id: 'objetivo', label: 'O — Objetivo *' },
    { id: 'analisis', label: 'A — Análisis *' },
    { id: 'plan', label: 'P — Plan terapéutico *' },
  ];

  readonly soap_tabs_completados = computed<string[]>(() => {
    const completados: string[] = [];
    if (this.subjetivo().trim()) completados.push('subjetivo');
    if (this.objetivo().trim()) completados.push('objetivo');
    if (this.analisis().trim()) completados.push('analisis');
    if (this.plan().trim()) completados.push('plan');
    return completados;
  });

  readonly conducta_destino = signal('Continuar observación');
  readonly justificacion_conducta = signal('');

  readonly ordenes = signal<OrdenReevaluacion[]>([]);
  readonly orden_rapida_tipo = signal<string | null>(null);
  readonly orden_rapida_descripcion = signal('');

  private readonly tabDiagnosticos = viewChild<TabDiagnosticosComponent>('tabDiagnosticos');
  readonly diagnosticos_reevaluacion_ids = signal<number[]>([]);
  readonly diagnostico_selector_id = signal<number | null>(null);
  private ids_diagnosticos_previos: number[] = [];

  private readonly es_diagnostico_principal = (dx: Diagnostico): boolean =>
    dx.clasificacion_codigo?.toUpperCase() === 'PRI' ||
    dx.clasificacion_nombre?.trim().toUpperCase() === 'PRINCIPAL';

  readonly diagnostico_principal = computed(
    () => this.diagnosticos_registrados().find((d) => this.es_diagnostico_principal(d)) ?? null,
  );

  readonly diagnosticosSeleccionados = computed<Diagnostico[]>(() => {
    const map = new Map(this.diagnosticos_registrados().map((d) => [d.diagnostico_id, d]));
    return this.diagnosticos_reevaluacion_ids()
      .map((id) => map.get(id))
      .filter((d): d is Diagnostico => d !== undefined)
      .sort((a, b) => Number(this.es_diagnostico_principal(b)) - Number(this.es_diagnostico_principal(a)));
  });

  readonly diagnosticosOptions = computed<SelectOption[]>(() => {
    const seleccionados = new Set(this.diagnosticos_reevaluacion_ids());
    const list = this.diagnosticos_registrados()
      .filter((d) => !seleccionados.has(d.diagnostico_id))
      .sort((a, b) => Number(this.es_diagnostico_principal(b)) - Number(this.es_diagnostico_principal(a)));

    return list.map((d) => {
      const esPrincipal = this.es_diagnostico_principal(d);
      const tag = d.clasificacion_nombre?.trim()
        ? ` (${d.clasificacion_nombre.trim()})`
        : d.clasificacion_codigo === 'PRI'
          ? ' (Principal)'
          : '';
      return {
        value: d.diagnostico_id,
        label: `${d.codigo} - ${d.descripcion}${tag}`,
        tone: esPrincipal ? 'primary' : 'secondary',
      };
    });
  });

  private readonly syncDiagnosticosEffect = effect(() => {
    const lista = this.diagnosticos_registrados();
    const principal = this.diagnostico_principal();
    untracked(() => {
      const actualesIds = lista.map((d) => d.diagnostico_id);
      const nuevosIds = actualesIds.filter((id) => !this.ids_diagnosticos_previos.includes(id));

      if (this.ids_diagnosticos_previos.length === 0 && this.diagnosticos_reevaluacion_ids().length === 0) {
        if (principal) {
          this.diagnosticos_reevaluacion_ids.set([principal.diagnostico_id]);
        }
      } else if (nuevosIds.length > 0) {
        this.diagnosticos_reevaluacion_ids.update((actual) =>
          Array.from(new Set([...actual, ...nuevosIds])),
        );
      }

      this.ids_diagnosticos_previos = actualesIds;
    });
  });

  readonly tipos_orden_rapida = ['Lab', 'Imágenes', 'Med', 'Proced.'] as const;

  readonly macros_motivo = [
    { label: 'Control', texto: 'Control evolutivo' },
    { label: 'Resultados', texto: 'Revisión de resultados' },
    { label: 'Cambio clínico', texto: 'Cambio clínico' },
    { label: 'Definir destino', texto: 'Definir alta/ingreso' },
  ] as const;

  readonly macros_soap = {
    subjetivo: [
      { label: '+ Mejoría', texto: 'Refiere mejoría clínica progresiva.' },
      { label: '+ Sin cambios', texto: 'Sin cambios ni nuevas molestias.' },
      { label: '+ Persiste dolor', texto: 'Persiste dolor en zona afectada.' },
    ],
    objetivo: [
      { label: '+ LOTEP/AREG', texto: 'LOTEP, AREG, AREN, AREH.' },
      { label: '+ HD estable', texto: 'Hemodinámicamente estable, ventilando espontáneamente.' },
      { label: '+ Afebril', texto: 'Afebril, sin signos de alarma.' },
    ],
    analisis: [
      { label: '+ Ev. favorable', texto: 'Evolución clínica favorable con respuesta adecuada.' },
      { label: '+ Estacionario', texto: 'Cuadro clínico estacionario.' },
      { label: '+ Empeoramiento', texto: 'Signos de empeoramiento clínico, requiere escalar manejo.' },
    ],
    plan: [
      { label: '+ Continuar manejo', texto: 'Continuar manejo médico instaurado y monitoreo.' },
      { label: '+ Reevaluar 2h', texto: 'Reevaluación clínica en 2 horas con resultados.' },
      { label: '+ Interconsulta', texto: 'Solicitar interconsulta a especialidad.' },
    ],
  } as const;

  readonly conductas_opciones: readonly EstadoClinicoOpcion[] = CONDUCTAS_CONFIG;

  readonly justificaciones_rapidas = computed(
    () =>
      CONDUCTAS_CONFIG.find((c) => c.codigo === this.conducta_destino())?.justificaciones ?? [],
  );

  readonly formulario_completo = computed(() => {
    return Boolean(
      this.motivo().trim() &&
        this.subjetivo().trim() &&
        this.objetivo().trim() &&
        this.analisis().trim() &&
        this.plan().trim() &&
        this.conducta_destino().trim() &&
        this.justificacion_conducta().trim(),
    );
  });

  private readonly medicoResponsableEffect = effect(() => {
    const medico = this.nombre_medico_tratante();
    if (medico && this.medico_responsable() === 'Médico tratante') {
      this.medico_responsable.set(medico);
    }
  });

  readonly tipos_reevaluacion = [
    { codigo: '00', tipo: 'Revaluación de Visita Médica (Piso)', finalidad: 'Reevaluación médica evolutiva en observación o piso.' },
    { codigo: '01', tipo: 'Programada', finalidad: 'Valoración según el intervalo establecido por el médico.' },
    { codigo: '02', tipo: 'Por evolución clínica', finalidad: 'Verificar cambios en la condición del paciente.' },
    { codigo: '03', tipo: 'Por deterioro clínico', finalidad: 'Evaluar un empeoramiento del estado del paciente.' },
    { codigo: '04', tipo: 'Postratamiento', finalidad: 'Evaluar la respuesta al tratamiento administrado.' },
    { codigo: '05', tipo: 'Por resultados de exámenes', finalidad: 'Revisar resultados de laboratorio o imágenes.' },
    { codigo: '06', tipo: 'Postprocedimiento', finalidad: 'Evaluar al paciente después de un procedimiento.' },
    { codigo: '07', tipo: 'Por interconsulta', finalidad: 'Reevaluar considerando la opinión de otro especialista.' },
    { codigo: '08', tipo: 'Para determinar destino', finalidad: 'Definir alta, hospitalización, referencia o traslado.' },
    { codigo: '09', tipo: 'Por alteración de signos vitales', finalidad: 'Evaluar cambios detectados en los controles.' },
  ];

  readonly tipos_reevaluacion_options: SelectOption[] = this.tipos_reevaluacion.map((item) => ({
    value: item.tipo,
    label: `${item.codigo} - ${item.tipo}`,
    detail: item.finalidad,
  }));

  readonly finalidad_tipo_reevaluacion = computed(
    () => this.tipos_reevaluacion.find((item) => item.tipo === this.tipo_reevaluacion())?.finalidad ?? '',
  );

  readonly ultimo_control_vital = computed(() => {
    const list = this.signos_vitales();
    if (!list || list.length === 0) return null;
    return list[list.length - 1];
  });

  private extraer_valor_vital(parametro: string, componente?: string): number | null {
    const v = this.ultimo_control_vital();
    if (!v?.detalles) return null;
    const match = v.detalles.find((d) => {
      if (componente) {
        return d.parametro_codigo === parametro && d.componente_codigo === componente;
      }
      return d.parametro_codigo === parametro;
    });
    return match ? match.valor : null;
  }

  readonly vital_pa = computed(() => {
    const pas = this.extraer_valor_vital('PA', 'PAS') ?? '120';
    const pad = this.extraer_valor_vital('PA', 'PAD') ?? '80';
    return `${pas}/${pad}`;
  });

  readonly vital_fc = computed(() => {
    return this.extraer_valor_vital('FC')?.toString() ?? '90';
  });

  readonly vital_fr = computed(() => {
    return this.extraer_valor_vital('FR')?.toString() ?? '20';
  });

  readonly vital_temp = computed(() => {
    return this.extraer_valor_vital('TEMP')?.toString() ?? '37.5';
  });

  readonly vital_spo2 = computed(() => {
    return this.extraer_valor_vital('SATO2')?.toString() ?? '97';
  });

  readonly vital_glucosa = computed(() => {
    return this.extraer_valor_vital('GLUCOSA')?.toString() ?? '-';
  });

  readonly fecha_ultima_evaluacion = computed(() => {
    return this.detalle().fecha_hora_ingreso || this.formatoFechaHoraActual();
  });

  readonly diagnostico_previo = computed(() => {
    return (
      this.detalle().motivo_ingreso ||
      this.detalle().motivo_consulta ||
      'Dolor abdominal no especificado'
    );
  });

  readonly nombre_medico_tratante = computed(() => {
    return this.detalle().medico_tratante?.nombre_completo || null;
  });

  ngOnInit(): void {
    this.cargar_evoluciones();
  }

  cargar_evoluciones(): void {
    const atencion_id = this.detalle().atencion_id;
    if (!atencion_id) return;

    this.cargando_evoluciones.set(true);
    this.evolucionMedicaService
      .obtener_evoluciones(atencion_id)
      .pipe(finalize(() => this.cargando_evoluciones.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.aplicar_contexto_evolucion(data),
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudieron cargar las evoluciones médicas.',
          ),
      });
  }

  readonly vista_documento = signal(false);
  readonly eva_dolor = signal(0);

  readonly eva_color = computed<PaletteColor>(() => {
    const val = this.eva_dolor();
    if (val >= 7) return 'danger';
    if (val >= 4) return 'warning';
    return 'success';
  });

  readonly eva_descripcion = computed<string>(() => {
    const val = this.eva_dolor();
    if (val === 0) return 'Sin dolor (0)';
    if (val <= 3) return `Dolor leve (${val}/10)`;
    if (val <= 6) return `Dolor moderado (${val}/10)`;
    return `Dolor severo (${val}/10)`;
  });

  progress_bar_classes(color: PaletteColor): string {
    return this.utilService.progress_bar_classes(color);
  }

  actualizar_eva(valor: unknown): void {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      this.eva_dolor.set(0);
      return;
    }
    this.eva_dolor.set(Math.max(0, Math.min(10, Math.round(numero))));
  }

  insertar_vitales_a_objetivo(): void {
    const linea = `PA: ${this.vital_pa()} mmHg · FC: ${this.vital_fc()} lpm · FR: ${this.vital_fr()} rpm · T°: ${this.vital_temp()} °C · SpO2: ${this.vital_spo2()}%`;
    const actual = this.objetivo().trim();
    if (!actual.includes(linea)) {
      this.objetivo.set(actual ? `${linea}\n${actual}` : linea);
    }
  }

  insertar_diagnosticos_a_analisis(): void {
    const dxs = this.diagnosticos_registrados()
      .map((d) => `${d.codigo} - ${d.descripcion}`)
      .join('\n');
    if (!dxs) return;
    const actual = this.analisis().trim();
    if (!actual.includes(dxs)) {
      this.analisis.set(actual ? `${actual}\n${dxs}` : dxs);
    }
  }

  insertar_laboratorios_a_objetivo(): void {
    const labs = this.ordenes_laboratorio()
      .map((o) => `${o.servicio_nombre || o.servicio_codigo} (${o.estado_laboratorio_nombre})`)
      .join('\n');
    if (!labs) return;
    const actual = this.objetivo().trim();
    if (!actual.includes(labs)) {
      this.objetivo.set(actual ? `${actual}\n${labs}` : labs);
    }
  }

  insertar_todo_clinico(): void {
    this.insertar_vitales_a_objetivo();
    this.insertar_laboratorios_a_objetivo();
    this.insertar_diagnosticos_a_analisis();
  }

  iniciar_nueva_evolucion(): void {
    this.fecha_hora.set(this.formatoFechaHoraActual());
    this.vista_documento.set(false);
    this.modo.set('nueva');
  }

  volver_al_resumen(): void {
    this.modo.set('resumen');
  }

  guardar_nueva_evolucion(): void {
    if (this.guardando_evolucion()) return;

    const subjetivo = this.subjetivo().trim();
    const objetivo = this.objetivo().trim();
    const analisis = this.analisis().trim();
    const plan = this.plan().trim();

    if (!subjetivo || !objetivo || !analisis || !plan) {
      this.utilService.mostrar_error(
        'Complete Subjetivo, Objetivo, Análisis y Plan antes de guardar la evolución.',
      );
      return;
    }

    this.guardando_evolucion.set(true);
    this.evolucionMedicaService
      .guardar_evolucion({
        atencion_id: this.detalle().atencion_id,
        motivo: this.motivo().trim() || null,
        subjetivo,
        objetivo,
        analisis,
        plan,
        observaciones: this.observacion_objetivo().trim() || null,
      })
      .pipe(finalize(() => this.guardando_evolucion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.aplicar_contexto_evolucion(data);
          this.limpiar_formulario_evolucion();
          this.modo.set('resumen');
          this.utilService.mostrar_alerta(
            message ?? 'Evolución médica registrada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo registrar la evolución médica.',
          ),
      });
  }

  private aplicar_contexto_evolucion(contexto: EvolucionMedicaContexto | null | undefined): void {
    this.evaluacion_medica_resumen.set(contexto?.evaluacion_medica ?? null);
    this.evoluciones.set(contexto?.evoluciones ?? []);
  }

  private limpiar_formulario_evolucion(): void {
    this.motivo.set('');
    this.subjetivo.set('');
    this.interrogatorio_antecedentes.set('');
    this.objetivo.set('');
    this.objetivo_interrogatorio.set('');
    this.fecha_objetivo.set('');
    this.plazo_dias.set(null);
    this.resultado_esperado.set(null);
    this.observacion_objetivo.set('');
    this.analisis.set('');
    this.analisis_juicio_clinico.set('');
    this.plan.set('');
    this.eva_dolor.set(0);
    this.soap_tab_activo.set('subjetivo');
  }

  actualizar_campo(
    campo:
      | 'motivo'
      | 'subjetivo'
      | 'interrogatorio_antecedentes'
      | 'objetivo'
      | 'objetivo_interrogatorio'
      | 'observacion_objetivo'
      | 'analisis'
      | 'analisis_juicio_clinico'
      | 'plan'
      | 'justificacion',
    valor: unknown,
  ): void {
    const texto = String(valor ?? '');
    switch (campo) {
      case 'motivo':
        this.motivo.set(texto);
        break;
      case 'subjetivo':
        this.subjetivo.set(texto);
        break;
      case 'interrogatorio_antecedentes':
        this.interrogatorio_antecedentes.set(texto);
        break;
      case 'objetivo':
        this.objetivo.set(texto);
        break;
      case 'objetivo_interrogatorio':
        this.objetivo_interrogatorio.set(texto);
        break;
      case 'observacion_objetivo':
        this.observacion_objetivo.set(texto);
        break;
      case 'analisis':
        this.analisis.set(texto);
        break;
      case 'analisis_juicio_clinico':
        this.analisis_juicio_clinico.set(texto);
        break;
      case 'plan':
        this.plan.set(texto);
        break;
      case 'justificacion':
        this.justificacion_conducta.set(texto);
        break;
    }
  }

  agregar_texto_macro(
    campo: 'motivo' | 'subjetivo' | 'objetivo' | 'analisis' | 'plan' | 'justificacion',
    texto: string,
  ): void {
    const mapa = {
      motivo: this.motivo,
      subjetivo: this.subjetivo,
      objetivo: this.objetivo,
      analisis: this.analisis,
      plan: this.plan,
      justificacion: this.justificacion_conducta,
    } as const;
    const target = mapa[campo];
    const actual = target().trim();
    if (actual.includes(texto)) return;
    target.set(actual ? `${actual} ${texto}` : texto);
  }

  aplicar_macro_estable(): void {
    if (!this.motivo().trim()) {
      this.motivo.set('Control evolutivo');
    }
    if (!this.subjetivo().trim()) {
      this.subjetivo.set('Paciente refiere sentirse estable, sin nuevas molestias.');
    }
    if (!this.objetivo().trim()) {
      this.objetivo.set('LOTEP, AREG, hemodinámicamente estable, afebril, sin signos de alarma.');
    }
    if (!this.analisis().trim()) {
      this.analisis.set('Evolución clínica estacionaria / favorable, sin descompensación aguda.');
    }
    if (!this.plan().trim()) {
      this.plan.set('Continuar manejo médico instaurado y monitoreo clínico.');
    }
    if (!this.justificacion_conducta().trim()) {
      this.justificacion_conducta.set('Paciente estable, continúa observación y control evolutivo.');
    }
  }

  seleccionar_tipo_reevaluacion(value: SelectValue): void {
    if (value !== null && value !== '') {
      this.tipo_reevaluacion.set(String(value));
    }
  }

  seleccionar_conducta(conducta: string): void {
    this.conducta_destino.set(conducta);
  }

  actualizar_fecha_objetivo(valor: string | number | Date | null | undefined): void {
    if (valor instanceof Date) {
      this.fecha_objetivo.set(valor.toISOString().slice(0, 10));
      return;
    }
    this.fecha_objetivo.set(valor !== null && valor !== undefined ? String(valor) : '');
  }

  actualizar_plazo_dias(value: SelectValue): void {
    this.plazo_dias.set(value !== null && value !== '' ? Number(value) : null);
  }

  actualizar_resultado_esperado(value: SelectValue): void {
    this.resultado_esperado.set(value !== null && value !== '' ? String(value) : null);
  }

  actualizar_diagnostico_select(value: SelectValue): void {
    const id = value ? Number(value) : null;
    if (id === null) {
      this.diagnostico_selector_id.set(null);
      return;
    }

    this.diagnosticos_reevaluacion_ids.update((actual) =>
      actual.includes(id) ? actual : [...actual, id],
    );
    this.diagnostico_selector_id.set(null);
  }

  quitar_diagnostico_seleccionado(diagnostico_id: number): void {
    this.diagnosticos_reevaluacion_ids.update((actual) =>
      actual.filter((id) => id !== diagnostico_id),
    );
  }

  abrir_modal_otro_diagnostico(): void {
    this.tabDiagnosticos()?.abrir_modal();
  }

  seleccionar_soap_tab(tabId: string): void {
    if (
      tabId === 'subjetivo' ||
      tabId === 'objetivo' ||
      tabId === 'analisis' ||
      tabId === 'plan'
    ) {
      this.soap_tab_activo.set(tabId);
    }
  }

  abrir_orden_rapida(tipo: string): void {
    this.orden_rapida_tipo.set(tipo);
    this.orden_rapida_descripcion.set('');
  }

  cerrar_orden_rapida(): void {
    this.orden_rapida_tipo.set(null);
    this.orden_rapida_descripcion.set('');
  }

  confirmar_orden_rapida(): void {
    const tipo = this.orden_rapida_tipo();
    const descripcion = this.orden_rapida_descripcion().trim();
    if (!tipo || !descripcion) return;

    this.ordenes.update((prev) => [
      ...prev,
      {
        numero: prev.length + 1,
        tipo,
        descripcion,
        estado: 'Pendiente',
      },
    ]);
    this.cerrar_orden_rapida();
  }

  eliminar_orden(index: number): void {
    this.ordenes.update((prev) =>
      prev.filter((_, i) => i !== index).map((item, idx) => ({ ...item, numero: idx + 1 })),
    );
  }

  on_guardar_borrador(): void {
    this.guardarBorrador.emit(this.obtener_payload());
  }

  on_firmar_registrar(): void {
    this.firmarRegistrar.emit(this.obtener_payload());
  }

  private obtener_payload(): Record<string, unknown> {
    return {
      fecha_hora: this.fecha_hora(),
      medico_responsable: this.medico_responsable(),
      tipo_reevaluacion: this.tipo_reevaluacion(),
      motivo: this.motivo(),
      subjetivo: this.subjetivo(),
      interrogatorio_antecedentes: this.interrogatorio_antecedentes(),
      objetivo: this.objetivo(),
      objetivo_interrogatorio: this.objetivo_interrogatorio(),
      fecha_objetivo: this.fecha_objetivo(),
      plazo_dias: this.plazo_dias(),
      resultado_esperado: this.resultado_esperado(),
      observacion_objetivo: this.observacion_objetivo(),
      analisis: this.analisis(),
      analisis_juicio_clinico: this.analisis_juicio_clinico(),
      plan: this.plan(),
      conducta_destino: this.conducta_destino(),
      justificacion_conducta: this.justificacion_conducta(),
      diagnosticos: this.diagnosticosSeleccionados(),
      ordenes: this.ordenes(),
    };
  }

  private formatoFechaHoraActual(): string {
    const ahora = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dia = pad(ahora.getDate());
    const mes = pad(ahora.getMonth() + 1);
    const anio = ahora.getFullYear();
    const hora = pad(ahora.getHours());
    const min = pad(ahora.getMinutes());
    return `${dia}/${mes}/${anio} ${hora}:${min}`;
  }
}
