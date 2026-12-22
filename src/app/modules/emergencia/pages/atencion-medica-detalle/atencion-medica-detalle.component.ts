import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { concatMap, debounceTime, distinctUntilChanged, finalize, firstValueFrom, from, of, switchMap } from 'rxjs';
import { MESSAGE_CONFIRMATION_DEFAULT, MESSAGE_ERROR_DEFAULT, TITLE_MODAL } from '../../../../config/constants';
import { AlertDialogComponent, type AlertDialogTipo } from '../../../../components/alert-dialog/alert-dialog.component';
import { LoadingService } from '../../../../services/loading.service';
import { ButtonComponent } from '../../../../components/button/button.component';
import { MenuFlotanteComponent } from '../../../../components/menu-flotante/menu-flotante.component';
import { MenuFlotanteOption } from '../../../../components/menu-flotante/menu-flotante-option.interface';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { DocumentViewerComponent } from '../../../../components/document-viewer/document-viewer.component';
import { DocumentoVisorService } from '../../../../services/documento-visor.service';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../components/select/select.component';
import { AltaPacienteComponent, GuardarAltaEvent } from './alta-paciente/alta-paciente.component';
import { MedicalTabsComponent } from './medical-tabs/medical-tabs.component';
import { EmergencyPatientCardComponent } from './emergency-patient-card/emergency-patient-card.component';
import { SignosVitalesHistorialComponent } from './signos-vitales-historial/signos-vitales-historial.component';
import { AntecedentesComponent } from './antecedentes/antecedentes.component';
import { HojaLesionesModalComponent } from './hoja-lesiones-modal/hoja-lesiones-modal.component';
import { ReferenciaModalComponent } from '../../components/atencion-medica-detalle/referencia-modal/referencia-modal.component';
import { ContrareferenciaModalComponent } from '../../components/atencion-medica-detalle/contrareferencia-modal/contrareferencia-modal.component';
import { ReevaluacionMedicaComponent } from './reevaluacion-medica/reevaluacion-medica.component';
import { CondicionEvolutiva } from '../../../../interfaces/emergencia/evaluacion.interface';
import {
  DetalleAtencionResponse,
  EvaluacionMedicaData,
  EvaluacionMedicaResponse,
  FuncionBiologica,
  ExamenRegional,
  EstadoExamenRegional,
  Diagnostico,
  DiagnosticoCatalogo,
  TipoDiagnostico,
  ApoyoDiagnosticoContexto,
  OrdenImagen,
  PrioridadOrdenMedica,
  ServicioImagen,
  LaboratorioContexto,
  OrdenLaboratorio,
  OrdenHistorialLaboratorio,
  HistorialLaboratorioContexto,
  OrdenProcedEnf,
  ProcedEnfContexto,
  OrdenHospitalizacion,
  MotivoHospitalizacion,
  HospitalizacionContexto,
  InterconsultaContexto,
  OrdenInterconsulta,
  AreaInterconsulta,
  AlergiaPaciente,
  EspecialidadInterconsulta,
  PersonalInterconsulta,
  ControlVitalHistorial,
  TriajeDetalleRequest,
  DestinoCierreAtencion,
} from '../../../../interfaces/emergencia/triaje.interface';
import { DiagnosticoService } from '../../../../services/emergencia/diagnostico.service';
import { EvaluacionService } from '../../../../services/emergencia/evaluacion.service';
import { AlergiaService } from '../../../../services/emergencia/alergia.service';
import { HospitalizacionService } from '../../../../services/hospitalizacion/hospitalizacion.service';
import {
  ServicioDestinoHospitalizacion,
  TipoDietaHospitalizacion,
  TipoEstanciaHospitalizacion,
} from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { ImagenService } from '../../../../services/imagenologia/imagen.service';
import { InterconsultaService } from '../../../../services/emergencia/interconsulta.service';
import { LaboratorioService } from '../../../../services/laboratorio/laboratorio.service';
import { ProcedimientoEnfermeriaService } from '../../../../services/emergencia/procedimiento-enfermeria.service';
import { SignosVitalesService } from '../../../../services/emergencia/signos-vitales.service';
import { CierreAtencionService } from '../../../../services/emergencia/cierre-atencion.service';
import { DescansoMedicoService } from '../../../../services/emergencia/descanso-medico.service';
import { AltaPacienteService } from '../../../../services/hospitalizacion/alta-paciente.service';
import { LesionService } from '../../../../services/emergencia/lesion.service';
import { TriajeService } from '../../../../services/emergencia/triaje.service';

