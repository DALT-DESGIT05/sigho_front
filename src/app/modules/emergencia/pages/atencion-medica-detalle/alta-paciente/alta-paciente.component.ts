import { Component, DestroyRef, OnInit, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DateTime } from 'luxon';
import { Observable, map } from 'rxjs';
import { AutoCompleteComponent } from '../../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { CheckToggleComponent } from '../../../../../components/check-toggle/check-toggle.component';
import { CheckComponent } from '../../../../../components/check/check.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { RadioComponent } from '../../../../../components/radio/radio.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../components/select/select.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import {
  DescansoMedicoRegistro,
  ExcepcionDescansoMedico,
  RegistrarDescansoMedicoRequest,
  TipoDescansoMedico,
} from '../../../../../interfaces/emergencia/descanso-medico.interface';
import {
  DetalleAtencionResponse,
  Diagnostico,
  DiagnosticoCatalogo,
  EvaluacionMedicaData,
  TipoDiagnostico,
} from '../../../../../interfaces/emergencia/triaje.interface';
import { DiagnosticoService } from '../../../../../services/emergencia/diagnostico.service';
import {
  CondicionAlta,
  DestinoEgreso,
  TipoAlta,
} from '../../../../../interfaces/hospitalizacion/alta-paciente.interface';
import { DateService } from '../../../../../services/date.service';
import { AltaPacienteService } from '../../../../../services/hospitalizacion/alta-paciente.service';
import { DescansoMedicoService } from '../../../../../services/emergencia/descanso-medico.service';
import { UtilService } from '../../../../../services/util.service';
import { formatear_nombre_medico } from '../../../utils/nombre-medico.util';
import { EmergencyPatientCardComponent } from '../emergency-patient-card/emergency-patient-card.component';

export interface GuardarAltaEvent {
  tipo_alta_id: number;
  egreso_id: number;
  condi_alta_id: number;
  descanso_medico: RegistrarDescansoMedicoRequest | null;
  resumen_egreso: string;
  observaciones: string;
  motivo_ret_voluntario: string;
  actividad_fisica: 'SI' | 'NO' | null;
  fecha_proxima_cita: string | null;
  especialidad_consulta_externa_id: number | null;
  diagnostico_fallecimiento: DiagnosticoCatalogo | null;
  tipo_diagnostico_fallecimiento_id: number | null;
  clasificacion_diagnostico_fallecimiento_id: number | null;
  indicador_necropsia: boolean;
  datos_familiar_recibe_cuerpo: string;
  fech_hora_fallecimiento: string | null;
  id_cie10_fallecimiento: number | null;
  ind_necropsia: boolean | null;
  ape_nom_recibe_cuerpo: string | null;
}

