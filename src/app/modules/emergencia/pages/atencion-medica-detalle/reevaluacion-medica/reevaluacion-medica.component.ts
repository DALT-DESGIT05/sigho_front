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
import { finalize } from 'rxjs';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { AltaPacienteService } from '../../../../../services/hospitalizacion/alta-paciente.service';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { DestinoEgreso } from '../../../../../interfaces/hospitalizacion/alta-paciente.interface';
import {
  MotivoHospitalizacion,
  OrdenHospitalizacion,
  ServicioDestinoHospitalizacion,
  TipoDietaHospitalizacion,
  TipoEstanciaHospitalizacion,
} from '../../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { LoadingService } from '../../../../../services/loading.service';
import { SelectOption, SelectValue } from '../../../../../components/select/select.component';
import { TabItem, TabsComponent } from '../../../../../components/tabs/tabs.component';
import { Diagnostico, TipoDiagnostico } from '../../../../../interfaces/emergencia/diagnostico.interface';
import { CatalogoParametroClinico } from '../../../../../interfaces/emergencia/catalogo-emergencia.interface';
import { OrdenLaboratorio } from '../../../../../interfaces/laboratorio/laboratorio.interface';
import { PrioridadOrdenMedica, ServicioLaboratorio } from '../../../../../interfaces/emergencia/triaje.interface';
import { CatalogoEmergenciaService } from '../../../../../services/emergencia/catalogo-emergencia.service';
import { estado_desde_maestro } from '../../../utils/rango-signo-vital.util';
import {
  EvaluacionMedicaResumen,
  EvaluacionMedicaHistorial,
  EvolucionMedica,
  EvolucionMedicaContexto,
} from '../../../../../interfaces/emergencia/evolucion-medica.interface';
import { PaletteColor } from '../../../../../interfaces/util.interface';
import { ControlVitalHistorial } from '../../../../../interfaces/emergencia/signos-vitales.interface';
import {
  AlergiaPaciente,
  DetalleAtencionResponse,
  EstadoExamenRegional,
  ExamenRegional,
  FuncionBiologica,
  TriajeDetalleRequest,
} from '../../../../../interfaces/emergencia/triaje.interface';
import {
  CondicionEvolutiva,
  EvaluacionMedicaData,
  TipoReevaluacion,
} from '../../../../../interfaces/emergencia/evaluacion.interface';
import { EvolucionMedicaService } from '../../../../../services/emergencia/evolucion-medica.service';
import { EvaluacionService } from '../../../../../services/emergencia/evaluacion.service';
import { UtilService } from '../../../../../services/util.service';
import { TITLE_MODAL } from '../../../../../config/constants';
import { EmergencyPatientCardComponent } from '../emergency-patient-card/emergency-patient-card.component';
import {
  DiagnosticoItemPayload,
  TabDiagnosticosComponent,
} from '../medical-tabs/tab-diagnosticos/tab-diagnosticos.component';
import {
  EnfermedadActualV2Payload,
  TabEnfermedadV2Component,
} from '../medical-tabs/tab-enfermedad-v2/tab-enfermedad-v2.component';
import { TabEvaluacionComponent } from '../medical-tabs/tab-evaluacion/tab-evaluacion.component';
import { TabRecetaComponent } from '../medical-tabs/tab-receta/tab-receta.component';
import { TabLaboratorioComponent } from '../medical-tabs/tab-laboratorio/tab-laboratorio.component';
import {
  GuardarHospitalizacionPayload,
  TabHospitalizacionComponent,
} from '../medical-tabs/tab-hospitalizacion/tab-hospitalizacion.component';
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

const TIPO_REEVALUACION_POR_DEFECTO = 'Evolución clínica';


function formatearGruposPorEstado(items: readonly { estado: string; etiqueta: string }[]): string {
  const grupos = new Map<string, string[]>();
  for (const { estado, etiqueta } of items) {
    if (!estado || !etiqueta) continue;
    grupos.set(estado, [...(grupos.get(estado) ?? []), etiqueta]);
  }
  return [...grupos]
    .map(([estado, etiquetas]) => `${estado} (${etiquetas.join(', ')})`)
    .join(' ');
}

function formatearFuncionesBiologicas(
  items: readonly {
    nombre: string;
    observacion?: string | null;
    estado?: string | null;
    estado_nombre?: string | null;
  }[],
): string {
  return formatearGruposPorEstado(
    items.map((funcion) => ({
      estado: funcion.estado_nombre?.trim() || funcion.estado?.trim() || '',
      etiqueta: funcion.observacion?.trim()
        ? `${funcion.nombre}: ${funcion.observacion.trim()}`
        : funcion.nombre,
    })),
  );
}

function formatearExamenesRegionales(
  items: readonly ExamenRegional[],
): string {
  return items
    .filter((examen) => examen.estado_nombre || examen.observacion)
    .map((examen) => {
      const observacion = examen.observacion?.trim();
      return `${examen.nombre}: ${examen.estado_nombre ?? 'Sin estado'}${observacion ? ` — ${observacion}` : ''}`;
    })
    .join('\n');
}