@Component({
  selector: 'app-atencion-medica-detalle',
  imports: [
    AlertDialogComponent,
    AltaPacienteComponent,
    ButtonComponent,
    MenuFlotanteComponent,
    MedicalTabsComponent,
    EmergencyPatientCardComponent,
    ModalComponent,
    SelectComponent,
    SignosVitalesHistorialComponent,
    AntecedentesComponent,
    HojaLesionesModalComponent,
    ReferenciaModalComponent,
    ContrareferenciaModalComponent,
    DocumentViewerComponent,
    ReevaluacionMedicaComponent,
  ],
  providers: [DocumentoVisorService],
  templateUrl: './atencion-medica-detalle.component.html',
  styleUrl: './atencion-medica-detalle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtencionMedicaDetalleComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly triajeService = inject(TriajeService);
  private readonly diagnosticoService = inject(DiagnosticoService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly alergiaService = inject(AlergiaService);
  private readonly hospitalizacionService = inject(HospitalizacionService);
  private readonly imagenService = inject(ImagenService);
  private readonly interconsultaService = inject(InterconsultaService);
  private readonly laboratorioService = inject(LaboratorioService);
  private readonly procedimientoEnfermeriaService = inject(ProcedimientoEnfermeriaService);
  private readonly signosVitalesService = inject(SignosVitalesService);
  private readonly cierreAtencionService = inject(CierreAtencionService);
  private readonly descansoMedicoService = inject(DescansoMedicoService);
  private readonly altaPacienteService = inject(AltaPacienteService);
  private readonly lesionService = inject(LesionService);
  private readonly loadingService = inject(LoadingService);
  protected readonly documentoVisor = inject(DocumentoVisorService);
  private readonly antecedentes = viewChild<AntecedentesComponent>('antecedentes');
  private readonly hojaLesionesModal = viewChild(HojaLesionesModalComponent);
  private readonly referenciaModal = viewChild(ReferenciaModalComponent);
  private readonly contrareferenciaModal = viewChild(ContrareferenciaModalComponent);
  private readonly modalDestino = viewChild<ModalComponent>('modalDestino');
  private readonly modalAlta = viewChild<ModalComponent>('modalAlta');
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');
  readonly signosVitalesComponent = viewChild(SignosVitalesHistorialComponent);

  readonly vista_principal = signal<'atencion' | 'reevaluacion'>('atencion');

  readonly guardandoAlta = signal<boolean>(false);
  readonly tiene_hoja_lesiones = signal<boolean>(false);

  readonly atencion = signal<DetalleAtencionResponse | null>(null);
  readonly evaluacion = signal<EvaluacionMedicaResponse | null>(null);
  readonly evaluacion_reevaluacion = signal<EvaluacionMedicaResponse | null>(null);
  readonly funciones_biologicas = signal<FuncionBiologica[]>([]);
  readonly funciones_biologicas_reevaluacion = signal<FuncionBiologica[]>([]);
  readonly examenes_regionales = signal<ExamenRegional[]>([]);
  readonly examenes_regionales_reevaluacion = signal<ExamenRegional[]>([]);
  readonly estados_examen_regional = signal<EstadoExamenRegional[]>([]);
  readonly estados_examen_regional_reevaluacion = signal<EstadoExamenRegional[]>([]);
  readonly diagnosticos = signal<Diagnostico[]>([]);
  readonly tipos_diagnostico = signal<TipoDiagnostico[]>([]);
  readonly clasificaciones_diagnostico = signal<TipoDiagnostico[]>([]);
  readonly resultados_diagnostico = signal<DiagnosticoCatalogo[]>([]);
  private readonly termino_diagnostico = signal('');
  readonly ordenes_imagen = signal<OrdenImagen[]>([]);
  readonly prioridades_orden = signal<PrioridadOrdenMedica[]>([]);
  readonly resultados_servicio_imagen = signal<ServicioImagen[]>([]);
  readonly ordenes_laboratorio = signal<OrdenLaboratorio[]>([]);
  readonly catalogo_laboratorio = signal<LaboratorioContexto['catalogo']>([]);
  readonly historial_laboratorio = signal<OrdenHistorialLaboratorio[]>([]);
  readonly ordenes_proced_enf = signal<OrdenProcedEnf[]>([]);
  readonly catalogo_proced_enf = signal<ProcedEnfContexto['catalogo']>([]);
  readonly ordenes_hospitalizacion = signal<OrdenHospitalizacion[]>([]);
  readonly motivos_hospitalizacion = signal<MotivoHospitalizacion[]>([]);
  readonly tipos_estancia_hospitalizacion = signal<TipoEstanciaHospitalizacion[]>([]);
  readonly servicios_destino_hospitalizacion = signal<ServicioDestinoHospitalizacion[]>([]);
  readonly tipos_dieta_hospitalizacion = signal<TipoDietaHospitalizacion[]>([]);
  readonly ordenes_interconsulta = signal<OrdenInterconsulta[]>([]);
  readonly areas_interconsulta = signal<AreaInterconsulta[]>([]);
  readonly especialidades_interconsulta = signal<EspecialidadInterconsulta[]>([]);
  readonly personal_interconsulta = signal<PersonalInterconsulta[]>([]);
  readonly signos_vitales = signal<ControlVitalHistorial[]>([]);
  readonly alergias = signal<AlergiaPaciente[]>([]);
  readonly errorGuardadoSignosVitales = signal<string | null>(null);
  readonly paso_finalizacion = signal<'destino' | 'alta'>('destino');
  readonly destino_finalizacion = signal<SelectValue>(null);
  readonly destinos_cierre = signal<DestinoCierreAtencion[]>([]);
  readonly opciones_destino_finalizacion = computed<SelectOption[]>(() =>
    this.destinos_cierre().map((destino) => ({
      value: destino.cod_estado,
      label: destino.des_estado,
    })),
  );
  readonly evaluacion_form = signal<EvaluacionMedicaData>(this.formularioInicial());
  readonly evaluacion_reevaluacion_form = signal<EvaluacionMedicaData>(this.formularioInicial());
  readonly evaluacion_regional_registrada = computed(() => {
    const eva = this.evaluacion();
    if (!eva) return false;
    const tieneTexto = !!eva.examen_regional && eva.examen_regional.trim().length > 0;
    const tieneExamenesEstructurados = this.examenes_regionales().some(
      (e) => e.estado_id !== null && e.estado_id !== undefined,
    );
    return tieneTexto || tieneExamenesEstructurados;
  });
  readonly cargando = signal(true);
  readonly cargandoEvaluacion = signal(false);
  readonly cargandoFuncionesBiologicas = signal(false);
  readonly cargandoExamenesRegionales = signal(false);
  readonly guardandoEvaluacion = signal(false);
  readonly guardandoDiagnostico = signal(false);
  readonly cargandoDiagnosticos = signal(false);
  readonly buscandoDiagnostico = signal(false);
  readonly buscandoServicioImagen = signal(false);
  readonly cargandoApoyosDiagnosticos = signal(false);
  readonly guardandoApoyoDiagnostico = signal(false);
  readonly cargandoLaboratorio = signal(false);
  readonly guardandoLaboratorio = signal(false);
  readonly cargandoHistorialLaboratorio = signal(false);
  readonly cargandoProcedEnf = signal(false);
  readonly guardandoProcedEnf = signal(false);
  readonly cargandoHospitalizacion = signal(false);
  readonly guardandoHospitalizacion = signal(false);
  readonly cargandoInterconsultas = signal(false);
  readonly guardandoInterconsulta = signal(false);
  readonly cargandoSignosVitales = signal(false);
  readonly guardandoSignosVitales = signal(false);
  readonly iniciando_atencion = signal(false);
  readonly pestana_activa = signal('enfermedad');
  readonly detalle_vista = computed(() => this.atencion() ?? DETALLE_ATENCION_INICIAL);

  readonly atencion_iniciada = computed(() => Boolean(this.detalle_vista().fecha_hora_llamada_med));

  readonly atencion_cerrada = computed(() => this.detalle_vista().fecha_hora_egr !== null);

  readonly fecha_egreso_formateada = computed(() => {
    const fecha = this.detalle_vista().fecha_hora_egr;
    return fecha ? new Date(fecha.replace(' ', 'T')).toLocaleString('es-PE') : '';
  });

  readonly paciente_alta_nombre = computed<string>(() => {
    const pac = this.detalle_vista().paciente;
    if (!pac) return '';
    const grado = pac.grado_codigo?.toUpperCase()?.trim() || null;
    const situacion = pac.situacion?.toUpperCase()?.trim();
    const esTitular = Boolean(grado) || pac.parentesco?.toUpperCase()?.trim() === 'TITULAR';
    const sufijoSituacion = esTitular && grado && situacion === 'RETIRO' ? '(r)' : null;
    const partesGrado = [grado, sufijoSituacion].filter(Boolean).join(' ');

    let nombre = '';
    if (pac.apellido_paterno || pac.apellido_materno || pac.nombres) {
      const apellidos = [pac.apellido_paterno, pac.apellido_materno]
        .map((v) => v?.toUpperCase()?.trim())
        .filter(Boolean)
        .join(' ');
      const nombres = (pac.nombres || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
        .join(' ');
      nombre = [apellidos, nombres].filter(Boolean).join(' ');
    } else {
      nombre = pac.nombre_completo?.trim() || '';
    }

    return [partesGrado, nombre].filter(Boolean).join(' ');
  });

  readonly paciente_alta_datos = computed<string>(() => {
    const pac = this.detalle_vista().paciente;
    if (!pac) return '';
    const partes: string[] = [];
    if (pac.edad !== null && pac.edad !== undefined) {
      partes.push(`${pac.edad} años`);
    }
    if (pac.sexo) {
      partes.push(pac.sexo.toUpperCase());
    }
    if (pac.numero_historia) {
      partes.push(`HC:${pac.numero_historia}`);
    }
    return partes.join(' · ');
  });

  readonly es_caso_agresion = computed(() => {
    const detalle = this.detalle_vista();
    const motivo = (detalle.motivo_ingreso ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const motivoConsulta = (detalle.motivo_consulta ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return (
      motivo.includes('agres') ||
      motivoConsulta.includes('agres') ||
      detalle.motivo_ingreso_id === 3
    );
  });

  readonly acciones_clinicas = computed<MenuFlotanteOption[]>(() => {
    const esAgresion = this.es_caso_agresion();
    const opciones: MenuFlotanteOption[] = [
      {
        id: 'pacientes',
        label: 'Pacientes',
        icon: 'fa-solid fa-users',
        tooltip: 'Volver al tablero de pacientes',
      },
      {
        id: 'antecedentes',
        label: 'Antecedentes',
        icon: 'fa-solid fa-clipboard-list',
        tooltip: 'Ver o registrar antecedentes y alergias',
      },
    ];

    if (esAgresion) {
      const registrada = this.tiene_hoja_lesiones();
      opciones.push({
        id: 'hoja_lesiones',
        label: 'Agresión',
        icon: 'fa-solid fa-user-injured',
        variant: registrada ? undefined : 'parpadeo',
        tooltip: registrada
          ? 'Hoja médico-legal de lesiones registrada'
          : 'Paciente ingresó por agresión - Hoja médico-legal pendiente',
      });
    }

    opciones.push(
      {
        id: 'atencion',
        label: 'Atención',
        icon: 'fa-solid fa-file-waveform',
        variant: this.vista_principal() === 'atencion' ? 'destacada' : undefined,
        tooltip: 'Registro de atención médica',
      },
      {
        id: 'reevaluacion',
        label: 'Reevaluación',
        icon: 'fa-solid fa-arrows-rotate',
        variant: this.vista_principal() === 'reevaluacion' ? 'destacada' : undefined,
        tooltip: 'Reevaluación médica del paciente',
      },
      {
        id: 'evolucion',
        label: 'Evolución',
        icon: 'fa-solid fa-chart-line',
        tooltip: 'Evolución médica',
      },
      {
        id: 'ordenes',
        label: 'Órdenes Médica',
        icon: 'fa-solid fa-receipt',
        tooltip: 'Órdenes médicas e indicaciones',
      },
      {
        id: 'descanso_medico',
        label: 'Descanso Médico',
        icon: 'fa-solid fa-bed-pulse',
        tooltip: 'Ver o imprimir el certificado de descanso médico registrado',
      },
      {
        id: 'referencias',
        label: 'Referencias Contrarreferencia',
        icon: 'fa-solid fa-hospital-user',
        tooltip: 'Referencia y Contrarreferencia',
      },
      {
        id: 'reportes',
        label: 'Gestión y Reportes',
        icon: 'fa-solid fa-file-lines',
        tooltip: 'Reportes clínicos y hoja de atención',
      },
    );

    if (!this.atencion_cerrada()) {
      opciones.push({
        id: 'alta',
        label: 'Alta',
        icon: 'fa-solid fa-circle-check',
        posicion: 'inferior',
        variant: 'advertencia',
        tooltip: 'Alta de emergencia / Cierre de atención',
      });
    }

    return opciones;
  });
  private readonly atencionId: number;
  private iniciar_atencion_al_abrir = false;
  private evaluacion_solicitada = false;
  private funciones_biologicas_solicitadas = false;
  private funciones_biologicas_reevaluacion_solicitadas = false;
  private examenes_regionales_solicitados = false;
  private examenes_regionales_reevaluacion_solicitados = false;
  private diagnosticos_solicitados = false;
  private apoyos_diagnosticos_solicitados = false;
  private laboratorio_solicitado = false;
  private historial_laboratorio_solicitado = false;
  private proced_enf_solicitado = false;
  private hospitalizacion_solicitada = false;
  private interconsultas_solicitadas = false;
  private signos_vitales_solicitados = false;

  constructor() {
    this.atencionId = Number(this.route.snapshot.paramMap.get('atencion_id'));
    this.iniciar_atencion_al_abrir = window.history.state?.iniciar_atencion === true;
    if (!Number.isInteger(this.atencionId) || this.atencionId < 1) {
      this.mostrar_error('La atención indicada no es válida.');
      void this.volver_a_cola();
      return;
    }

    let loaderIniciado = false;
    effect(() => {
      const iniciando = this.cargando() || this.iniciando_atencion();
      if (iniciando && !loaderIniciado) {
        loaderIniciado = true;
        this.loadingService.iniciar();
      } else if (!iniciando && loaderIniciado) {
        loaderIniciado = false;
        this.loadingService.finalizar();
      }
    });
    this.destroyRef.onDestroy(() => {
      if (loaderIniciado) {
        this.loadingService.finalizar();
      }
    });

    effect(() => {
       if (this.vista_principal() === 'reevaluacion') {
         this.cargar_evaluacion(4);
         this.cargar_examenes_regionales(4);
         this.cargar_funciones_biologicas(4);
      }
    });

    effect(() => {
      const pestana = this.pestana_activa();

      if (pestana === 'enfermedad') {
        this.cargar_evaluacion();
        this.cargar_funciones_biologicas();
      } else if (pestana === 'evaluacion') {
        this.cargar_evaluacion();
        this.cargar_examenes_regionales();
      } else if (pestana === 'diagnosticos') {
        this.cargar_diagnosticos();
      } else if (pestana === 'ordenes_medicas') {
        this.cargar_diagnosticos();
        this.cargar_apoyos_diagnosticos();
        this.cargar_laboratorio();
        this.cargar_proced_enf();
        this.cargar_interconsultas();
      } else if (pestana === 'apoyo') {
        this.cargar_diagnosticos();
        this.cargar_apoyos_diagnosticos();
      } else if (pestana === 'laboratorio') {
        this.cargar_diagnosticos();
        this.cargar_laboratorio();
      } else if (pestana === 'proced_enf') {
        this.cargar_proced_enf();
      } else if (pestana === 'hospitalizacion') {
        this.cargar_diagnosticos();
        this.cargar_hospitalizacion();
      } else if (pestana === 'receta') {
        this.cargar_diagnosticos();
      }
    });

    toObservable(this.termino_diagnostico)
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((termino) => {
          const termino_normalizado = termino.trim();
          if (termino_normalizado.length < 2) {
            this.buscandoDiagnostico.set(false);
            return of([] as DiagnosticoCatalogo[]);
          }

          this.buscandoDiagnostico.set(true);
          return this.diagnosticoService.buscar_diagnosticos(termino_normalizado).pipe(
            switchMap(({ data }) => of(data)),
            finalize(() => this.buscandoDiagnostico.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.resultados_diagnostico.set(data),
        error: (error: { message?: string }) => {
          this.resultados_diagnostico.set([]);
          this.mostrar_error(error.message ?? 'No se pudo buscar el diagnóstico.');
        },
      });

    this.cargar_atencion();
  }

  actualizar_evaluacion(campo: keyof EvaluacionMedicaData, event: Event): void {
    const valor = (event.target as HTMLTextAreaElement).value;
    this.evaluacion_form.update((actual) => ({ ...actual, [campo]: valor }));
  }

  actualizar_evaluacion_reevaluacion(campo: keyof EvaluacionMedicaData, event: Event): void {
    const valor = (event.target as HTMLTextAreaElement).value;
    this.evaluacion_reevaluacion_form.update((actual) => ({ ...actual, [campo]: valor }));
  }

  actualizar_tipo_regional_reevaluacion(tipo: 1 | 2): void {
    this.evaluacion_reevaluacion_form.update((actual) => ({
      ...actual,
      tipo_reg_evaluac: tipo,
      examen_regional: tipo === 1 ? '' : actual.examen_regional,
    }));
  }

  abrir_hoja_lesiones(): void {
    if (!this.es_caso_agresion()) {
      return;
    }
    this.hojaLesionesModal()?.abrir();
  }

  abrir_antecedentes_alergias(): void {
    this.antecedentes()?.abrir();
  }

  seleccionar_accion(accion: string): void {
    if (accion === 'pacientes') {
      void this.volver_a_cola();
      return;
    }

    if (accion === 'antecedentes') {
      this.abrir_antecedentes_alergias();
      return;
    }

    if (accion === 'hoja_lesiones' || accion === 'agresion') {
      this.abrir_hoja_lesiones();
      return;
    }

    if (accion === 'atencion' || accion === 'hoja_atencion') {
      this.vista_principal.set('atencion');
      this.pestana_activa.set('enfermedad');
      return;
    }

    if (accion === 'reevaluacion') {
      this.cargar_diagnosticos();
      this.cargar_laboratorio();
      this.vista_principal.set('reevaluacion');
      return;
    }

    if (accion === 'evolucion') {
      this.vista_principal.set('atencion');
      this.pestana_activa.set('enfermedad');
      return;
    }

    if (accion === 'ordenes') {
      this.vista_principal.set('atencion');
      this.pestana_activa.set('proced_enf');
      return;
    }

    if (accion === 'descanso_medico') {
      this.ver_pdf_descanso_medico();
      return;
    }

    if (accion === 'referencias' || accion === 'referencia') {
      this.referenciaModal()?.abrir(this.atencionId);
      return;
    }

    if (accion === 'contrareferencia') {
      this.contrareferenciaModal()?.abrir(1);
      return;
    }

    if (accion === 'reportes') {
      this.imprimir_hoja_atencion();
      return;
    }

    if (accion === 'alta' || accion === 'finalizar') {
      if (this.atencion_cerrada()) return;
      void this.abrir_finalizacion();
      return;
    }

    const pestanaPorAccion: Record<string, string> = {
      historial_medico: 'enfermedad',
      resultados: 'apoyo',
      medicamentos: 'receta',
    };
    const pestana = pestanaPorAccion[accion];
    if (pestana) {
      this.pestana_activa.set(pestana);
      return;
    }

    this.mostrar_alerta(
      'Esta sección estará disponible al implementar su contrato clínico.',
      'info',
    );
  }

  guardar_enfermedad_actual(event: Event): void {
    this.guardar_evaluacion_seccion(
      event,
      this.funciones_biologicas(),
      [],
      'Enfermedad actual guardada correctamente.',
      'No se pudo guardar la enfermedad actual.',
    );
  }

  guardar_evaluacion_clinica(event: Event): void {
    this.guardar_evaluacion_seccion(
      event,
      [],
      this.evaluacion_form().tipo_reg_evaluac === 1 ? this.examenes_regionales() : undefined,
      'Evaluación clínica guardada correctamente.',
      'No se pudo guardar la evaluación clínica.',
    );
  }

  guardar_evaluacion(event: Event): void {
    this.guardar_evaluacion_seccion(
      event,
      this.funciones_biologicas(),
      this.evaluacion_form().tipo_reg_evaluac === 1 ? this.examenes_regionales() : undefined,
      'Evaluación médica guardada correctamente.',
      'No se pudo guardar la evaluación médica.',
    );
  }

  private guardar_evaluacion_seccion(
    event: Event,
    funciones_biologicas: FuncionBiologica[],
    examenes_regionales: ExamenRegional[] | undefined,
    mensaje_exito: string,
    mensaje_error: string,
  ): void {
    event.preventDefault();
    if (this.guardandoEvaluacion()) {
      return;
    }

    if (!this.atencion_iniciada()) {
      this.mostrar_alerta('Debe iniciar la atención desde la cola médica.', 'warning');
      return;
    }

    this.guardandoEvaluacion.set(true);
    this.evaluacionService
      .guardar_evaluacion(
        {
          atencion_id: this.atencionId,
          evaluacion: this.evaluacion_form(),
          funciones_biologicas,
          examenes_regionales,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoEvaluacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.evaluacion.set(data);
          this.evaluacion_form.set(this.formulario_desde_respuesta(data));
          this.mostrar_alerta(mensaje_exito, 'success');
        },
        error: (error: { message?: string }) => this.mostrar_error(error.message ?? mensaje_error),
      });
  }

  private formulario_desde_respuesta(data: EvaluacionMedicaResponse): EvaluacionMedicaData {
    return {
      id_eva_medica: data.evaluacion_id,
      id_tipo_nota: data.id_tipo_nota ?? null,
      id_tipo_evaluac: data.id_tipo_evaluac ?? null,
      id_prog_per: data.id_prog_per ?? null,
      tiempo_enfermedad: data.tiempo_enfermedad ?? '',
      motivo_consulta: data.motivo_consulta ?? '',
      anamnesis: data.anamnesis ?? '',
      examen_regional: data.examen_regional ?? '',
      signos_y_sintomas: data.signos_y_sintomas ?? '',
      relato: data.relato ?? '',
      plan_tratamiento: data.plan_tratamiento ?? '',
      hallazgos_clinicos: data.hallazgos_clinicos ?? null,
      conclusiones_medicas: data.conclusiones_medicas ?? null,
      tipo_reg_evaluac: data.tipo_reg_evaluac ?? 1,
      condi_evolutiva: data.condi_evolutiva ?? undefined,
    };
  }

  imprimir_hoja_atencion(): void {
    this.evaluacionService.descargar_hoja_atencion(this.atencionId, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (archivo: Blob) => {
        this.documentoVisor.abrir(archivo, `hoja_atencion_${this.atencionId}.pdf`);
      },
      error: (error: { message?: string }) => {
        this.mostrar_error(
          error.message ?? 'No se pudo generar la Hoja de Atención de Emergencia.',
        );
      },
    });
  }

  private cargar_atencion(): void {
    this.cargando.set(true);
    this.triajeService
      .obtener_datos_atencion_medica(this.atencionId)
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.atencion.set(data);
          this.cargar_signos_vitales();
          this.cargar_alergias_inicial();
          this.iniciar_atencion_si_corresponde(data.fecha_hora_llamada_med);
          this.verificar_alerta_agresion();
        },
        error: (error: { message?: string }) => {
          this.mostrar_error(error.message ?? 'No se pudo consultar la atención.');
          void this.volver_a_cola();
        },
      });
  }

  on_hoja_lesiones_guardada(): void {
    this.tiene_hoja_lesiones.set(true);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(`agresion_alerta_vista_${this.atencionId}`, '1');
    }
  }

  private verificar_alerta_agresion(): void {
    if (!this.es_caso_agresion()) {
      return;
    }

    this.lesionService.obtener_lesiones(this.atencionId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        const yaRegistrada = Boolean(data && data.id_atencion_lesion);
        this.tiene_hoja_lesiones.set(yaRegistrada);

        if (yaRegistrada) {
          if (typeof window !== 'undefined' && window.sessionStorage) {
            window.sessionStorage.setItem(`agresion_alerta_vista_${this.atencionId}`, '1');
          }
          return;
        }

        const prompt_agresion = async () => {
          const yaVista =
            typeof window !== 'undefined' &&
            window.sessionStorage?.getItem(`agresion_alerta_vista_${this.atencionId}`) === '1';

          if (yaVista) {
            return;
          }

          const confirmed = await this.alertaDialog().open({
            tipo: 'warning',
            titulo: 'Paciente ingresó por agresión',
            mensaje: 'El paciente fue registrado en triaje con motivo de agresión. ¿Desea llenar la Hoja de Registro de Lesiones ahora?',
            texto_confirmar: 'Llenar hoja de lesiones',
            texto_cancelar: 'Continuar atención normal',
            mostrar_cancelar: true,
            cerrar_fuera: true,
          });

          if (typeof window !== 'undefined' && window.sessionStorage) {
            window.sessionStorage.setItem(`agresion_alerta_vista_${this.atencionId}`, '1');
          }

          if (confirmed) {
            this.abrir_hoja_lesiones();
          }
        };

        void prompt_agresion();
      },
      error: () => {
        const yaVista =
          typeof window !== 'undefined' &&
          window.sessionStorage?.getItem(`agresion_alerta_vista_${this.atencionId}`) === '1';
        if (yaVista) return;

        void this.alertaDialog()
          .open({
            tipo: 'warning',
            titulo: 'Paciente ingresó por agresión',
            mensaje: 'El paciente fue registrado en triaje con motivo de agresión. ¿Desea llenar la Hoja de Registro de Lesiones ahora?',
            texto_confirmar: 'Llenar hoja de lesiones',
            texto_cancelar: 'Continuar atención normal',
            mostrar_cancelar: true,
            cerrar_fuera: true,
          })
          .then((confirmed) => {
            if (typeof window !== 'undefined' && window.sessionStorage) {
              window.sessionStorage.setItem(`agresion_alerta_vista_${this.atencionId}`, '1');
            }
            if (confirmed) {
              this.abrir_hoja_lesiones();
            }
          });
      },
    });
  }

  private iniciar_atencion_si_corresponde(fecha_hora_llamada_med: string | null): void {
    if (!this.iniciar_atencion_al_abrir || fecha_hora_llamada_med || this.iniciando_atencion()) {
      return;
    }

    this.iniciar_atencion_al_abrir = false;
    this.iniciando_atencion.set(true);
    this.triajeService
      .iniciar_atencion(this.atencionId, true)
      .pipe(finalize(() => this.iniciando_atencion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          const atencion_actual = this.atencion();

          if (!atencion_actual) {
            this.cargar_atencion();
            return;
          }

          this.atencion.set({
            ...atencion_actual,
            estado_codigo: data.estado_codigo,
            estado_nombre: data.estado_nombre,
            fecha_hora_llamada_med: data.fecha_hora_llamada_med,
          });
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(error.message ?? 'No se pudo iniciar la atención médica.'),
      });
  }

  private cargar_evaluacion(id_tipo_nota: 1 | 4 = 1): void {
    if (id_tipo_nota === 1 && this.evaluacion_solicitada) return;

    if (id_tipo_nota === 1) {
      this.evaluacion_solicitada = true;
    }
    this.cargandoEvaluacion.set(true);
    this.evaluacionService
      .obtener_evaluacion(this.atencionId, id_tipo_nota)
      .pipe(finalize(() => this.cargandoEvaluacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          if (id_tipo_nota === 4) {
            this.evaluacion_reevaluacion.set(data);
          } else {
            this.evaluacion.set(data);
          }
          if (data) {
            const formulario = {
              id_eva_medica: data.evaluacion_id,
              id_tipo_nota: data.id_tipo_nota ?? null,
              id_tipo_evaluac: data.id_tipo_evaluac ?? null,
              id_prog_per: data.id_prog_per ?? null,
              tiempo_enfermedad: data.tiempo_enfermedad ?? '',
              motivo_consulta: data.motivo_consulta ?? '',
              anamnesis: data.anamnesis ?? '',
              examen_regional: data.examen_regional ?? '',
              signos_y_sintomas: data.signos_y_sintomas ?? '',
              relato: data.relato ?? '',
            plan_tratamiento: data.plan_tratamiento ?? '',
            hallazgos_clinicos: data.hallazgos_clinicos ?? null,
            conclusiones_medicas: data.conclusiones_medicas ?? null,
            tipo_reg_evaluac: data.tipo_reg_evaluac ?? 1,
              condi_evolutiva: data.condi_evolutiva ?? undefined,
            };
            if (id_tipo_nota === 4) {
              this.evaluacion_reevaluacion_form.set(formulario);
            } else {
              this.evaluacion_form.set(formulario);
            }
          }
        },
        error: (error: { message?: string }) => {
          if (id_tipo_nota === 1) {
            this.evaluacion_solicitada = false;
          }
          this.mostrar_error(
            error.message ?? 'No se pudo consultar la evaluación médica.',
          );
        },
      });
  }

  private cargar_funciones_biologicas(id_tipo_nota: 1 | 4 = 1): void {
    const solicitadas = id_tipo_nota === 4
      ? this.funciones_biologicas_reevaluacion_solicitadas
      : this.funciones_biologicas_solicitadas;
    if (solicitadas) return;

    if (id_tipo_nota === 4) {
      this.funciones_biologicas_reevaluacion_solicitadas = true;
    } else {
      this.funciones_biologicas_solicitadas = true;
    }
    this.cargandoFuncionesBiologicas.set(true);
    this.evaluacionService
      .obtener_funciones_biologicas(this.atencionId, id_tipo_nota)
      .pipe(finalize(() => this.cargandoFuncionesBiologicas.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
           next: ({ data }) => {
             if (id_tipo_nota === 4) {
               this.funciones_biologicas_reevaluacion.set(data);
             } else {
               this.funciones_biologicas.set(data);
             }
           },
        error: (error: { message?: string }) => {
          if (id_tipo_nota === 4) {
            this.funciones_biologicas_reevaluacion_solicitadas = false;
          } else {
            this.funciones_biologicas_solicitadas = false;
          }
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las funciones biológicas.',
          );
        },
      });
  }

  private cargar_examenes_regionales(id_tipo_nota: 1 | 4 = 1): void {
    const solicitados = id_tipo_nota === 4
      ? this.examenes_regionales_reevaluacion_solicitados
      : this.examenes_regionales_solicitados;
    if (solicitados) return;

    if (id_tipo_nota === 4) {
      this.examenes_regionales_reevaluacion_solicitados = true;
    } else {
      this.examenes_regionales_solicitados = true;
    }
    this.cargandoExamenesRegionales.set(true);
    this.evaluacionService
      .obtener_examenes_regionales(this.atencionId, id_tipo_nota)
      .pipe(finalize(() => this.cargandoExamenesRegionales.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
           if (id_tipo_nota === 4) {
             this.examenes_regionales_reevaluacion.set(data.examenes_regionales);
             this.estados_examen_regional_reevaluacion.set(data.estados);
             this.evaluacion_reevaluacion_form.update((actual) => ({
               ...actual,
               tipo_reg_evaluac: data.tipo_reg_evaluac,
             }));
           } else {
             this.examenes_regionales.set(data.examenes_regionales);
             this.estados_examen_regional.set(data.estados);
             this.evaluacion_form.update((actual) => ({
               ...actual,
               tipo_reg_evaluac: data.tipo_reg_evaluac,
             }));
           }
        },
        error: (error: { message?: string }) => {
          if (id_tipo_nota === 4) {
            this.examenes_regionales_reevaluacion_solicitados = false;
          } else {
            this.examenes_regionales_solicitados = false;
          }
          this.mostrar_error(
            error.message ?? 'No se pudo consultar el examen regional.',
          );
        },
      });
  }

  private cargar_diagnosticos(): void {
    if (this.diagnosticos_solicitados) return;

    this.diagnosticos_solicitados = true;
    this.cargandoDiagnosticos.set(true);
    this.diagnosticoService
      .obtener_diagnosticos(this.atencionId)
      .pipe(finalize(() => this.cargandoDiagnosticos.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.diagnosticos.set(data.diagnosticos);
          this.tipos_diagnostico.set(data.tipos);
          this.clasificaciones_diagnostico.set(data.clasificaciones ?? []);
        },
        error: (error: { message?: string }) => {
          this.diagnosticos_solicitados = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar los diagnósticos.',
          );
        },
      });
  }

  buscar_diagnosticos(termino: string): void {
    this.termino_diagnostico.set(termino);
  }

  private cargar_apoyos_diagnosticos(): void {
    if (this.apoyos_diagnosticos_solicitados) return;

    this.apoyos_diagnosticos_solicitados = true;
    this.cargandoApoyosDiagnosticos.set(true);
    this.imagenService
      .obtener_apoyos_diagnosticos(this.atencionId)
      .pipe(finalize(() => this.cargandoApoyosDiagnosticos.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.actualizar_apoyos_diagnosticos(data),
        error: (error: { message?: string }) => {
          this.apoyos_diagnosticos_solicitados = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las solicitudes de apoyo diagnóstico.',
          );
        },
      });
  }

  private actualizar_apoyos_diagnosticos(data: ApoyoDiagnosticoContexto): void {
    this.ordenes_imagen.set(data.ordenes);
    this.prioridades_orden.set(data.prioridades);
  }

  private cargar_interconsultas(): void {
    if (this.interconsultas_solicitadas) return;

    this.interconsultas_solicitadas = true;
    this.cargandoInterconsultas.set(true);
    this.interconsultaService
      .obtener_interconsultas(this.atencionId)
      .pipe(finalize(() => this.cargandoInterconsultas.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.actualizar_interconsultas(data),
        error: (error: { message?: string }) => {
          this.interconsultas_solicitadas = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las interconsultas.',
          );
        },
      });
  }

  private actualizar_interconsultas(data: InterconsultaContexto): void {
    this.ordenes_interconsulta.set(data.ordenes);
    this.areas_interconsulta.set(data.areas);
    this.especialidades_interconsulta.set(data.especialidades);
    this.personal_interconsulta.set(data.personal);
    this.prioridades_orden.set(data.prioridades);
  }

  private cargar_laboratorio(): void {
    if (this.laboratorio_solicitado) return;

    this.laboratorio_solicitado = true;
    this.cargandoLaboratorio.set(true);
    this.laboratorioService
      .obtener_laboratorio(this.atencionId)
      .pipe(finalize(() => this.cargandoLaboratorio.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.actualizar_laboratorio(data),
        error: (error: { message?: string }) => {
          this.laboratorio_solicitado = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las solicitudes de laboratorio.',
          );
        },
      });
  }

  private actualizar_laboratorio(data: LaboratorioContexto): void {
    this.ordenes_laboratorio.set(data.ordenes);
    this.catalogo_laboratorio.set(data.catalogo);
    this.prioridades_orden.set(data.prioridades);
  }

  cargar_historial_laboratorio(): void {
    if (this.historial_laboratorio_solicitado) return;

    this.historial_laboratorio_solicitado = true;
    this.cargandoHistorialLaboratorio.set(true);
    this.laboratorioService
      .obtener_historial_laboratorio(this.atencionId)
      .pipe(finalize(() => this.cargandoHistorialLaboratorio.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.historial_laboratorio.set(data.ordenes),
        error: (error: { message?: string }) => {
          this.historial_laboratorio_solicitado = false;
          this.mostrar_error(
            error.message ?? 'No se pudo consultar el historial de laboratorio.',
          );
        },
      });
  }

  async guardar_laboratorio(evento: {
    prioridad_id: number;
    diagnostico_id: number;
    servicios: string[];
    eva_medica_id?: number | null;
  }): Promise<void> {
    if (this.guardandoLaboratorio()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: '¿Registrar orden de laboratorio?',
      mensaje: 'Se enviará la solicitud de exámenes de laboratorio seleccionados.',
      texto_confirmar: 'Sí, registrar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoLaboratorio.set(true);
    this.laboratorioService
      .guardar_laboratorio(
        {
          atencion_id: this.atencionId,
           prioridad_id: evento.prioridad_id,
           diagnostico_id: evento.diagnostico_id,
           servicios: evento.servicios,
           eva_medica_id: evento.eva_medica_id,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoLaboratorio.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_laboratorio(data);
          this.mostrar_alerta(
            'Solicitud de laboratorio registrada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo registrar la solicitud de laboratorio.',
          ),
      });
  }

  guardar_interconsulta(evento: {
    prioridad_id: number;
    diagnostico_id: number;
    especialidad_id: number;
    area_id: number;
    programacion_personal_id: number | null;
    que_solicita: string;
    observaciones: string;
    modalidad_atencion?: string;
    lugar_evaluacion?: string;
    solicita_examen?: string;
  }): void {
    if (this.guardandoInterconsulta()) return;

    this.guardandoInterconsulta.set(true);
    this.loadingService.iniciar();
    this.interconsultaService
      .guardar_interconsulta(
        {
          atencion_id: this.atencionId,
          prioridad_id: evento.prioridad_id,
          diagnostico_id: evento.diagnostico_id,
          especialidad_id: evento.especialidad_id,
          area_id: evento.area_id,
          programacion_personal_id: evento.programacion_personal_id,
          que_solicita: evento.que_solicita,
          observaciones: evento.observaciones,
          modalidad_atencion: evento.modalidad_atencion,
          lugar_evaluacion: evento.lugar_evaluacion,
          solicita_examen: evento.solicita_examen,
        },
        true,
      )
      .pipe(
        finalize(() => {
          this.guardandoInterconsulta.set(false);
          this.loadingService.finalizar();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ data }) => {
          this.actualizar_interconsultas(data);
          void this.alertaDialog().open({
            tipo: 'success',
            titulo: 'Interconsulta registrada',
            mensaje: 'La interconsulta fue registrada correctamente.',
            mostrar_cancelar: false,
            texto_confirmar: 'Aceptar',
          });
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(error.message ?? 'No se pudo registrar la interconsulta.'),
      });
  }

  async eliminar_interconsulta(interconsulta_id: number): Promise<void> {
    if (this.guardandoInterconsulta()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar solicitud de interconsulta?',
      mensaje: 'Se eliminará la interconsulta seleccionada de la atención médica.',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoInterconsulta.set(true);
    this.interconsultaService
      .eliminar_interconsulta(this.atencionId, interconsulta_id, true)
      .pipe(finalize(() => this.guardandoInterconsulta.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_interconsultas(data);
          this.mostrar_alerta('Interconsulta eliminada correctamente.', 'success');
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(error.message ?? 'No se pudo eliminar la interconsulta.'),
      });
  }

  async eliminar_laboratorio(laboratorio_id: number): Promise<void> {
    if (this.guardandoLaboratorio()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar orden de laboratorio?',
      mensaje: 'Se eliminará la solicitud de laboratorio de la atención médica.',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoLaboratorio.set(true);
    this.laboratorioService
      .eliminar_laboratorio(this.atencionId, laboratorio_id, true)
      .pipe(finalize(() => this.guardandoLaboratorio.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_laboratorio(data);
          this.mostrar_alerta(
            'Solicitud de laboratorio eliminada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo eliminar la solicitud de laboratorio.',
          ),
      });
  }

  private cargar_proced_enf(): void {
    if (this.proced_enf_solicitado) return;

    this.proced_enf_solicitado = true;
    this.cargandoProcedEnf.set(true);
    this.procedimientoEnfermeriaService
      .obtener_procedimientos_enfermeria(this.atencionId)
      .pipe(finalize(() => this.cargandoProcedEnf.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.actualizar_proced_enf(data),
        error: (error: { message?: string }) => {
          this.proced_enf_solicitado = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las actividades de enfermería.',
          );
        },
      });
  }

  private actualizar_proced_enf(data: ProcedEnfContexto): void {
    this.ordenes_proced_enf.set(data.ordenes);
    this.catalogo_proced_enf.set(data.catalogo);
    this.prioridades_orden.set(data.prioridades);
  }

  guardar_procedimiento_enfermeria(evento: {
    prioridad_id: number;
    servicios: Array<{ codigo: string; indicaciones?: string | null }>;
  }): void {
    if (this.guardandoProcedEnf()) return;

    this.guardandoProcedEnf.set(true);
    this.procedimientoEnfermeriaService
      .guardar_procedimiento_enfermeria(
        {
          atencion_id: this.atencionId,
          prioridad_id: evento.prioridad_id,
          servicios: evento.servicios,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoProcedEnf.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_proced_enf(data);
          this.mostrar_alerta(
            'Actividad de enfermería registrada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo registrar la actividad de enfermería.',
          ),
      });
  }

  async eliminar_procedimiento_enfermeria(procedimiento_id: number): Promise<void> {
    if (this.guardandoProcedEnf()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar actividad de enfermería?',
      mensaje: 'Se eliminará la orden de procedimiento seleccionada.',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoProcedEnf.set(true);
    this.procedimientoEnfermeriaService
      .eliminar_procedimiento_enfermeria(this.atencionId, procedimiento_id, true)
      .pipe(finalize(() => this.guardandoProcedEnf.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_proced_enf(data);
          this.mostrar_alerta(
            'Actividad de enfermería eliminada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo eliminar la actividad de enfermería.',
          ),
      });
  }

  private cargar_hospitalizacion(): void {
    if (this.hospitalizacion_solicitada) return;

    this.hospitalizacion_solicitada = true;
    this.cargandoHospitalizacion.set(true);
    this.hospitalizacionService
      .obtener_hospitalizacion(this.atencionId)
      .pipe(finalize(() => this.cargandoHospitalizacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.actualizar_hospitalizacion(data),
        error: (error: { message?: string }) => {
          this.hospitalizacion_solicitada = false;
          this.mostrar_error(
            error.message ?? 'No se pudieron consultar las órdenes de hospitalización.',
          );
        },
      });
  }

  private actualizar_hospitalizacion(data: HospitalizacionContexto): void {
    this.ordenes_hospitalizacion.set(data.ordenes);
    this.prioridades_orden.set(data.prioridades ?? []);
    this.motivos_hospitalizacion.set(data.motivos);
    this.tipos_estancia_hospitalizacion.set(data.tipos_estancia ?? []);
    this.servicios_destino_hospitalizacion.set(data.servicios_destino ?? []);
    this.tipos_dieta_hospitalizacion.set(data.tipos_dieta ?? []);
  }

  guardar_hospitalizacion(evento: {
    prioridad_id: number;
    diagnostico_ids: number[];
    motivo_id: number;
    tipo_hosp?: string | null;
    tipo_estancia_id?: number | null;
    servicio_destino_id?: number | null;
    estado_clinico?: string | null;
    tipo_dieta_id?: number | null;
    tipo_reposo?: string | null;
    ind_aislamiento?: number | null;
    dias_aprox_hos?: number | null;
    descripcion_motivo?: string | null;
    observacion: string;
    emitir_despues_de_guardar?: boolean;
  }): void {
    if (this.guardandoHospitalizacion()) return;

    this.guardandoHospitalizacion.set(true);
    this.hospitalizacionService
      .guardar_hospitalizacion(
        {
           atencion_id: this.atencionId,
           prioridad_id: evento.prioridad_id,
          diagnostico_ids: evento.diagnostico_ids,
          motivo_id: evento.motivo_id,
          observacion: evento.observacion,
          tipo_hosp: evento.tipo_hosp ?? null,
          tipo_estancia_id: evento.tipo_estancia_id ?? null,
          servicio_destino_id: evento.servicio_destino_id ?? null,
          estado_clinico: evento.estado_clinico ?? null,
          tipo_dieta_id: evento.tipo_dieta_id ?? null,
          tipo_reposo: evento.tipo_reposo ?? null,
          ind_aislamiento: evento.ind_aislamiento ?? null,
          dias_aprox_hos: evento.dias_aprox_hos ?? null,
          descripcion_motivo: evento.descripcion_motivo ?? null,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoHospitalizacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
           this.actualizar_hospitalizacion(data);
           if (evento.emitir_despues_de_guardar) {
             this.guardandoHospitalizacion.set(false);
             this.emitir_hospitalizacion();
             return;
           }
            this.mostrar_alerta(
             'Orden de hospitalización registrada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
             error.message ?? 'No se pudo registrar la orden de hospitalización.',
          ),
      });
  }

  emitir_hospitalizacion(): void {
    if (this.guardandoHospitalizacion()) return;

    this.guardandoHospitalizacion.set(true);
    this.hospitalizacionService
      .emitir_hospitalizacion(this.atencionId, true)
      .pipe(finalize(() => this.guardandoHospitalizacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_hospitalizacion(data);
          this.mostrar_alerta(
            'Orden de hospitalización emitida a bandeja correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo emitir la orden de hospitalización.',
          ),
      });
  }

  async eliminar_hospitalizacion(orden_hospitalizacion_id: number): Promise<void> {
    if (this.guardandoHospitalizacion()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar orden de hospitalización?',
      mensaje: 'Se eliminará la orden de hospitalización seleccionada.',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoHospitalizacion.set(true);
    this.hospitalizacionService
      .eliminar_hospitalizacion(this.atencionId, orden_hospitalizacion_id, true)
      .pipe(finalize(() => this.guardandoHospitalizacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_hospitalizacion(data);
          this.mostrar_alerta(
            'Orden de hospitalización eliminada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo eliminar la orden de hospitalización.',
          ),
      });
  }

  private cargar_signos_vitales(): void {
    if (this.signos_vitales_solicitados) return;

    this.signos_vitales_solicitados = true;
    this.cargandoSignosVitales.set(true);
    this.signosVitalesService
      .obtener_signos_vitales(this.atencionId)
      .pipe(finalize(() => this.cargandoSignosVitales.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.signos_vitales.set(data),
        error: (error: { message?: string }) => {
          this.signos_vitales_solicitados = false;
          this.mostrar_error(
            error.message ?? 'No se pudo consultar el historial de signos vitales.',
          );
        },
      });
  }

  private cargar_alergias_inicial(): void {
    this.alergiaService.obtener_alergias(this.atencionId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        this.alergias.set(data?.alergias ?? []);
      },
      error: () => {},
    });
  }

  guardar_signos_vitales(evento: {
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
    eva_medica_id?: number | null;
  }): void {
    if (this.guardandoSignosVitales()) return;

    this.errorGuardadoSignosVitales.set(null);
    this.guardandoSignosVitales.set(true);
    this.signosVitalesService
      .guardar_signos_vitales(
        {
          atencion_id: this.atencionId,
          eva_medica_id: evento.eva_medica_id,
          detalles: evento.detalles,
          observaciones: evento.observaciones,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoSignosVitales.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.signos_vitales.set(data);
          this.mostrar_alerta('Signos vitales registrados correctamente.', 'success');
        },
        error: (error: { message?: string }) => {
          const mensaje = error.message ?? 'No se pudieron registrar los signos vitales.';
          this.errorGuardadoSignosVitales.set(mensaje);
          this.mostrar_error(mensaje);
        },
      });
  }

  abrir_registro_signos_vitales(): void {
    this.signosVitalesComponent()?.abrir_modal();
  }

  actualizar_signos_vitales(evento: {
    control_vital_id: number;
    detalles: TriajeDetalleRequest[];
    observaciones: string | null;
    eva_medica_id?: number | null;
  }): void {
    if (this.guardandoSignosVitales()) return;

    this.errorGuardadoSignosVitales.set(null);
    this.guardandoSignosVitales.set(true);
    this.signosVitalesService
      .actualizar_signos_vitales(
        {
          atencion_id: this.atencionId,
          control_vital_id: evento.control_vital_id,
          eva_medica_id: evento.eva_medica_id,
          detalles: evento.detalles,
          observaciones: evento.observaciones,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoSignosVitales.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.signos_vitales.set(data);
          this.mostrar_alerta('Signos vitales actualizados correctamente.', 'success');
        },
        error: (error: { message?: string }) => {
          const mensaje = error.message ?? 'No se pudieron actualizar los signos vitales.';
          this.errorGuardadoSignosVitales.set(mensaje);
          this.mostrar_error(mensaje);
        },
      });
  }

  eliminar_signos_vitales(control: ControlVitalHistorial): void {
    if (this.guardandoSignosVitales()) return;

    this.guardandoSignosVitales.set(true);
    this.signosVitalesService
      .anular_signos_vitales(
        {
          atencion_id: this.atencionId,
          control_vital_id: control.id_control_vital,
          motivo: null,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoSignosVitales.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.signos_vitales.set(data);
          this.mostrar_alerta('Control de signos vitales anulado correctamente.', 'success');
        },
        error: (error: { message?: string }) => {
          this.mostrar_error(error.message ?? 'No se pudo anular el control de signos vitales.');
        },
      });
  }

  buscar_servicios_imagen(termino: string): void {
    if (termino.trim().length < 2) {
      this.resultados_servicio_imagen.set([]);
      this.buscandoServicioImagen.set(false);
      return;
    }

    this.buscandoServicioImagen.set(true);
    this.imagenService
      .buscar_servicios_imagen(termino.trim())
      .pipe(finalize(() => this.buscandoServicioImagen.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.resultados_servicio_imagen.set(data),
        error: (error: { message?: string }) => {
          this.resultados_servicio_imagen.set([]);
          this.mostrar_error(
            error.message ?? 'No se pudieron buscar los servicios de imágenes.',
          );
        },
      });
  }

  guardar_apoyo_imagen(evento: {
    prioridad_id: number;
    diagnostico_id: number;
    servicio_codigo: string;
    requiere_contraste: boolean;
    datos_clinicos: string;
    observacion: string;
  }): void {
    if (this.guardandoApoyoDiagnostico()) return;

    this.guardandoApoyoDiagnostico.set(true);
    this.imagenService
      .guardar_apoyo_imagen(
        {
          atencion_id: this.atencionId,
          prioridad_id: evento.prioridad_id,
          diagnostico_id: evento.diagnostico_id,
          servicio_codigo: evento.servicio_codigo,
          requiere_contraste: evento.requiere_contraste,
          datos_clinicos: evento.datos_clinicos,
          observacion: evento.observacion,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoApoyoDiagnostico.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.actualizar_apoyos_diagnosticos(data);
          this.resultados_servicio_imagen.set([]);
          this.mostrar_alerta(
            'Solicitud de imágenes registrada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(
            error.message ?? 'No se pudo registrar la solicitud de imágenes.',
          ),
      });
  }

  guardar_apoyo_imagen_multiple(eventos: Array<{
    prioridad_id: number;
    diagnostico_id: number;
    servicio_codigo: string;
    requiere_contraste: boolean;
    datos_clinicos: string;
    observacion: string;
  }>): void {
    if (this.guardandoApoyoDiagnostico() || eventos.length === 0) return;

    this.guardandoApoyoDiagnostico.set(true);
    from(eventos)
      .pipe(
        concatMap((evento) => this.imagenService.guardar_apoyo_imagen({
          atencion_id: this.atencionId,
          prioridad_id: evento.prioridad_id,
          diagnostico_id: evento.diagnostico_id,
          servicio_codigo: evento.servicio_codigo,
          requiere_contraste: evento.requiere_contraste,
          datos_clinicos: evento.datos_clinicos,
          observacion: evento.observacion,
        }, true)),
        finalize(() => this.guardandoApoyoDiagnostico.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ data }) => this.actualizar_apoyos_diagnosticos(data),
        complete: () => this.mostrar_alerta('Solicitudes de imágenes registradas correctamente.', 'success'),
        error: (error: { message?: string }) => this.mostrar_error(error.message ?? 'No se pudieron registrar las solicitudes de imágenes.'),
      });
  }

  guardar_diagnostico(
    lista: Array<{
      cie10_id: number;
      tipo_id: number;
      clasificacion_id: number;
      observacion: string;
    }>,
  ): void {
    if (this.guardandoDiagnostico() || !lista || lista.length === 0) return;

    const eva_medica_id = this.vista_principal() === 'reevaluacion'
      ? this.evaluacion_reevaluacion_form().id_eva_medica ?? this.evaluacion_reevaluacion()?.evaluacion_id
      : this.evaluacion_form().id_eva_medica ?? this.evaluacion()?.evaluacion_id;

    if (!eva_medica_id) {
      void this.alertaDialog().open({
        tipo: 'warning',
        titulo: 'Evaluación médica requerida',
        mensaje: 'Debe registrar la evaluación médica antes de agregar diagnósticos.',
      });
      return;
    }

    const inicio_guardado = performance.now();
    this.guardandoDiagnostico.set(true);

    let guardados = 0;
    const total = lista.length;

    const procesarSiguiente = (index: number) => {
      if (index >= total) {
        this.finalizar_guardado_diagnostico(inicio_guardado);
        void this.alertaDialog().open({
          tipo: 'success',
          titulo: 'Diagnósticos registrados',
          mensaje: `${total} diagnóstico(s) registrado(s) correctamente.`,
        });
        return;
      }

      const item = lista[index];
      this.diagnosticoService
        .guardar_diagnostico(
          {
            atencion_id: this.atencionId,
            eva_medica_id,
            cie10_id: item.cie10_id,
            tipo_id: item.tipo_id,
            clasificacion_id: item.clasificacion_id,
            observacion: item.observacion,
          },
          index === 0,
        )
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: ({ data }) => {
            this.diagnosticos.set(data.diagnosticos);
            this.tipos_diagnostico.set(data.tipos);
            this.clasificaciones_diagnostico.set(data.clasificaciones ?? []);
            this.resultados_diagnostico.set([]);
            procesarSiguiente(index + 1);
          },
          error: (error: { message?: string }) => {
            this.finalizar_guardado_diagnostico(inicio_guardado);
            void this.alertaDialog().open({
              tipo: 'error',
              titulo: 'Error al registrar diagnóstico',
              mensaje: error.message ?? `Error al registrar el diagnóstico #${index + 1}.`,
            });
          },
        });
    };

    procesarSiguiente(0);
  }

  private finalizar_guardado_diagnostico(inicio_guardado: number): void {
    const duracion_minima = 500;
    const restante = Math.max(0, duracion_minima - (performance.now() - inicio_guardado));

    window.setTimeout(() => this.guardandoDiagnostico.set(false), restante);
  }

  actualizar_diagnostico(payload: {
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number | null;
    observacion: string;
    situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
    cie10_mod_id?: number | null;
    eva_medica_id?: number | null;
  }): void {
    if (this.guardandoDiagnostico()) return;

    this.guardandoDiagnostico.set(true);

    this.diagnosticoService
      .actualizar_diagnostico(
        {
          atencion_id: this.atencionId,
          diagnostico_id: payload.diagnostico_id,
          cie10_id: payload.cie10_id,
          tipo_id: payload.tipo_id,
          clasificacion_id: payload.clasificacion_id,
           observacion: payload.observacion,
           situ_dx: payload.situ_dx,
           cie10_mod_id: payload.cie10_mod_id,
           eva_medica_id: payload.eva_medica_id,
        },
        true,
      )
      .pipe(finalize(() => this.guardandoDiagnostico.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.diagnosticos.set(data.diagnosticos);
          this.tipos_diagnostico.set(data.tipos);
          this.clasificaciones_diagnostico.set(data.clasificaciones ?? []);
          this.mostrar_alerta('Diagnóstico actualizado correctamente.');
        },
        error: (error: { message?: string }) => {
          this.mostrar_error(error.message ?? 'Error al actualizar el diagnóstico.');
        },
      });
  }

  async eliminar_diagnostico(diagnostico_id: number): Promise<void> {
    if (this.guardandoDiagnostico()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar diagnóstico?',
      mensaje: '¿Está seguro de eliminar este diagnóstico de la atención médica?',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.guardandoDiagnostico.set(true);
    this.diagnosticoService
      .eliminar_diagnostico(this.atencionId, diagnostico_id, true)
      .pipe(finalize(() => this.guardandoDiagnostico.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.diagnosticos.set(data.diagnosticos);
          this.tipos_diagnostico.set(data.tipos);
          this.clasificaciones_diagnostico.set(data.clasificaciones ?? []);
          this.mostrar_alerta('Diagnóstico eliminado correctamente.', 'success');
        },
        error: (error: { message?: string }) =>
          this.mostrar_error(error.message ?? 'No se pudo eliminar el diagnóstico.'),
      });
  }

  actualizar_tipo_regional(tipo: 1 | 2): void {
    this.evaluacion_form.update((actual) => ({
      ...actual,
      tipo_reg_evaluac: tipo,
    }));
  }

  actualizar_condicion_evolutiva(condicion: CondicionEvolutiva): void {
    this.evaluacion_form.update((actual) => ({ ...actual, condi_evolutiva: condicion }));
  }

  private formularioInicial(): EvaluacionMedicaData {
    return {
      tiempo_enfermedad: '',
      motivo_consulta: '',
      anamnesis: '',
      examen_regional: '',
      signos_y_sintomas: '',
      relato: '',
      plan_tratamiento: '',
      tipo_reg_evaluac: 1,
      condi_evolutiva: undefined,
    };
  }

  async ejecutar_guardar_alta(evento: GuardarAltaEvent): Promise<void> {
    const atencionId = this.atencionId;
    if (!atencionId || this.guardandoAlta()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: '¿Confirmar Alta Médica?',
      mensaje: 'Se procederá con el cierre de la atención médica y el egreso del paciente. Esta acción no se puede deshacer.',
      texto_confirmar: 'Sí, confirmar alta',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });

    if (!confirmado) return;

    this.guardandoAlta.set(true);

    this.altaPacienteService
      .registrar(atencionId, {
        tipo_alta_id: evento.tipo_alta_id,
        egreso_id: evento.egreso_id,
        condi_alta_id: evento.condi_alta_id,
         resumen_egreso: evento.resumen_egreso,
         observaciones: evento.observaciones,
         motivo_ret_voluntario: evento.motivo_ret_voluntario,
         ind_act_fisica: evento.actividad_fisica,
         fecha_proxima_control: evento.fecha_proxima_cita,
         id_espec_prox_control: evento.especialidad_consulta_externa_id,
         fech_hora_fallecimiento: evento.fech_hora_fallecimiento,
         id_cie10_fallecimiento: evento.id_cie10_fallecimiento,
         ind_necropsia: evento.ind_necropsia,
         ape_nom_recibe_cuerpo: evento.ape_nom_recibe_cuerpo,
         descanso_medico: evento.descanso_medico,
      })
      .pipe(finalize(() => this.guardandoAlta.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.modalAlta()?.close();
          this.mostrar_alerta('Alta médica registrada correctamente.', 'success');

          this.cargar_atencion();
        },
        error: (error: { message?: string }) => {
          this.mostrar_error(error.message ?? 'No se pudo cerrar la atención médica.');
        },
      });
  }

  ver_pdf_descanso_medico(descansoId?: number): void {
    const atencionId = this.atencionId;
    if (!atencionId) return;

    this.descansoMedicoService.descargar_pdf_descanso(atencionId, descansoId, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (archivo: Blob) => {
        this.documentoVisor.abrir(archivo, `descanso_medico_${atencionId}.pdf`);
      },
      error: (error: { message?: string }) => {
        this.mostrar_error(
          error.message ?? 'No se pudo generar el Certificado de Descanso Médico.',
        );
      },
    });
  }

  async abrir_finalizacion(): Promise<void> {
    try {
        const { data } = await firstValueFrom(
        this.diagnosticoService.obtener_diagnosticos(this.atencionId, true),
      );
      this.diagnosticos.set(data.diagnosticos);
      this.tipos_diagnostico.set(data.tipos);
      this.clasificaciones_diagnostico.set(data.clasificaciones ?? []);
    } catch (error: any) {
      this.mostrar_error(
        error?.message ?? 'No se pudieron consultar los diagnósticos de la atención.',
      );
      return;
    }

    const form = this.evaluacion_form();
    const tieneEnfermedad = Boolean(
      form.tiempo_enfermedad?.trim() && form.motivo_consulta?.trim() && form.anamnesis?.trim(),
    );
    const tieneDiagnosticos = this.diagnosticos().length > 0;

    if (!tieneEnfermedad || !tieneDiagnosticos) {
      const pendientes: string[] = [];
      if (!tieneEnfermedad) pendientes.push('Enfermedad Actual (tiempo, motivo y síntomas)');
      if (!tieneDiagnosticos) pendientes.push('Al menos un Diagnóstico CIE-10');

      void this.alertaDialog().open({
        tipo: 'warning',
        titulo: 'Atención incompleta',
        mensaje: 'Para finalizar la atención debe completar y guardar:',
        detalles: pendientes.map((p, i) => ({ etiqueta: `${i + 1}.`, valor: p })),
        destacar_detalles: true,
        texto_confirmar: 'Entendido',
      });
      return;
    }

    if (this.es_caso_agresion() && !this.tiene_hoja_lesiones()) {
      const confirmacion = await this.alertaDialog().open({
        tipo: 'warning',
        titulo: 'Hoja de lesiones pendiente',
        mensaje: 'El paciente ingresó por motivo de agresión y aún no se ha registrado la Hoja de Registro de Lesiones médico-legal. ¿Desea registrarla antes de finalizar la atención?',
        texto_confirmar: 'Llenar hoja de lesiones',
        texto_cancelar: 'Omitir y continuar finalización',
        mostrar_cancelar: true,
      });

      if (confirmacion) {
        this.abrir_hoja_lesiones();
        return;
      }
    }

    const atencionId = this.atencionId;
    if (!atencionId) return;

    this.cierreAtencionService.obtener_cierre_atencion(atencionId, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        if (!data.puede_cerrar) {
          void this.alertaDialog().open({
            tipo: 'warning',
            titulo: 'Atención incompleta',
            mensaje: 'Para finalizar la atención debe subsanar:',
            detalles: (data.motivos ?? []).map((m: string, i: number) => ({
              etiqueta: `${i + 1}.`,
              valor: m,
            })),
            destacar_detalles: true,
            texto_confirmar: 'Entendido',
          });
          return;
        }

        this.destinos_cierre.set(data.destinos ?? []);
        this.paso_finalizacion.set('alta');
        this.modalAlta()?.open();
      },
      error: (error: { message?: string }) => {
        this.mostrar_error(error.message ?? 'No se pudieron consultar los requisitos de cierre.');
      },
    });
  }

  continuar_finalizacion(): void {
    const destino = this.destino_finalizacion();
    if (!destino) return;

    this.modalDestino()?.close();
    this.paso_finalizacion.set('alta');
    setTimeout(() => this.modalAlta()?.open(), 150);
  }

  volver_a_cola(): Promise<boolean> {
    return this.router.navigate(['/emergencia/atencion-medica']);
  }

  private mostrar_alerta(
    mensaje: string,
    tipo: AlertDialogTipo = 'success',
    duracion?: number,
  ): void {
    void this.alertaDialog().open({
      tipo,
      titulo: TITLE_MODAL,
      mensaje,
      duracion,
    });
  }

  private mostrar_error(mensaje?: string, duracion?: number): void {
    this.mostrar_alerta(mensaje ?? MESSAGE_ERROR_DEFAULT, 'error', duracion);
  }
}

const DETALLE_ATENCION_INICIAL: DetalleAtencionResponse = {
  atencion_id: 0,
  programacion_personal_id: null,
  codigo_episodio: 'Cargando atención',
  fecha_hora_ingreso: '',
  fecha_hora_llamada_med: null,
  fecha_hora_egr: null,
  estado_codigo: null,
  estado_nombre: 'Consultando información',
  estado_seguimiento: 'TRIADO',
  triaje_registrado: true,
  motivo_ingreso_id: null,
  motivo_ingreso: null,
  motivo_consulta: null,
  paciente: {
    paciente_id: 0,
    tipo_documento_id: null,
    tipo_documento: null,
    numero_documento: null,
    numero_historia: null,
    nombre_completo: 'Consultando paciente...',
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
    numero_historia: null,
  },
};