@Component({
  selector: 'app-alta-paciente',
  standalone: true,
  imports: [
    AutoCompleteComponent,
    ButtonComponent,
    CheckToggleComponent,
    CheckComponent,
    InputDateComponent,
    InputTextComponent,
    ModalComponent,
    RadioComponent,
    SelectComponent,
    TextAreaComponent,
    EmergencyPatientCardComponent,
  ],
  templateUrl: './alta-paciente.component.html',
  styleUrl: './alta-paciente.component.scss',
})
export class AltaPacienteComponent implements OnInit {
  private readonly descansoMedicoService = inject(DescansoMedicoService);
  private readonly altaPacienteService = inject(AltaPacienteService);
  private readonly dateService = inject(DateService);
  private readonly utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      if (this.es_alta_fallecimiento() && this.diagnosticoFallecimiento() === null) {
        this.inicializar_diagnostico_fallecimiento();
      }
    });
  }

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly formulario = input.required<EvaluacionMedicaData>();
  readonly ultimaReevaluacion = input<EvaluacionMedicaData | null>(null);
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly destinoCodigo = input<string>('EGR');
  readonly guardando = input<boolean>(false);

  readonly guardar_alta = output<GuardarAltaEvent>();
  readonly ver_pdf_descanso = output<number>();
  readonly cerrar = output<void>();

  actividad_fisica: 'SI' | 'NO' | null = null;
  resumen_egreso = '';
  observaciones = '';
  readonly diagnosticoFallecimiento = signal<DiagnosticoCatalogo | null>(null);
  readonly tipoDiagnosticoFallecimientoId = signal<number | null>(null);
  readonly clasificacionDiagnosticoFallecimientoId = signal<number | null>(null);
  readonly indicadorNecropsia = signal<boolean>(false);
  datosFamiliarRecibeCuerpo = '';


  readonly cargandoDescanso = signal<boolean>(false);
  readonly catalogoDescansoCargado = signal<boolean>(false);
  readonly tiposDescanso = signal<TipoDescansoMedico[]>([]);
  readonly excepcionesDisponibles = signal<ExcepcionDescansoMedico[]>([]);
  readonly descansoExistente = signal<DescansoMedicoRegistro | null>(null);

  readonly requiereDescansoMedico = signal<boolean>(false);
  readonly indicadorDescanso = signal<1 | 2>(1);
  tipoDescansoId: SelectValue = null;
  readonly fechaInicioDescanso = signal<string | null>(
    DateTime.now().setZone(this.dateService.defaultZone).toISODate(),
  );
  readonly fechaFinDescanso = signal<string | null>(
    DateTime.now().setZone(this.dateService.defaultZone).toISODate(),
  );
  readonly fechaHoraAlta = signal<string>(
    DateTime.now().setZone(this.dateService.defaultZone).toFormat("yyyy-MM-dd'T'HH:mm"),
  );
  descripcionClinicaDescanso = '';
  readonly excepcionesSeleccionadas = signal<Set<number>>(new Set());
  readonly tiposAlta = signal<TipoAlta[]>([]);
  readonly destinosEgreso = signal<DestinoEgreso[]>([]);
  readonly condicionesAlta = signal<CondicionAlta[]>([]);
  readonly especialidadesConsultaExterna = signal<SelectOption[]>([]);
  readonly fechaProximaCita = signal<string | null>(null);
  especialidadConsultaExternaId: SelectValue = null;
  motivo_declarado = '';
  readonly exoneracionModal = viewChild.required<ModalComponent>('modalExoneracion');
  readonly tipos_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly clasificaciones_diagnostico = input<readonly TipoDiagnostico[]>([]);
  readonly tiposAltaOptions = computed<SelectOption[]>(() =>
    this.tiposAlta()
      .filter((tipo) => tipo.cod_tip_alta !== 'TALT_03')
      .map((tipo) => ({
        value: tipo.id_tipo_alta,
        label: tipo.nomb_tip_alta,
      })),
  );
  readonly destinosEgresoOptions = computed<SelectOption[]>(() =>
    this.destinosEgreso()
      .filter((destino) => destino.cod_egreso === 'DOM' || destino.cod_egreso === 'MOR' || this.es_destino_no_conocido(destino.nomb_egreso))
      .map((destino) => ({
        value: destino.id_egreso,
        label: destino.nomb_egreso,
      })),
  );
  readonly condicionesAltaOptions = computed(() => this.condicionesAlta().map((item) => ({ value: item.id_condi_alta, label: item.nomb_condi_alta })));
  readonly tiposDiagnosticoFallecimientoOptions = computed<SelectOption[]>(() =>
    this.tipos_diagnostico().map((tipo) => ({ value: tipo.tipo_id, label: tipo.nombre })),
  );
  readonly clasificacionesDiagnosticoFallecimientoOptions = computed<SelectOption[]>(() =>
    this.clasificaciones_diagnostico().map((clasificacion) => ({ value: clasificacion.tipo_id, label: clasificacion.nombre })),
  );
  tipoAltaId: SelectValue = null;
  egresoId: SelectValue = null;
  condiAltaId: SelectValue = null;

  private readonly diagnosticoService = inject(DiagnosticoService);

  readonly buscar_diagnostico_fallecimiento = (termino: string): Observable<readonly DiagnosticoCatalogo[]> =>
    this.diagnosticoService.buscar_diagnosticos(termino).pipe(map((res) => res.data ?? []));

  mostrar_diagnostico_fallecimiento = (diagnostico: DiagnosticoCatalogo): string =>
    `${diagnostico.codigo} - ${diagnostico.descripcion}`;

  readonly esPersonalMilitarActividad = computed<boolean>(() => {
    const pac = this.detalle().paciente;
    if (!pac) return false;
    const paren = (pac.codigo_parentesco || pac.parentesco || '').trim().toUpperCase();
    const esTitular = !paren || paren === 'A' || paren === 'TITULAR' || paren === 'T';
    const situ = (pac.situacion || '').trim().toUpperCase();
    const esActividad = situ === 'ACTIVIDAD';
    const esFap = pac.es_fap === true || pac.tipo_persona_fap === 1;
    return esTitular && esActividad && esFap;
  });

  readonly esMayorDeEdad = computed<boolean>(() => {
    const edad = this.detalle().paciente?.edad;
    return edad !== null && edad !== undefined && edad >= 18;
  });

  readonly fechaIngresoAtencion = computed(() => {
    const fechaHora = this.detalle().fecha_hora_ingreso;
    if (!fechaHora) return '';
    return fechaHora.split(' ')[0] ?? '';
  });

  readonly tiposDescansoOptions = computed<SelectOption[]>(() =>
    this.tiposDescanso().map((tipo) => ({
      value: tipo.tipo_id,
      label: tipo.nombre,
    })),
  );

  readonly totalDiasDescanso = computed<number>(() => {
    const inicio = this.fechaInicioDescanso();
    const fin = this.fechaFinDescanso();
    if (!inicio || !fin) return 0;

    const dtInicio = this.dateService.parse(inicio);
    const dtFin = this.dateService.parse(fin);
    if (!dtInicio || !dtFin) return 0;

    const diff = dtFin.diff(dtInicio, 'days').days;
    return diff >= 0 ? Math.floor(diff) + 1 : 0;
  });

  readonly duracionDescansoTexto = computed<string>(() => {
    const dias = this.totalDiasDescanso();
    return dias > 0 ? `${dias} ${dias === 1 ? 'día' : 'días'}` : '0 días';
  });

  readonly pacienteNombreFormateado = computed<string>(() => {
    const pac = this.detalle().paciente;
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

  readonly pacienteDatosResumen = computed<string>(() => {
    const pac = this.detalle().paciente;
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

  readonly medicoTratanteNombre = computed<string>(() => {
    const med = this.detalle().medico_tratante;
    if (med?.nombre_completo) {
      return formatear_nombre_medico(med.nombre_completo);
    }
    return 'Médico tratante de Emergencia';
  });

  readonly tipoSeleccionadoRequiereDx = computed<boolean>(() => {
    const tipoId = Number(this.tipoDescansoId);
    if (!tipoId) return false;
    const tipo = this.tiposDescanso().find((t) => t.tipo_id === tipoId);
    return tipo ? tipo.requiere_diagnostico === 1 : false;
  });

  readonly diagnostico_inicial = computed(() =>
    this.formatear_diagnosticos(
      this.diagnosticos().filter((diagnostico) => diagnostico.tipo_codigo !== 'DEF'),
    ),
  );

  readonly diagnostico_final = computed(() =>
    this.formatear_diagnosticos(
      this.diagnosticos().filter((diagnostico) => diagnostico.tipo_codigo === 'DEF'),
    ),
  );

  ngOnInit(): void {
    this.cargar_catalogos_alta();
  }

  cargar_catalogos_alta(): void {
    this.altaPacienteService.catalogos(this.detalle().atencion_id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        this.tiposAlta.set(data.tipos_alta ?? []);
        this.destinosEgreso.set(data.destinos ?? []);
        this.condicionesAlta.set(data.condiciones ?? []);
        this.especialidadesConsultaExterna.set(
          (data.especialidades_consulta_externa ?? []).map((especialidad) => ({
            value: especialidad.id_especialidad,
            label: especialidad.nombre,
          })),
        );

        if (!this.tipoAltaId && data.tipos_alta?.length) {
          this.tipoAltaId = data.tipos_alta.find((t) => t.cod_tip_alta === 'TALT_01')?.id_tipo_alta ?? null;
        }

        if (!this.egresoId && data.destinos?.length) {
          this.actualizar_destino_por_tipo();
        }

        if (!this.condiAltaId && data.condiciones?.length) {
          const defaultCondicion = data.condiciones.find((c) => c.cod_condi_alta === 'MEJ') ?? data.condiciones[0];
          this.condiAltaId = defaultCondicion.id_condi_alta;
        }

        if (!this.resumen_egreso.trim()) {
          this.resumen_egreso = this.formulario().plan_tratamiento?.trim() || '';
        }
      },
    });
  }

  cargar_datos_descanso_medico(): void {
    const atencionId = this.detalle().atencion_id;
    if (!atencionId) return;

    this.cargandoDescanso.set(true);
    this.descansoMedicoService.obtener_descansos(atencionId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => {
        this.tiposDescanso.set(data?.tipos ?? []);
        this.excepcionesDisponibles.set(data?.excepciones ?? []);

        const descansos = data?.descansos ?? [];
        if (descansos.length > 0) {
          this.descansoExistente.set(descansos[0]);
          this.requiereDescansoMedico.set(true);
        } else {

          if (data?.tipos && data.tipos.length > 0) {
            this.tipoDescansoId = data.tipos[0].tipo_id;
          }
        }
        this.catalogoDescansoCargado.set(true);
        this.cargandoDescanso.set(false);
      },
      error: (error: unknown) => {
        this.cargandoDescanso.set(false);
        this.utilService.mostrar_error(
          error instanceof Error ? error.message : 'No se pudieron cargar los tipos de descanso médico.',
        );
      },
    });
  }

  seleccionar_actividad_fisica(valor: 'SI' | 'NO'): void {
    this.actividad_fisica = valor;
  }

  toggle_requiere_descanso(activo: boolean): void {
    if (this.es_alta_voluntaria()) {
      this.requiereDescansoMedico.set(false);
      return;
    }

    if (activo && !this.esMayorDeEdad()) {
      this.requiereDescansoMedico.set(false);
      this.utilService.mostrar_alerta(
        'No se puede emitir Descanso Médico para pacientes menores de edad.',
        'warning',
      );
      return;
    }

    this.requiereDescansoMedico.set(activo);

    if (activo && !this.catalogoDescansoCargado() && !this.cargandoDescanso()) {
      this.cargar_datos_descanso_medico();
    }
  }

  actualizar_fecha_inicio_descanso(valor: string | Date | number | null | undefined): void {
    this.fechaInicioDescanso.set(valor == null ? null : String(valor));
  }

  actualizar_fecha_fin_descanso(valor: string | Date | number | null | undefined): void {
    this.fechaFinDescanso.set(valor == null ? null : String(valor));
  }

  actualizar_fecha_proxima_cita(valor: string | Date | number | null | undefined): void {
    this.fechaProximaCita.set(valor == null ? null : String(valor));
  }

  actualizar_fecha_hora_alta(valor: string | Date | number | null | undefined): void {
    this.fechaHoraAlta.set(valor == null ? '' : String(valor));
  }

  seleccionar_indicador(indicador: 1 | 2): void {
    if (indicador === 2 && !this.esPersonalMilitarActividad()) {
      this.utilService.mostrar_alerta(
        'La modalidad de Excepciones de servicio (Marchas, Formaciones, Servicios y Esfuerzo Físico) aplica exclusivamente al Personal Militar en Actividad.',
        'warning',
      );
      return;
    }
    this.indicadorDescanso.set(indicador);
  }

  excepcion_marcada(id: number): boolean {
    return this.excepcionesSeleccionadas().has(id);
  }

  toggle_excepcion(id: number): void {
    if (!this.esPersonalMilitarActividad()) {
      this.utilService.mostrar_alerta(
        'Las excepciones de servicio aplican exclusivamente al Personal Militar en Actividad.',
        'warning',
      );
      return;
    }
    const actual = new Set(this.excepcionesSeleccionadas());
    if (actual.has(id)) {
      actual.delete(id);
    } else {
      actual.add(id);
    }
    this.excepcionesSeleccionadas.set(actual);
  }

  confirmar_guardar_alta(): void {
    if (this.guardando()) return;

    let descansoRequest: RegistrarDescansoMedicoRequest | null = null;

    if (this.es_alta_ambulatoria() && this.requiereDescansoMedico() && !this.descansoExistente()) {
      if (this.indicadorDescanso() === 2 && !this.esPersonalMilitarActividad()) {
        this.utilService.mostrar_alerta(
          'Las excepciones de servicio solo aplican para personal militar en actividad.',
          'warning',
        );
        return;
      }

      if (this.indicadorDescanso() === 2 && this.excepcionesSeleccionadas().size === 0) {
        this.utilService.mostrar_alerta(
          'Debe seleccionar al menos una excepción de actividades para el personal militar.',
          'warning',
        );
        return;
      }

      if (!this.tipoDescansoId) {
        this.utilService.mostrar_alerta('Debe seleccionar el Tipo de Descanso Médico.', 'warning');
        return;
      }

      if (!this.fechaInicioDescanso || !this.fechaFinDescanso) {
        this.utilService.mostrar_alerta(
          'Debe ingresar las fechas de inicio y fin del descanso médico.',
          'warning',
        );
        return;
      }

      if (this.totalDiasDescanso() <= 0) {
        this.utilService.mostrar_alerta(
          'La fecha de fin debe ser igual o posterior a la fecha de inicio.',
          'warning',
        );
        return;
      }

      if (this.tipoSeleccionadoRequiereDx() && this.diagnosticos().length === 0) {
        this.utilService.mostrar_alerta(
          'El tipo de descanso seleccionado requiere al menos un diagnóstico registrado en la atención.',
          'warning',
        );
        return;
      }

      descansoRequest = {
        indicador: this.indicadorDescanso(),
        tipo_id: Number(this.tipoDescansoId),
        fecha_inicio: this.fechaInicioDescanso() as string,
        fecha_fin: this.fechaFinDescanso() as string,
        descripcion_clinica: this.descripcionClinicaDescanso.trim() || null,
        excepciones: Array.from(this.excepcionesSeleccionadas()),
      };
    }

    if (!this.tipoAltaId || !this.egresoId || !this.condiAltaId) {
      this.utilService.mostrar_alerta('Debe seleccionar tipo de alta, destino y condición al alta.', 'warning');
      return;
    }

    if (!this.es_alta_voluntaria() && !this.resumen_egreso.trim()) {
      this.utilService.mostrar_alerta(
        'Debe registrar el resumen y los criterios clínicos del egreso.',
        'warning',
      );
      return;
    }

    if (this.es_alta_fallecimiento()) {
      if (!this.fechaHoraAlta()) {
        this.utilService.mostrar_alerta('Debe registrar la fecha y hora del fallecimiento.', 'warning');
        return;
      }

      if (!this.diagnosticoFallecimiento()) {
        this.utilService.mostrar_alerta('Debe seleccionar el diagnóstico CIE-10 del fallecimiento.', 'warning');
        return;
      }

      if (!this.datosFamiliarRecibeCuerpo.trim()) {
        this.utilService.mostrar_alerta('Debe registrar el familiar que recibe el cuerpo.', 'warning');
        return;
      }
    }

    this.guardar_alta.emit({
      tipo_alta_id: Number(this.tipoAltaId),
      egreso_id: Number(this.egresoId),
      condi_alta_id: Number(this.condiAltaId),
      descanso_medico: descansoRequest,
      resumen_egreso: this.es_alta_voluntaria() ? '' : this.resumen_egreso.trim(),
      observaciones: this.es_alta_voluntaria() ? '' : this.observaciones.trim(),
      motivo_ret_voluntario: this.es_alta_voluntaria() ? this.motivo_declarado.trim() : '',
      actividad_fisica: this.actividad_fisica,
      fecha_proxima_cita: this.mostrar_proxima_cita() ? this.fechaProximaCita() : null,
      especialidad_consulta_externa_id: !this.mostrar_proxima_cita() || this.especialidadConsultaExternaId === null
        ? null
        : Number(this.especialidadConsultaExternaId),
      diagnostico_fallecimiento: this.es_alta_fallecimiento() ? this.diagnosticoFallecimiento() : null,
      tipo_diagnostico_fallecimiento_id: this.es_alta_fallecimiento() ? this.tipoDiagnosticoFallecimientoId() : null,
      clasificacion_diagnostico_fallecimiento_id: this.es_alta_fallecimiento() ? this.clasificacionDiagnosticoFallecimientoId() : null,
      indicador_necropsia: this.es_alta_fallecimiento() && this.indicadorNecropsia(),
      datos_familiar_recibe_cuerpo: this.es_alta_fallecimiento() ? this.datosFamiliarRecibeCuerpo.trim() : '',
      fech_hora_fallecimiento: this.es_alta_fallecimiento() ? this.fechaHoraAlta() : null,
      id_cie10_fallecimiento: this.es_alta_fallecimiento() ? this.diagnosticoFallecimiento()?.cie10_id ?? null : null,
      ind_necropsia: this.es_alta_fallecimiento() ? this.indicadorNecropsia() : null,
      ape_nom_recibe_cuerpo: this.es_alta_fallecimiento() ? this.datosFamiliarRecibeCuerpo.trim() : null,
    });
  }

  agregar_ultima_nota(): void {
    const nota = this.ultimaReevaluacion()?.conclusiones_medicas?.trim() ?? '';
    if (!nota || this.resumen_egreso.includes(nota)) return;

    const nota_medica = `Nota Medica: ${nota}`;

    this.resumen_egreso = this.resumen_egreso.trim()
      ? `${this.resumen_egreso.trim()}\n\n${nota_medica}`
      : nota_medica;
  }

  abrir_exoneracion_responsabilidades(): void {
    this.exoneracionModal().open();
  }

  cerrar_exoneracion_responsabilidades(): void {
    this.exoneracionModal().close();
  }

  seleccionar_condicion_alta(valor: SelectValue): void {
    this.condiAltaId = valor;
  }

  seleccionar_tipo_alta(valor: SelectValue): void {
    this.tipoAltaId = valor;
    this.actualizar_destino_por_tipo();

    if (!this.mostrar_proxima_cita()) {
      this.fechaProximaCita.set(null);
      this.especialidadConsultaExternaId = null;
    }

    if (!this.es_alta_ambulatoria()) {
      this.requiereDescansoMedico.set(false);
    }

    if (!this.es_alta_fallecimiento()) {
      this.diagnosticoFallecimiento.set(null);
      this.tipoDiagnosticoFallecimientoId.set(null);
      this.clasificacionDiagnosticoFallecimientoId.set(null);
      this.indicadorNecropsia.set(false);
      this.datosFamiliarRecibeCuerpo = '';
    }

    if (!this.es_alta_voluntaria()) {
      this.motivo_declarado = '';
    }
  }

  es_alta_voluntaria(): boolean {
    return this.tiposAlta().find((tipo) => String(tipo.id_tipo_alta) === String(this.tipoAltaId))?.cod_tip_alta === 'TALT_02';
  }

  es_alta_ambulatoria(): boolean {
    return this.tiposAlta().find((tipo) => String(tipo.id_tipo_alta) === String(this.tipoAltaId))?.cod_tip_alta === 'TALT_01';
  }

  es_alta_fallecimiento(): boolean {
    return this.tiposAlta().find((tipo) => String(tipo.id_tipo_alta) === String(this.tipoAltaId))?.cod_tip_alta === 'TALT_05';
  }

  seleccionar_diagnostico_fallecimiento(diagnostico: DiagnosticoCatalogo): void {
    this.diagnosticoFallecimiento.set(diagnostico);
  }

  actualizar_tipo_diagnostico_fallecimiento(valor: SelectValue): void {
    this.tipoDiagnosticoFallecimientoId.set(valor === null ? null : Number(valor));
  }

  actualizar_clasificacion_diagnostico_fallecimiento(valor: SelectValue): void {
    this.clasificacionDiagnosticoFallecimientoId.set(valor === null ? null : Number(valor));
  }

  actualizar_datos_familiar_recibe_cuerpo(valor: string | number | null | undefined): void {
    this.datosFamiliarRecibeCuerpo = valor === null || valor === undefined ? '' : String(valor);
  }

  private inicializar_diagnostico_fallecimiento(): void {
    const diagnostico = this.diagnosticos().find((item) =>
      (item.tipo_codigo?.toUpperCase() === 'DEF' || item.tipo_nombre?.trim().toUpperCase() === 'DEFINITIVO') &&
      (item.clasificacion_codigo?.toUpperCase() === 'PRI' || item.clasificacion_nombre?.trim().toUpperCase() === 'PRINCIPAL'),
    );

    if (diagnostico) {
      this.diagnosticoFallecimiento.set({
        cie10_id: diagnostico.cie10_id,
        codigo: diagnostico.codigo,
        descripcion: diagnostico.descripcion,
      });
      this.tipoDiagnosticoFallecimientoId.set(diagnostico.tipo_id);
      this.clasificacionDiagnosticoFallecimientoId.set(diagnostico.clasificacion_id);
      return;
    }

    this.tipoDiagnosticoFallecimientoId.set(this.obtener_tipo_diagnostico_definitivo());
    this.clasificacionDiagnosticoFallecimientoId.set(this.obtener_clasificacion_principal());
  }

  private obtener_tipo_diagnostico_definitivo(): number | null {
    const tipo = this.tipos_diagnostico().find((item) =>
      item.codigo?.toUpperCase() === 'DEF' || item.nombre.trim().toUpperCase() === 'DEFINITIVO',
    );
    return tipo?.tipo_id ?? null;
  }

  private obtener_clasificacion_principal(): number | null {
    const clasificacion = this.clasificaciones_diagnostico().find((item) =>
      item.codigo?.toUpperCase() === 'PRI' || item.nombre.trim().toUpperCase() === 'PRINCIPAL',
    );
    return clasificacion?.tipo_id ?? null;
  }

  mostrar_proxima_cita(): boolean {
    const codigo = this.tiposAlta().find((tipo) => String(tipo.id_tipo_alta) === String(this.tipoAltaId))?.cod_tip_alta;
    return codigo !== 'TALT_02' && codigo !== 'TALT_04' && codigo !== 'TALT_05';
  }

  private actualizar_destino_por_tipo(): void {
    const tipo = this.tiposAlta().find((item) => String(item.id_tipo_alta) === String(this.tipoAltaId));
    const destino = tipo?.cod_tip_alta === 'TALT_05'
      ? this.destinosEgreso().find((item) => item.cod_egreso === 'MOR')
      : tipo?.cod_tip_alta === 'TALT_04'
        ? this.destinosEgreso().find((item) => this.es_destino_no_conocido(item.nomb_egreso))
        : this.destinosEgreso().find((item) => item.cod_egreso === 'DOM');

    if (destino) {
      this.egresoId = destino.id_egreso;
    }
  }

  private es_destino_no_conocido(nombre: string): boolean {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .includes('NO CONOCIDO');
  }

  condicion_alta_seleccionada(valor: SelectValue): boolean {
    return this.condiAltaId !== null && Number(this.condiAltaId) === Number(valor);
  }

  private formatear_diagnosticos(diagnosticos: readonly Diagnostico[]): string {
    if (!diagnosticos || diagnosticos.length === 0) {
      return '';
    }
    return diagnosticos
      .map((diagnostico) => `${diagnostico.codigo} - ${diagnostico.descripcion}`)
      .join('; ');
  }
}