interface EvolucionTimelineItem {
  id: string;
  fecha_orden: string;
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
    AlertDialogComponent,
    ButtonComponent,
    LabelComponent,
    ModalComponent,
    TextAreaComponent,
    TabsComponent,
    EmergencyPatientCardComponent,
    TabDiagnosticosComponent,
    TabEnfermedadV2Component,
    TabEvaluacionComponent,
    TabRecetaComponent,
    TabLaboratorioComponent,
    TabHospitalizacionComponent,
    SignosVitalesHistorialComponent,
  ],
  templateUrl: './reevaluacion-medica.component.html',
  styleUrl: './reevaluacion-medica.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReevaluacionMedicaComponent implements OnInit {
  private readonly evolucionMedicaService = inject(EvolucionMedicaService);
  private readonly altaPacienteService = inject(AltaPacienteService);
  private readonly catalogoEmergenciaService = inject(CatalogoEmergenciaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly parametros_clinicos = signal<CatalogoParametroClinico[]>([]);
  private readonly utilService = inject(UtilService);
  private readonly loadingService = inject(LoadingService);

  constructor() {
    let activo = false;
    effect(() => {
      const cargando = this.cargando_resumen();
      if (cargando && !activo) {
        activo = true;
        this.loadingService.iniciar();
      } else if (!cargando && activo) {
        activo = false;
        this.loadingService.finalizar();
      }
    });
    this.destroyRef.onDestroy(() => {
      if (activo) {
        this.loadingService.finalizar();
      }
    });

    effect(() => {
      const evaluacion = this.evaluacion_form();
      if (evaluacion.id_tipo_nota !== 4 || !evaluacion.id_eva_medica) {
        return;
      }

      untracked(() => this.restaurar_reevaluacion_persistida(evaluacion));
    });

    effect(() => {
      const funciones = this.funciones_biologicas();
      if (funciones.length > 0) {
        this.funciones_biologicas_actuales.set(funciones.map((funcion) => ({ ...funcion })));
      }
    });

    effect(() => {
      const eva = this.eva_persistida();
      if (eva !== null) {
        this.eva_dolor.set(Math.max(0, Math.min(10, Math.round(eva))));
      }
    });
  }

  readonly modo = signal<'resumen' | 'nueva'>('resumen');
  readonly filtro_evoluciones = signal<'todas' | 'medica' | 'ingreso'>('todas');
  readonly evolucion_seleccionada_id = signal<string | null>(null);
  readonly cargando_evoluciones = signal(false);
  readonly evaluacion_medica_resumen = signal<EvaluacionMedicaResumen | null>(null);
  readonly evoluciones = signal<EvolucionMedica[]>([]);
  readonly evaluaciones_medicas = signal<EvaluacionMedicaHistorial[]>([]);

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
    const idsEvaluaciones = new Set(
      this.evaluaciones_medicas().map((evaluacion) => evaluacion.id_eva_medica),
    );
    const items: EvolucionTimelineItem[] = this.evoluciones()
      .filter((ev) => !idsEvaluaciones.has(ev.id_eva_medica))
      .map((ev) => ({
      id: `evol-${ev.id_evolucion}`,
      fecha_orden: ev.fecha_hora || ev.fecha_registro,
      tipo: 'MÉDICA',
      tipo_etiqueta: 'Evolución Médica',
      fecha_hora: this.formatear_fecha_corta(ev.fecha_hora || ev.fecha_registro),
      profesional: medicoDefault,
      subjetivo: ev.subjetivo || 'Sin registro.',
      objetivo: ev.objetivo || 'Sin registro.',
      analisis: ev.analisis || 'Sin registro.',
      plan: ev.plan || 'Sin registro.',
      }));

    this.evaluaciones_medicas()
      .filter((evaluacion) => evaluacion.id_tipo_nota === 4)
      .forEach((evaluacion) => {
        items.push({
          id: `reevaluacion-${evaluacion.id_eva_medica}`,
          fecha_orden: evaluacion.fecha_hora || '',
          tipo: 'MÉDICA',
          tipo_etiqueta: 'Reevaluación Médica',
          fecha_hora: this.formatear_fecha_corta(evaluacion.fecha_hora),
          profesional: medicoDefault,
          subjetivo: [evaluacion.motivo_consulta, evaluacion.anamnesis, evaluacion.signos_y_sintomas, evaluacion.relato]
            .filter(Boolean)
            .join('\n') || 'Sin registro.',
          objetivo: evaluacion.examen_regional || 'Sin registro.',
          analisis: [evaluacion.hallazgos_clinicos, evaluacion.conclusiones_medicas]
            .filter(Boolean)
            .join('\n') || 'Sin registro.',
          plan: evaluacion.plan_tratamiento || 'Sin registro.',
        });
      });

    const evalIni = this.evaluacion_medica_resumen();
    if (evalIni) {
      const form = this.evaluacion_inicial();
        const motivo = form?.motivo_consulta || evalIni.motivo_consulta || '—';
      const tiempo = form?.tiempo_enfermedad || '—';
      const sintomas = form?.signos_y_sintomas || evalIni.signos_y_sintomas || '';
      const anamnesis = (form?.anamnesis || '').trim();
      const relato = (form?.relato || '').trim();
      const hallazgosClinicos = (form?.hallazgos_clinicos || '').trim();
      const conclusionesMedicas = (form?.conclusiones_medicas || '').trim();

      const fbTexto = formatearFuncionesBiologicas(this.funciones_biologicas_iniciales()) || '—';

      const lineas = [
        `Motivo de Consulta: ${motivo}`,
        `Tiempo de Enfermedad: ${tiempo}`,
        sintomas ? `Síntomas: ${sintomas}` : 'Síntomas: —',
        anamnesis ? `Anamnesis: ${anamnesis}` : '',
        `Funciones Biológicas: ${fbTexto}`,
        ...(relato ? [`Paciente Refiere: ${relato}`] : []),
      ];
      const subjetivoIni = lineas.join('\n');

      const vitalesTexto =
        this.signos_vitales().length > 0
          ? `Signos Vitales: PA: ${this.vital_pa()} mmHg · FC: ${this.vital_fc()} lpm · FR: ${this.vital_fr()} rpm · T°: ${this.vital_temp()} °C · SpO₂: ${this.vital_spo2()}%`
          : '';

      const esTexto = form?.tipo_reg_evaluac === 2;
      const examenClinicoTexto = (form?.examen_regional || '').trim();

      const regionalTexto = esTexto
        ? examenClinicoTexto
        : formatearGruposPorEstado(
            this.examenes_regionales_iniciales().map((ex) => ({
              estado: ex.estado_nombre?.trim() ?? '',
              etiqueta: ex.observacion?.trim()
                ? `${ex.nombre}: ${ex.observacion.trim()}`
                : ex.nombre,
            })),
          );
      const regionalLinea = regionalTexto ? `Examen Regional: ${regionalTexto}` : '';

      const objetivoLineas = [
        vitalesTexto,
        !esTexto && examenClinicoTexto ? `Examen Clínico: ${examenClinicoTexto}` : '',
        regionalLinea,
      ].filter(Boolean);
      const objetivoIni = objetivoLineas.join('\n');

      const dxPrincipales: string[] = [];
      const dxSecundarios: string[] = [];
      for (const dx of this.diagnosticos_registrados()) {
        const texto = `${dx.codigo} - ${dx.descripcion}`;
        const esPri =
          dx.clasificacion_codigo?.toUpperCase() === 'PRI' ||
          dx.clasificacion_nombre?.trim().toUpperCase() === 'PRINCIPAL';
        if (esPri) {
          dxPrincipales.push(texto);
        } else {
          dxSecundarios.push(texto);
        }
      }
      const analisisLineas = [
        dxPrincipales.length > 0 ? `Principal: ${dxPrincipales.join('; ')}` : '',
        dxSecundarios.length > 0 ? `Secundario: ${dxSecundarios.join('; ')}` : '',
        hallazgosClinicos ? `Hallazgos Clínicos: ${hallazgosClinicos}` : '',
        conclusionesMedicas ? `Conclusiones Médicas: ${conclusionesMedicas}` : '',
      ].filter(Boolean);

      const ordenesPlan = this.ordenes_laboratorio()
        .map((o) => o.servicio_nombre || o.servicio_codigo)
        .filter(Boolean)
        .join(', ');
      const planLineas = [
        `Órdenes Médicas: ${ordenesPlan || '—'}`,
        'Medicamento: —',
        evalIni.plan_tratamiento ? `Indicaciones: ${evalIni.plan_tratamiento}` : '',
      ].filter(Boolean);

      items.push({
        id: `ingreso-${evalIni.id_eva_medica}`,
        fecha_orden: evalIni.fecha_hora || '',
        tipo: 'INGRESO',
        tipo_etiqueta: 'Evaluación Inicial',
        fecha_hora: this.formatear_fecha_corta(
          evalIni.fecha_hora || this.fecha_ultima_evaluacion(),
        ),
        profesional: medicoDefault,
        subjetivo: subjetivoIni || 'Sin registro.',
        objetivo: objetivoIni || 'Evaluación clínica inicial registrada.',
        analisis: analisisLineas.join('\n'),
        plan: planLineas.join('\n'),
      });
    }

    return items.sort((a, b) => a.fecha_orden.localeCompare(b.fecha_orden));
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

  readonly cargando_resumen = computed(
    () =>
      this.cargando_evoluciones() ||
      this.cargando_signos_vitales() ||
      this.cargando_diagnosticos() ||
      this.cargando_laboratorio() ||
      this.cargando_examenes_regionales(),
  );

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
  readonly catalogo_laboratorio = input<readonly ServicioLaboratorio[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  readonly cargando_laboratorio = input(false);
  readonly guardando_laboratorio = input(false);
  readonly evaluacion_form = input.required<EvaluacionMedicaData>();
  readonly evaluacion_inicial = input.required<EvaluacionMedicaData>();
  readonly condiciones_evolutivas = input<readonly { value: CondicionEvolutiva; label: string }[]>([]);
  readonly tipos_reevaluacion = input<readonly TipoReevaluacion[]>([]);
  readonly funciones_biologicas = input<readonly FuncionBiologica[]>([]);
  readonly funciones_biologicas_iniciales = input<readonly FuncionBiologica[]>([]);
  readonly funciones_biologicas_actuales = signal<FuncionBiologica[]>([]);
  readonly examenes_regionales = input<readonly ExamenRegional[]>([]);
  readonly examenes_regionales_iniciales = input<readonly ExamenRegional[]>([]);
  readonly estados_examen_regional = input<readonly EstadoExamenRegional[]>([]);
  readonly cargando_examenes_regionales = input(false);
  readonly guardando_evaluacion_medica = input(false);
  readonly evaluacion_registrada = input(false);

  readonly volver = output<void>();
  readonly guardarBorrador = output<Record<string, unknown>>();
  readonly firmarRegistrar = output<Record<string, unknown>>();
  readonly registrarControlVitales = output<void>();
  readonly registrarSignosVitales = output<{
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
    eva_medica_id?: number | null;
  }>();
  readonly actualizarSignosVitales = output<{
    control_vital_id: number;
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
    eva_medica_id?: number | null;
  }>();
  readonly eliminarSignosVitales = output<ControlVitalHistorial>();
  readonly eliminarDiagnostico = output<number>();
  readonly guardarDiagnostico = output<DiagnosticoItemPayload[]>();
  readonly actualizarDiagnostico = output<{
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number | null;
    observacion: string;
    situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
    cie10_mod_id?: number | null;
    eva_medica_id?: number | null;
  }>();
  readonly actualizarCampoEvaluacion = output<{
    campo: keyof EvaluacionMedicaData;
    event: Event;
  }>();
  readonly tipoRegionalActualizado = output<1 | 2>();
  readonly solicitarGuardadoEvaluacion = output<Event>();
  readonly actualizarCondicionEvolutiva = output<CondicionEvolutiva>();
  readonly solicitar_alta_ambulatoria = output<void>();
  readonly solicitar_carga_hospitalizacion = output<void>();
  readonly guardarHospitalizacion = output<GuardarHospitalizacionPayload>();
  readonly guardarLaboratorio = output<{
    prioridad_id: number;
    diagnostico_id: number;
    servicios: string[];
  }>();
  readonly emitirHospitalizacion = output<void>();
  readonly eliminarHospitalizacion = output<number>();
  readonly abrirModalDiagnosticoHospitalizacion = output<void>();

  readonly destinos_terapeuticos = signal<DestinoEgreso[]>([]);
  readonly destino_terapeutico_seleccionado = signal<number | null>(null);
  readonly tipo_estancia_codigo_hospitalizacion_modal = signal<string | null>(null);
  private readonly modal_hospitalizacion = viewChild<ModalComponent>('modalHospitalizacion');
  private readonly tab_hospitalizacion_modal = viewChild<TabHospitalizacionComponent>(
    'tabHospitalizacionModal',
  );
  private readonly modal_resultados = viewChild<ModalComponent>('modalResultados');
  readonly ordenes_hospitalizacion = input<readonly OrdenHospitalizacion[]>([]);
  readonly motivos_hospitalizacion = input<readonly MotivoHospitalizacion[]>([]);
  readonly tipos_estancia_hospitalizacion = input<readonly TipoEstanciaHospitalizacion[]>([]);
  readonly servicios_destino_hospitalizacion = input<readonly ServicioDestinoHospitalizacion[]>([]);
  readonly tipos_dieta_hospitalizacion = input<readonly TipoDietaHospitalizacion[]>([]);
  readonly cargando_hospitalizacion = input(false);
  readonly guardando_hospitalizacion = input(false);

  seleccionar_destino_terapeutico(id_egreso: number): void {
    this.destino_terapeutico_seleccionado.set(id_egreso);

    const destino = this.destinos_terapeuticos().find((item) => item.id_egreso === id_egreso);
    if (destino?.cod_egreso === 'DOM') {
      this.solicitar_alta_ambulatoria.emit();
      return;
    }

    const destino_nombre = destino?.nomb_egreso?.toLocaleUpperCase() ?? '';
    const es_sala_observacion =
      destino_nombre.includes('OBSERVACIÓN') || destino_nombre.includes('OBSERVACION');
    const es_hospitalizacion = destino?.cod_egreso === 'HOS';

    if (es_sala_observacion || es_hospitalizacion) {
      this.tipo_estancia_codigo_hospitalizacion_modal.set(
        es_sala_observacion ? 'OBSERVACION' : 'PISO',
      );
      this.solicitar_carga_hospitalizacion.emit();
      this.modal_hospitalizacion()?.open();
    }
  }

  cerrar_modal_hospitalizacion(): void {
    this.modal_hospitalizacion()?.close();
  }

  abrir_modal_resultados(): void {
    this.modal_resultados()?.open();
  }

  formatear_nombre_destino(nombre: string, codigo?: string): string {
    if (codigo === 'DOM') {
      return 'Alta';
    }

    const preposiciones = new Set(['a', 'al', 'con', 'de', 'del', 'en', 'la', 'las', 'los', 'para', 'por', 'y']);

    return nombre
      .trim()
      .toLocaleLowerCase('es-PE')
      .split(/\s+/)
      .map((palabra, indice) => {
        if (indice > 0 && preposiciones.has(palabra)) {
          return palabra;
        }

        return palabra.charAt(0).toLocaleUpperCase('es-PE') + palabra.slice(1);
      })
      .join(' ');
  }

  icono_destino_terapeutico(cod_egreso: string): string {
    return {
      DOM: 'fa-solid fa-house',
      HOS: 'fa-solid fa-bed-pulse',
      REF: 'fa-solid fa-share-from-square',
      MOR: 'fa-solid fa-heart-crack',
    }[cod_egreso] ?? 'fa-solid fa-location-dot';
  }

  readonly fecha_hora = signal(this.formatoFechaHoraActual());
  readonly medico_responsable = signal('Médico tratante');
  readonly tipo_reevaluacion = signal('');
  readonly motivo = signal('');

  readonly subjetivo = signal('');
  readonly interrogatorio_antecedentes = signal('');
  readonly objetivo = signal('');
  readonly objetivo_interrogatorio = signal('');
  readonly observacion_objetivo = signal('');
  readonly analisis = signal('');
  readonly analisis_juicio_clinico = signal('');
  readonly condicion_evolutiva = signal<CondicionEvolutiva | null>(null);
  readonly sintesis_clinica = signal('');
  readonly plan = signal('');
  readonly soap_tab_activo = signal<'subjetivo' | 'objetivo' | 'analisis' | 'plan'>('subjetivo');

  readonly subjetivo_guardado = signal(false);
  readonly objetivo_guardado = signal(false);
  readonly analisis_guardado = signal(false);
  readonly reevaluacion_id = signal<number | null>(null);
  readonly guardando_pestana = signal(false);

  readonly soap_tabs = computed<readonly TabItem[]>(() => [
    { id: 'subjetivo', label: 'S — Subjetivo' },
    { id: 'objetivo', label: 'O — Objetivo', disabled: !this.subjetivo_guardado() },
    { id: 'analisis', label: 'A — Análisis', disabled: !this.objetivo_guardado() },
    { id: 'plan', label: 'P — Plan Terapéutico', disabled: !this.analisis_guardado() },
  ]);

  readonly soap_tabs_completados = computed<string[]>(() => {
    const completados: string[] = [];
    if (this.subjetivo().trim()) completados.push('subjetivo');
    if (this.objetivo().trim()) completados.push('objetivo');
    if (this.analisis().trim() || this.sintesis_clinica().trim()) completados.push('analisis');
    if (this.plan().trim()) completados.push('plan');
    return completados;
  });

  readonly ordenes = signal<OrdenReevaluacion[]>([]);

  private readonly tabDiagnosticos = viewChild<TabDiagnosticosComponent>('tabDiagnosticos');
  private readonly alerta_dialog = viewChild.required<AlertDialogComponent>('alerta_dialog');

  private mostrar_alerta_error(mensaje: string): void {
    void this.alerta_dialog().open({
      tipo: 'error',
      titulo: TITLE_MODAL,
      mensaje,
    });
  }

  private mostrar_alerta_exito(mensaje: string): void {
    void this.alerta_dialog().open({
      tipo: 'success',
      titulo: TITLE_MODAL,
      mensaje,
    });
  }
  private readonly tabEnfermedad = viewChild(TabEnfermedadV2Component);
  private readonly evaluacionService = inject(EvaluacionService);
  readonly evaluacion_reevaluacion = signal<EvaluacionMedicaData>({
    tiempo_enfermedad: '',
    motivo_consulta: '',
    anamnesis: '',
    examen_regional: '',
    signos_y_sintomas: '',
    relato: '',
    tipo_reg_evaluac: 2,
  });
  readonly examenes_regionales_reevaluacion = signal<ExamenRegional[]>([]);
  readonly diagnosticos_reevaluacion_ids = signal<number[]>([]);
  readonly diagnostico_selector_id = signal<number | null>(null);
  readonly funciones_biologicas_reevaluacion_iniciales = computed(() =>
    this.funciones_biologicas_actuales().map((funcion) => ({
      id: String(funcion.funcion_id),
      nombre: funcion.nombre,
      estado:
        funcion.estado_codigo === 'AUMEN'
          ? ('AUMENTADO' as const)
          : funcion.estado_codigo === 'DISMIN'
            ? ('DISMINUIDO' as const)
            : ('CONSERVADO' as const),
      observacion: funcion.observacion ?? '',
    })),
  );
  readonly formulario_subjetivo_reevaluacion = computed<EvaluacionMedicaData>(() => ({
    ...this.evaluacion_reevaluacion(),
    signos_y_sintomas: this.extraer_sintomas_de_anamnesis(
      this.evaluacion_reevaluacion().anamnesis ||
        this.evaluacion_reevaluacion().signos_y_sintomas,
    ),
  }));
  private ids_diagnosticos_previos: number[] = [];

  private readonly es_diagnostico_principal = (dx: Diagnostico): boolean =>
    dx.clasificacion_codigo?.toUpperCase() === 'PRI' ||
      dx.clasificacion_nombre?.trim().toUpperCase() === 'PRINCIPAL';

  private extraer_sintomas_de_anamnesis(anamnesis: string | null | undefined): string {
    const valor = anamnesis?.trim() ?? '';
    if (!valor) {
      return '';
    }

    return valor.split(/(?:\r?\n|\s+)Motivo de consulta:/i, 1)[0].trim();
  }

  readonly diagnostico_principal = computed(
    () => this.diagnosticos_registrados().find((d) => this.es_diagnostico_principal(d)) ?? null,
  );

  readonly diagnosticosSeleccionados = computed<Diagnostico[]>(() => {
    const map = new Map(this.diagnosticos_registrados().map((d) => [d.diagnostico_id, d]));
    return this.diagnosticos_reevaluacion_ids()
      .map((id) => map.get(id))
      .filter((d): d is Diagnostico => d !== undefined)
      .sort(
        (a, b) =>
          Number(this.es_diagnostico_principal(b)) - Number(this.es_diagnostico_principal(a)),
      );
  });

  readonly diagnosticosOptions = computed<SelectOption[]>(() => {
    const seleccionados = new Set(this.diagnosticos_reevaluacion_ids());
    const list = this.diagnosticos_registrados()
      .filter((d) => !seleccionados.has(d.diagnostico_id))
      .sort(
        (a, b) =>
          Number(this.es_diagnostico_principal(b)) - Number(this.es_diagnostico_principal(a)),
      );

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
       const ids_persistidos = lista
         .filter((d) => d.cie10_mod_id !== null)
         .map((d) => d.diagnostico_id);
      const nuevosIds = actualesIds.filter((id) => !this.ids_diagnosticos_previos.includes(id));

       if (ids_persistidos.length > 0) {
         this.diagnosticos_reevaluacion_ids.set(ids_persistidos);
       } else if (
        this.ids_diagnosticos_previos.length === 0 &&
        this.diagnosticos_reevaluacion_ids().length === 0
      ) {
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

  readonly formulario_completo = computed(() => {
    return Boolean(
      this.motivo().trim() &&
      this.subjetivo().trim() &&
      this.objetivo().trim() &&
       (this.analisis().trim() || this.sintesis_clinica().trim()) &&
      this.plan().trim(),
    );
  });

  private hay_cambios_sin_guardar(): boolean {
    return Boolean(
      (this.subjetivo().trim() && !this.subjetivo_guardado()) ||
      (this.objetivo().trim() && !this.objetivo_guardado()) ||
      ((this.analisis().trim() || this.sintesis_clinica().trim()) && !this.analisis_guardado()) ||
      this.plan().trim(),
    );
  }

  private readonly medicoResponsableEffect = effect(() => {
    const medico = this.nombre_medico_tratante();
    if (medico && this.medico_responsable() === 'Médico tratante') {
      this.medico_responsable.set(medico);
    }
  });

  private readonly tipoReevaluacionEffect = effect(() => {
    const tipos = this.tipos_reevaluacion();
    const id_persistido = this.evaluacion_reevaluacion().id_tipo_evaluac;
    const tipo_persistido = tipos.find((tipo) => tipo.id === id_persistido);
    if (tipo_persistido) {
      this.tipo_reevaluacion.set(tipo_persistido.nombre);
      return;
    }
    if (!this.tipo_reevaluacion()) {
      this.tipo_reevaluacion.set(TIPO_REEVALUACION_POR_DEFECTO);
    }
  });

  private readonly condicionEvolutivaEffect = effect(() => {
    const primera_condicion = this.condiciones_evolutivas()[0]?.value;
    if (primera_condicion && !this.condicion_evolutiva()) {
      this.condicion_evolutiva.set(primera_condicion);
    }
  });

  private readonly examenesRegionalesEffect = effect(() => {
    const examenes = this.examenes_regionales();
    if (examenes.length === 0 || this.examenes_regionales_reevaluacion().length > 0) {
      return;
    }

    untracked(() => this.inicializar_evaluacion_reevaluacion());
  });

  readonly ultimo_control_vital = computed(() => {
    const list = this.signos_vitales();
    if (!list || list.length === 0) return null;
    return list[0];
  });

  readonly anterior_control_vital = computed(() => {
    const list = this.signos_vitales();
    if (!list || list.length < 2) return null;
    return list[1];
  });

  valor_vital_en_control(
    control: ControlVitalHistorial | null,
    parametro: string,
    componente?: string,
  ): string {
    if (!control?.detalles) return '—';
    const detalle = control.detalles.find((item) =>
      componente
        ? item.parametro_codigo === parametro && item.componente_codigo === componente
        : item.parametro_codigo === parametro,
    );
    return detalle?.valor?.toString() ?? '—';
  }

  presion_arterial_en_control(control: ControlVitalHistorial | null): string {
    const sistolica = this.valor_vital_en_control(control, 'PA', 'PAS');
    const diastolica = this.valor_vital_en_control(control, 'PA', 'PAD');
    if (sistolica === '—' && diastolica === '—') return '—';
    return `${sistolica}/${diastolica}`;
  }

  private buscar_detalle_vital(
    parametro: string,
    componente?: string,
  ): ControlVitalHistorial['detalles'][number] | null {
    const v = this.ultimo_control_vital();
    if (!v?.detalles) return null;

    return (
      v.detalles.find((d) => {
        if (componente) {
          return d.parametro_codigo === parametro && d.componente_codigo === componente;
        }
        return d.parametro_codigo === parametro;
      }) ?? null
    );
  }

  private extraer_valor_vital(parametro: string, componente?: string): number | null {
    return this.buscar_detalle_vital(parametro, componente)?.valor ?? null;
  }

  readonly vital_pa = computed(() => {
    const pas = this.extraer_valor_vital('PA', 'PAS') ?? '—';
    const pad = this.extraer_valor_vital('PA', 'PAD') ?? '—';
    return `${pas}/${pad}`;
  });

  readonly vital_pas = computed(() => this.extraer_valor_vital('PA', 'PAS') ?? '—');
  readonly vital_pad = computed(() => this.extraer_valor_vital('PA', 'PAD') ?? '—');

  readonly vital_fc = computed(() => {
    return this.extraer_valor_vital('FC')?.toString() ?? '—';
  });

  readonly vital_fr = computed(() => {
    return this.extraer_valor_vital('FR')?.toString() ?? '—';
  });

  readonly vital_temp = computed(() => {
    return this.extraer_valor_vital('TEMP')?.toString() ?? '—';
  });

  readonly vital_spo2 = computed(() => {
    return this.extraer_valor_vital('SATO2')?.toString() ?? '—';
  });

  readonly vital_glucosa = computed(() => {
    return this.extraer_valor_vital('GLUCOSA')?.toString() ?? '-';
  });

  readonly estado_presion_arterial = computed(
    () => this.estado_detalle_vital('PA', 'PAS') ?? this.estado_detalle_vital('PA', 'PAD'),
  );
  readonly estado_fc = computed(() => this.estado_detalle_vital('FC'));
  readonly estado_fr = computed(() => this.estado_detalle_vital('FR'));
  readonly estado_temp = computed(() => this.estado_detalle_vital('TEMP'));
  readonly estado_spo2 = computed(() => this.estado_detalle_vital('SATO2'));

  private estado_detalle_vital(parametro: string, componente?: string): PaletteColor | null {
    const detalle = this.buscar_detalle_vital(parametro, componente);
    if (!detalle) {
      return null;
    }

    const color_registrado = this.utilService.color_alerta(detalle.alerta_color ?? '');
    if (color_registrado) {
      return color_registrado;
    }

    const edad = this.detalle().paciente.edad;
    if (edad === null) {
      return null;
    }

    return (
      estado_desde_maestro(parametro, detalle.valor.toString(), edad, this.parametros_clinicos())
    );
  }

  readonly fecha_ultima_evaluacion = computed(() => {
    return this.detalle().fecha_hora_ingreso || this.formatoFechaHoraActual();
  });

  readonly diagnostico_previo = computed(() => {
    return this.detalle().motivo_ingreso || this.detalle().motivo_consulta || '';
  });

  formatear_lineas_soap(texto: string | null | undefined): {
    titulo: string | null;
    valor: string;
  }[] {
    if (!texto) return [];

    return texto.split('\n').map((linea) => {
      const idx = linea.indexOf(':');
      if (idx > 0 && idx < 32) {
        const titulo = linea.slice(0, idx).trim();
        const valor = linea.slice(idx + 1).trim();
        return { titulo, valor };
      }
      return { titulo: null, valor: linea };
    });
  }

  readonly nombre_medico_tratante = computed(() => {
    return this.detalle().medico_tratante?.nombre_completo || null;
  });

  ngOnInit(): void {
    this.cargar_evoluciones();
    this.cargar_destinos_terapeuticos();
    this.catalogoEmergenciaService
      .obtenerSignosVitales()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.parametros_clinicos.set(data.parametros),
      });
  }

  private cargar_destinos_terapeuticos(): void {
    this.altaPacienteService.catalogos(this.detalle().atencion_id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        const orden_destinos = [1, 7, 2, 5];
        const ids_permitidos = new Set(orden_destinos);
        const destinos = (data?.destinos ?? [])
          .filter((destino) => ids_permitidos.has(destino.id_egreso))
          .sort((a, b) => orden_destinos.indexOf(a.id_egreso) - orden_destinos.indexOf(b.id_egreso));

        this.destinos_terapeuticos.set(destinos);
      },
    });
  }

  private inicializar_evaluacion_reevaluacion(): void {
    this.examenes_regionales_reevaluacion.set(
      (this.examenes_regionales().length > 0
        ? this.examenes_regionales()
        : this.examenes_regionales_iniciales()).map((examen) => ({
        ...examen,
        estado_id: examen.estado_id ?? null,
        estado_codigo: examen.estado_codigo ?? null,
        estado_nombre: examen.estado_nombre ?? null,
        estado_tipo: examen.estado_tipo ?? null,
        observacion: examen.observacion ?? null,
      })),
    );
  }

  private restaurar_reevaluacion_persistida(evaluacion: EvaluacionMedicaData): void {
    if (this.reevaluacion_id() === evaluacion.id_eva_medica) {
      return;
    }

    this.reevaluacion_id.set(evaluacion.id_eva_medica ?? null);
    this.evaluacion_reevaluacion.update((actual) => ({
      ...actual,
      ...evaluacion,
      id_eva_medica: evaluacion.id_eva_medica,
      id_tipo_nota: evaluacion.id_tipo_nota,
      id_tipo_evaluac: evaluacion.id_tipo_evaluac,
      id_prog_per: evaluacion.id_prog_per,
    }));

    this.subjetivo.set(
      [evaluacion.anamnesis, evaluacion.relato].filter((valor) => valor?.trim()).join('\n'),
    );
    this.objetivo.set(
      [evaluacion.signos_y_sintomas, evaluacion.examen_regional]
        .filter((valor) => valor?.trim())
        .join('\n'),
    );
    this.analisis.set(evaluacion.hallazgos_clinicos ?? '');
    this.sintesis_clinica.set(evaluacion.conclusiones_medicas ?? '');
    this.plan.set(evaluacion.plan_tratamiento ?? '');
    this.condicion_evolutiva.set(evaluacion.condi_evolutiva ?? this.condicion_evolutiva());
    this.subjetivo_guardado.set(Boolean(this.subjetivo().trim()));
    this.objetivo_guardado.set(Boolean(this.objetivo().trim()));
    this.analisis_guardado.set(Boolean(this.analisis().trim() || this.sintesis_clinica().trim()));
    this.soap_tab_activo.set(
      !this.subjetivo().trim()
        ? 'subjetivo'
        : !this.objetivo().trim()
          ? 'objetivo'
          : !(this.analisis().trim() || this.sintesis_clinica().trim())
            ? 'analisis'
            : 'plan',
    );
  }

  private reevaluacion_persistida_incompleta(evaluacion: EvaluacionMedicaData): boolean {
    return Boolean(
      !evaluacion.anamnesis?.trim() ||
      (!evaluacion.signos_y_sintomas?.trim() && !evaluacion.examen_regional?.trim()) ||
      (!evaluacion.hallazgos_clinicos?.trim() && !evaluacion.conclusiones_medicas?.trim()) ||
      !evaluacion.plan_tratamiento?.trim(),
    );
  }

  actualizar_campo_evaluacion_reevaluacion(campo: keyof EvaluacionMedicaData, event: Event): void {
    const valor = String((event.target as HTMLInputElement | HTMLTextAreaElement)?.value ?? '');
    this.evaluacion_reevaluacion.update((actual) => ({ ...actual, [campo]: valor }));
  }

  actualizar_tipo_evaluacion_reevaluacion(tipo: 1 | 2): void {
    this.validacion_objetivo_solicitada.set(false);
    this.evaluacion_reevaluacion.update((actual) => ({ ...actual, tipo_reg_evaluac: tipo }));
  }

  guardar_objetivo_evaluacion_reevaluacion(): void {
    const evaluacion = this.evaluacion_reevaluacion();
    const regional =
      evaluacion.tipo_reg_evaluac === 2
        ? evaluacion.examen_regional.trim()
        : this.examenes_regionales_reevaluacion()
            .filter((examen) => examen.estado_tipo || examen.observacion)
            .map((examen) => {
              const observacion = examen.observacion?.trim();
              return `${examen.nombre}: ${examen.estado_nombre ?? 'Sin estado'}${observacion ? ` — ${observacion}` : ''}`;
            })
            .join('\n');
    const objetivo = [
      evaluacion.signos_y_sintomas.trim()
        ? `Examen clínico: ${evaluacion.signos_y_sintomas.trim()}`
        : '',
      regional ? `Examen regional:\n${regional}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    this.objetivo.set(objetivo);
  }

  guardar_analisis_diagnosticos(diagnosticos: DiagnosticoItemPayload[]): void {
    const lineas = diagnosticos
      .map((item) => {
        const diagnostico = this.diagnosticos_registrados().find(
          (actual) => actual.cie10_id === item.cie10_id,
        );
        if (!diagnostico) return '';
        return `${diagnostico.codigo} - ${diagnostico.descripcion}`;
      })
      .filter(Boolean);

    const partes = [
      `Condición evolutiva: ${this.condicion_evolutiva()}`,
      lineas.length > 0 ? `Diagnósticos activos:\n${lineas.join('\n')}` : '',
    ].filter(Boolean);
    this.analisis.set(partes.join('\n'));
  }

  private generar_analisis_reevaluacion(): void {
    const diagnosticos = this.diagnosticosSeleccionados()
      .map((diagnostico) => `${diagnostico.codigo} - ${diagnostico.descripcion}`)
      .filter(Boolean);
    const partes = [
      this.condicion_evolutiva()
        ? `Condición evolutiva: ${this.condicion_evolutiva()}`
        : '',
      diagnosticos.length > 0 ? `Diagnósticos activos:\n${diagnosticos.join('\n')}` : '',
    ].filter(Boolean);

    this.analisis.set(partes.join('\n'));
  }

  seleccionar_condicion_evolutiva(codigo: CondicionEvolutiva): void {
    this.condicion_evolutiva.set(codigo);
    this.actualizarCondicionEvolutiva.emit(codigo);
  }

  actualizar_sintesis_clinica(valor: string): void {
    this.sintesis_clinica.set(valor);
  }

  cargar_evoluciones(): void {
    const atencion_id = this.detalle().atencion_id;
    if (!atencion_id) return;

    this.cargando_evoluciones.set(true);
    this.evolucionMedicaService
      .obtener_evoluciones(atencion_id)
      .pipe(
        finalize(() => this.cargando_evoluciones.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ data }) => this.aplicar_contexto_evolucion(data),
        error: (error: { message?: string }) =>
          this.mostrar_alerta_error(
            error.message ?? 'No se pudieron cargar las evoluciones médicas.',
          ),
      });
  }

  readonly vista_documento = signal(false);
  readonly eva_dolor = signal(0);
  readonly validacion_objetivo_solicitada = signal(false);

  readonly control_eva_reevaluacion = computed<ControlVitalHistorial | null>(() => {
    const evaluacion_id = this.reevaluacion_id();
    if (evaluacion_id === null) return null;

    return this.signos_vitales().find(
      (control) =>
        Number(control.id_eva_medica) === evaluacion_id &&
        control.detalles.some((detalle) => detalle.parametro_codigo === 'EVA'),
    ) ?? null;
  });

  readonly eva_persistida = computed<number | null>(() => {
    const detalle = this.control_eva_reevaluacion()?.detalles.find(
      (item) => item.parametro_codigo === 'EVA',
    );
    return detalle ? Number(detalle.valor) : null;
  });

  registrar_signos_vitales_reevaluacion(evento: {
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
  }): void {
    this.registrarSignosVitales.emit({
      ...evento,
      eva_medica_id: this.reevaluacion_id(),
    });
  }

  private persistir_eva_reevaluacion(): void {
    const evaluacion_id = this.reevaluacion_id();
    if (evaluacion_id === null || this.eva_persistida() === this.eva_dolor()) return;

    const control = this.control_eva_reevaluacion();
    if (control === null) {
      this.registrarSignosVitales.emit({
        detalles: [{ parametro_codigo: 'EVA', componente_codigo: null, valor: this.eva_dolor() }],
        observaciones: null,
        eva_medica_id: evaluacion_id,
      });
      return;
    }

    this.actualizarSignosVitales.emit({
      control_vital_id: control.id_control_vital,
      detalles: control.detalles.map((detalle) => ({
        parametro_codigo: detalle.parametro_codigo,
        componente_codigo: detalle.componente_codigo,
        valor: detalle.parametro_codigo === 'EVA' ? this.eva_dolor() : Number(detalle.valor),
      })),
      observaciones: control.observaciones,
      eva_medica_id: evaluacion_id,
    });
  }

  readonly eva_color = computed<PaletteColor>(() => {
    const edad = this.detalle().paciente.edad;
    if (edad === null) return 'secondary';

    return (
      estado_desde_maestro('EVA', this.eva_dolor().toString(), edad, this.parametros_clinicos()) ??
      'secondary'
    );
  });

  readonly eva_descripcion = computed<string>(() => {
    const val = this.eva_dolor();
    const parametro = this.parametros_clinicos().find((item) => item.codigo === 'EVA');
    const alerta = parametro?.niveles_alerta.find(
      (item) =>
        (item.valor_minimo === null || val >= item.valor_minimo) &&
        (item.valor_maximo === null || val <= item.valor_maximo),
    );

    return alerta?.mensaje || alerta?.nombre || `EVA: ${val}/10`;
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

  actualizar_subjetivo_desde_enfermedad(payload: EnfermedadActualV2Payload): void {
    const tiempo =
      payload.tiempo_enfermedad_valor !== null
        ? `${payload.tiempo_enfermedad_valor} ${payload.tiempo_enfermedad_unidad}`
        : '';
    const funciones = formatearFuncionesBiologicas(payload.funciones_biologicas);
    this.subjetivo.set(
      [
        payload.motivo_consulta ? `Motivo de consulta: ${payload.motivo_consulta}` : '',
        tiempo ? `Tiempo de enfermedad: ${tiempo}` : '',
        payload.sintomas_principales.length > 0
          ? `Síntomas principales: ${payload.sintomas_principales.join(', ')}`
          : '',
        payload.detalle_adicional ? `Detalle adicional: ${payload.detalle_adicional}` : '',
        funciones ? `Funciones biológicas: ${funciones}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
    this.funciones_biologicas_actuales.update((funciones) =>
      funciones.map((funcion) => {
        const actualizada = payload.funciones_biologicas.find(
          (item) => Number(item.id) === funcion.funcion_id,
        );

        if (!actualizada) {
          return funcion;
        }

        return {
          ...funcion,
          estado_codigo:
            actualizada.estado === 'CONSERVADO'
              ? 'CONSER'
              : actualizada.estado === 'AUMENTADO'
                ? 'AUMEN'
                : actualizada.estado === 'DISMINUIDO'
                  ? 'DISMIN'
                  : funcion.estado_codigo,
          estado_nombre: actualizada.estado,
          observacion: actualizada.observacion || null,
        };
      }),
    );
    this.evaluacion_reevaluacion.update((actual) => ({
      ...actual,
      tiempo_enfermedad: tiempo,
      motivo_consulta: payload.motivo_consulta ?? '',
       anamnesis: payload.sintomas_principales.join(', '),
      relato: payload.detalle_adicional ?? '',
    }));
  }

  async guardar_pestana_actual(): Promise<void> {
    if (this.guardando_pestana()) {
      return;
    }

    // Bloquea inmediatamente la acción, incluida la ventana de confirmación.
    // La mutación HTTP mantiene este bloqueo hasta finalizar.
    this.guardando_pestana.set(true);

    const tab = this.soap_tab_activo();
    if (tab === 'subjetivo') {
      const payload = this.tabEnfermedad()?.obtener_payload();
      if (payload) {
        this.actualizar_subjetivo_desde_enfermedad(payload);
      }
    }
    if (tab === 'objetivo') {
      this.guardar_objetivo_evaluacion_reevaluacion();

      if (this.evaluacion_reevaluacion().tipo_reg_evaluac === 1) {
        this.validacion_objetivo_solicitada.set(true);
        const examenes_invalidos = this.examenes_regionales_reevaluacion().filter(
          (examen) =>
            examen.estado_id === null ||
            ((examen.estado_tipo === 'PATOLOGICO' || examen.estado_tipo === 'NO_EVALUADO') &&
              !examen.observacion?.trim()),
        );

        if (examenes_invalidos.length > 0) {
          this.guardando_pestana.set(false);
          this.mostrar_alerta_error(
            `Complete la clasificación y los datos requeridos de ${examenes_invalidos.length} sistema${examenes_invalidos.length === 1 ? '' : 's'} corporal${examenes_invalidos.length === 1 ? '' : 'es'}.`,
          );
          return;
        }
      }
    }
    if (tab === 'analisis') {
      this.generar_analisis_reevaluacion();
    }
    const subjetivo = this.subjetivo().trim();
    const objetivo = this.objetivo().trim();
    const analisis = this.analisis().trim();
    const plan = this.plan().trim();

    if (tab === 'analisis') {
      const sintesis = this.sintesis_clinica().trim();
      if (!sintesis) {
        this.guardando_pestana.set(false);
          this.mostrar_alerta_error('Ingrese la síntesis e interpretación clínica antes de continuar.');
        return;
      }

      if (sintesis.length > 200) {
        this.guardando_pestana.set(false);
        this.mostrar_alerta_error('La síntesis e interpretación clínica no puede superar los 200 caracteres.');
        return;
      }
    }

    if ((tab === 'subjetivo' && !subjetivo) || (tab === 'objetivo' && !objetivo) || (tab === 'analisis' && !this.sintesis_clinica().trim()) || (tab === 'plan' && !plan)) {
      this.guardando_pestana.set(false);
      this.mostrar_alerta_error(`Complete la pestaña ${tab} antes de continuar.`);
      return;
    }

    const id_tipo_evaluac = this.tipos_reevaluacion().find(
      (tipo) => tipo.nombre === this.tipo_reevaluacion(),
    )?.id ?? null;
    if (id_tipo_evaluac === null) {
      this.guardando_pestana.set(false);
      this.mostrar_alerta_error('No se encontró el tipo de reevaluación médica predeterminado.');
      return;
    }
    const evaluacion: EvaluacionMedicaData = {
      ...this.evaluacion_reevaluacion(),
      id_eva_medica: this.reevaluacion_id(),
      id_tipo_nota: 4,
      id_tipo_evaluac,
      tipo_reg_evaluac: this.evaluacion_reevaluacion().tipo_reg_evaluac,
      condi_evolutiva: this.condicion_evolutiva()
        ?? this.condiciones_evolutivas()[0]?.value
        ?? null,
       anamnesis: this.evaluacion_reevaluacion().anamnesis.trim(),
      signos_y_sintomas: this.evaluacion_reevaluacion().signos_y_sintomas.trim(),
      examen_regional:
        this.evaluacion_reevaluacion().tipo_reg_evaluac === 2
          ? this.evaluacion_reevaluacion().examen_regional.trim()
          : '',
      hallazgos_clinicos: analisis,
      conclusiones_medicas: this.sintesis_clinica().trim(),
      plan_tratamiento: plan,
    };
    const es_evaluacion_estructurada = evaluacion.tipo_reg_evaluac === 1;

    this.loadingService.iniciar();
    this.evaluacionService
      .guardar_evaluacion({
        atencion_id: this.detalle().atencion_id,
        evaluacion,
        funciones_biologicas: this.funciones_biologicas_actuales(),
        examenes_regionales:
          tab === 'objetivo' && es_evaluacion_estructurada
            ? this.examenes_regionales_reevaluacion()
            : undefined,
      })
      .pipe(
        finalize(() => {
          this.guardando_pestana.set(false);
          this.loadingService.finalizar();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ data }) => {
          this.reevaluacion_id.set(data.evaluacion_id);
          this.evaluacion_reevaluacion.update((actual) => ({
            ...actual,
            id_eva_medica: data.evaluacion_id,
            tiempo_enfermedad: data.tiempo_enfermedad ?? actual.tiempo_enfermedad,
            motivo_consulta: data.motivo_consulta ?? actual.motivo_consulta,
            anamnesis: data.anamnesis ?? actual.anamnesis,
            examen_regional: data.examen_regional ?? actual.examen_regional,
            signos_y_sintomas: data.signos_y_sintomas ?? actual.signos_y_sintomas,
            relato: data.relato ?? actual.relato,
            plan_tratamiento: data.plan_tratamiento ?? actual.plan_tratamiento,
            tipo_reg_evaluac: data.tipo_reg_evaluac ?? actual.tipo_reg_evaluac,
            condi_evolutiva: data.condi_evolutiva ?? actual.condi_evolutiva,
            id_tipo_evaluac: data.id_tipo_evaluac ?? actual.id_tipo_evaluac,
            id_tipo_nota: data.id_tipo_nota ?? actual.id_tipo_nota,
            id_prog_per: data.id_prog_per ?? actual.id_prog_per,
            hallazgos_clinicos: data.hallazgos_clinicos ?? actual.hallazgos_clinicos,
            conclusiones_medicas: data.conclusiones_medicas ?? actual.conclusiones_medicas,
          }));
          if (tab === 'subjetivo') {
            this.persistir_eva_reevaluacion();
            this.subjetivo_guardado.set(true);
            this.soap_tab_activo.set('objetivo');
          } else if (tab === 'objetivo') {
            this.objetivo_guardado.set(true);
            this.soap_tab_activo.set('analisis');
          } else if (tab === 'analisis') {
            this.analisis_guardado.set(true);
            this.soap_tab_activo.set('plan');
          }
          this.mostrar_alerta_exito('Pestaña guardada correctamente.');
        },
        error: (error: { message?: string }) => this.mostrar_alerta_error(error.message ?? 'No se pudo guardar la reevaluación.'),
      });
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
    this.insertar_evaluacion_previa_a_soap();
    this.insertar_laboratorios_a_objetivo();
    this.insertar_diagnosticos_a_analisis();
  }

  private insertar_evaluacion_previa_a_soap(): void {
    const evaluacion = this.evaluacion_inicial();
    const funciones = formatearFuncionesBiologicas(this.funciones_biologicas_iniciales());
    const subjetivo = [
      evaluacion.anamnesis?.trim() ? `Anamnesis: ${evaluacion.anamnesis.trim()}` : '',
      evaluacion.relato?.trim() ? `Paciente refiere: ${evaluacion.relato.trim()}` : '',
      funciones ? `Funciones biológicas: ${funciones}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const examenes = formatearExamenesRegionales(this.examenes_regionales_iniciales());
    const objetivo = [
      evaluacion.signos_y_sintomas?.trim()
        ? `Examen clínico: ${evaluacion.signos_y_sintomas.trim()}`
        : '',
      evaluacion.examen_regional?.trim()
        ? `Examen regional: ${evaluacion.examen_regional.trim()}`
        : '',
      examenes ? `Examen regional estructurado:\n${examenes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (subjetivo) {
      this.subjetivo.set(subjetivo);
    }
    if (objetivo) {
      this.objetivo.set(objetivo);
    }
  }

  async iniciar_nueva_evolucion(): Promise<void> {
    if (this.hay_cambios_sin_guardar()) {
      const confirmado = await this.alerta_dialog().open({
        tipo: 'confirm',
        titulo: TITLE_MODAL,
        mensaje: 'Hay información clínica sin guardar. ¿Desea descartarla?',
        texto_confirmar: 'Descartar',
        texto_cancelar: 'Continuar editando',
        mostrar_cancelar: true,
      });

      if (!confirmado) {
        return;
      }
    }

    const evaluacion = this.evaluacion_form();
    if (
      evaluacion.id_tipo_nota === 4 &&
      evaluacion.id_eva_medica &&
      this.reevaluacion_persistida_incompleta(evaluacion)
    ) {
      this.restaurar_reevaluacion_persistida(evaluacion);
      this.vista_documento.set(false);
      this.modo.set('nueva');
      return;
    }

    this.fecha_hora.set(this.formatoFechaHoraActual());
    this.limpiar_formulario_evolucion();
    this.tabEnfermedad()?.reiniciar_formulario();
    this.inicializar_evaluacion_reevaluacion();
    this.vista_documento.set(false);
    this.modo.set('nueva');
  }

  volver_al_resumen(): void {
    this.modo.set('resumen');
  }

  private aplicar_contexto_evolucion(contexto: EvolucionMedicaContexto | null | undefined): void {
    this.evaluacion_medica_resumen.set(contexto?.evaluacion_medica ?? null);
    this.evoluciones.set(contexto?.evoluciones ?? []);
    this.evaluaciones_medicas.set(contexto?.evaluaciones_medicas ?? []);
  }

  private limpiar_formulario_evolucion(): void {
    this.tipo_reevaluacion.set(TIPO_REEVALUACION_POR_DEFECTO);
    this.motivo.set('');
    this.subjetivo.set('');
    this.interrogatorio_antecedentes.set('');
    this.objetivo.set('');
    this.objetivo_interrogatorio.set('');
    this.observacion_objetivo.set('');
    this.analisis.set('');
    this.analisis_juicio_clinico.set('');
    this.condicion_evolutiva.set(this.condiciones_evolutivas()[0]?.value ?? null);
    this.sintesis_clinica.set('');
    this.plan.set('');
    this.ordenes.set([]);
    this.diagnosticos_reevaluacion_ids.set([]);
    this.diagnostico_selector_id.set(null);
    this.ids_diagnosticos_previos = [];
    this.eva_dolor.set(0);
    this.validacion_objetivo_solicitada.set(false);
    this.soap_tab_activo.set('subjetivo');
    this.subjetivo_guardado.set(false);
    this.objetivo_guardado.set(false);
    this.analisis_guardado.set(false);
    this.reevaluacion_id.set(null);
    this.evaluacion_reevaluacion.set({
      tiempo_enfermedad: '',
      motivo_consulta: '',
      anamnesis: '',
      examen_regional: '',
      signos_y_sintomas: '',
      relato: '',
      tipo_reg_evaluac: 2,
    });
    this.funciones_biologicas_actuales.set(
      this.funciones_biologicas().map((funcion) => ({
        ...funcion,
        estado_id: null,
        estado_codigo: null,
        estado_nombre: null,
        observacion: null,
      })),
    );
    this.vista_documento.set(false);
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
      | 'plan',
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
    }
  }

  agregar_texto_macro(
    campo: 'motivo' | 'subjetivo' | 'objetivo' | 'analisis' | 'plan',
    texto: string,
  ): void {
    const mapa = {
      motivo: this.motivo,
      subjetivo: this.subjetivo,
      objetivo: this.objetivo,
      analisis: this.analisis,
      plan: this.plan,
    } as const;
    const target = mapa[campo];
    const actual = target().trim();
    if (actual.includes(texto)) return;
    target.set(actual ? `${actual} ${texto}` : texto);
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

  async seleccionar_soap_tab(tabId: string): Promise<void> {
    if (tabId === 'subjetivo' || tabId === 'objetivo' || tabId === 'analisis' || tabId === 'plan') {
      if (tabId !== this.soap_tab_activo() && this.hay_cambios_sin_guardar()) {
        const confirmado = await this.alerta_dialog().open({
          tipo: 'confirm',
          titulo: TITLE_MODAL,
          mensaje: 'Hay información clínica sin guardar. ¿Desea cambiar de pestaña y conservarla para después?',
          texto_confirmar: 'Cambiar de pestaña',
          texto_cancelar: 'Continuar editando',
          mostrar_cancelar: true,
        });

        if (!confirmado) {
          return;
        }
      }

      this.soap_tab_activo.set(tabId);
    }
  }

  async cambiar_situacion_diagnostico(evento: {
    fila: Diagnostico;
    situ_dx: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
  }): Promise<void> {
    const desc = evento.fila.descripcion ?? '';

    const confirmado = await this.alerta_dialog().open({
      tipo: 'confirm',
      titulo: TITLE_MODAL,
      mensaje: `¿Está seguro de cambiar la situación de "${desc}" a "${evento.situ_dx}"?`,
      texto_confirmar: 'Sí, cambiar',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'primary',
      mostrar_cancelar: true,
    });

    if (!confirmado) {
      return;
    }

    this.actualizarDiagnostico.emit({
      diagnostico_id: evento.fila.diagnostico_id,
      cie10_id: evento.fila.cie10_id,
      tipo_id: evento.fila.tipo_id,
      clasificacion_id: evento.fila.clasificacion_id,
      observacion: evento.fila.observacion ?? '',
      situ_dx: evento.situ_dx,
      eva_medica_id: this.reevaluacion_id(),
    });
  }

  actualizar_diagnostico(payload: {
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number | null;
    observacion: string;
    situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
    cie10_mod_id?: number | null;
  }): void {
    this.actualizarDiagnostico.emit({
      ...payload,
      eva_medica_id: this.reevaluacion_id(),
    });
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
      condi_evolutiva: this.condicion_evolutiva(),
      motivo: this.motivo(),
      subjetivo: this.subjetivo(),
      interrogatorio_antecedentes: this.interrogatorio_antecedentes(),
      objetivo: this.objetivo(),
      objetivo_interrogatorio: this.objetivo_interrogatorio(),
      observacion_objetivo: this.observacion_objetivo(),
      analisis: this.analisis(),
      analisis_juicio_clinico: this.analisis_juicio_clinico(),
      plan: this.plan(),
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
