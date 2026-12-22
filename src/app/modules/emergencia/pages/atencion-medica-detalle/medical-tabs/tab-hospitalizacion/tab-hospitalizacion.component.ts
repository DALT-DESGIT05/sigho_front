import { CommonModule } from '@angular/common';
import { BadgeComponent } from '../../../../../../components/badge/badge.component';
import { CardGeneralComponent } from '../../../../../../components/card-general/card-general.component';
import { PaletteColor } from '../../../../../../interfaces/util.interface';
import { EmergencyPatientCardComponent } from '../../emergency-patient-card/emergency-patient-card.component';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
import { Observable, of } from 'rxjs';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';
import { AutoCompleteComponent, AutoCompleteDataSource, AutoCompleteLookup } from '../../../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { DocumentoVisorService } from '../../../../../../services/documento-visor.service';
import { DiagnosticoSelectorComponent } from '../../components/diagnostico-selector/diagnostico-selector.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../../components/select/select.component';
import {
  DetalleAtencionResponse,
  Diagnostico,
} from '../../../../../../interfaces/emergencia/triaje.interface';
import { PrioridadOrdenMedica } from '../../../../../../interfaces/emergencia/interconsulta.interface';
import {
  colorEstadoHospitalizacion,
  MotivoHospitalizacion,
  OrdenHospitalizacion,
  ServicioDestinoHospitalizacion,
  TipoDietaHospitalizacion,
  TipoEstanciaHospitalizacion,
} from '../../../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { HospitalizacionService } from '../../../../../../services/hospitalizacion/hospitalizacion.service';
import { UtilService } from '../../../../../../services/util.service';
import { formatear_nombre_paciente } from '../../../../utils/nombre-paciente.util';

export interface GuardarHospitalizacionPayload {
  prioridad_id: number;
  diagnostico_ids: number[];
  motivo_id: number;
  tipo_hosp?: string | null;
  tipo_estancia_id: number | null;
  servicio_destino_id: number | null;
  estado_clinico: string | null;
  tipo_dieta_id: number | null;
  tipo_reposo: string | null;
  ind_aislamiento: number | null;
  dias_aprox_hos?: number | null;
  descripcion_motivo?: string | null;
  observacion: string;
  emitir_despues_de_guardar?: boolean;
}

function normalizar_texto(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}

@Component({
  selector: 'app-tab-hospitalizacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AlertDialogComponent,
    AutoCompleteComponent,
    ButtonComponent,
    DiagnosticoSelectorComponent,
    BadgeComponent,
    CardGeneralComponent,
    EmergencyPatientCardComponent,
    SelectComponent,
    InputTextComponent,
    ModalComponent,
  ],
  templateUrl: './tab-hospitalizacion.component.html',
  styleUrls: ['../medical-tabs.component.scss', './tab-hospitalizacion.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabHospitalizacionComponent {
  private readonly hospitalizacionService = inject(HospitalizacionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly utilService = inject(UtilService);
  private readonly documentoVisor = inject(DocumentoVisorService);
  private readonly orden_impresion_hospitalizacion = viewChild<ElementRef<HTMLElement>>(
    'orden_impresion_hospitalizacion',
  );
  private readonly modal_confirmacion_emision = viewChild<ModalComponent>(
    'modal_confirmacion_emision',
  );
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly ordenes_hospitalizacion = input<readonly OrdenHospitalizacion[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  readonly motivos_hospitalizacion = input<readonly MotivoHospitalizacion[]>([]);
  readonly tipos_estancia = input<readonly TipoEstanciaHospitalizacion[]>([]);
  readonly servicios_destino = input<readonly ServicioDestinoHospitalizacion[]>([]);
  readonly tipos_dieta = input<readonly TipoDietaHospitalizacion[]>([]);
  readonly tipo_estancia_codigo_preseleccionado = input<string | null>(null);
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly cargando_hospitalizacion = input(false);
  readonly guardando_hospitalizacion = input(false);
  readonly mostrar_acciones = input(true);
  readonly solo_lectura = input(false);
  readonly bloquear_diagnosticos = input(false);

  readonly guardarHospitalizacion = output<GuardarHospitalizacionPayload>();
  readonly emitirHospitalizacion = output<void>();
  readonly eliminarHospitalizacion = output<number>();
  readonly abrirModalDiagnostico = output<void>();

  readonly orden_hospitalizacion_actual = computed<OrdenHospitalizacion | null>(
    () => this.ordenes_hospitalizacion()[0] ?? null,
  );

  readonly orden_emitida = computed<boolean>(
    () => ['REG', 'FIR'].includes(this.orden_hospitalizacion_actual()?.orden_estado_codigo ?? ''),
  );

  readonly accion_en_curso = signal<'guardar' | 'emitir' | 'anular' | null>(null);

  readonly formulario_bloqueado = computed<boolean>(
    () => this.solo_lectura() || !this.detalle().fecha_hora_llamada_med || !!this.orden_hospitalizacion_actual(),
  );

  readonly color_estado_actual = computed<PaletteColor>(() =>
    colorEstadoHospitalizacion(this.orden_hospitalizacion_actual()?.orden_estado_codigo),
  );

  readonly tiene_cambios_sin_guardar = computed<boolean>(() => {
    const orden = this.orden_hospitalizacion_actual();
    if (!orden) return false;

    const dxActuales = [...this.diagnosticos_hospitalizacion_ids()].sort((a, b) => a - b);
    const dxGuardados = Array.from(
      new Set(this.ordenes_hospitalizacion().map((item) => item.diagnostico_id)),
    ).sort((a, b) => a - b);

    return (
      (this.prioridad_id() ?? null) !== (orden.prioridad_id ?? null) ||
      (this.tipo_hosp() ?? null) !== ((orden as { tipo_hosp?: string | null }).tipo_hosp ?? null) ||
      (this.servicio_destino_id() ?? null) !== (orden.servicio_destino_id ?? null) ||
      (this.motivo_hospitalizacion_id() ?? null) !== orden.motivo_id ||
      (this.estado_clinico_hospitalizacion() ?? null) !== (orden.estado_clinico ?? null) ||
      (this.dieta_hospitalizacion() ?? null) !== (orden.tipo_dieta_id ?? null) ||
      (this.reposo_hospitalizacion() ?? null) !== (orden.tipo_reposo ?? null) ||
      (this.aislamiento_hospitalizacion() ?? null) !== (orden.ind_aislamiento ?? null) ||
      this.observacion_hospitalizacion().trim() !== (orden.observacion ?? '').trim() ||
      dxActuales.length !== dxGuardados.length ||
      dxActuales.some((id, idx) => id !== dxGuardados[idx])
    );
  });

  readonly nombre_paciente_modal = computed<string>(() =>
    formatear_nombre_paciente(this.detalle().paciente),
  );

  readonly nombre_tipo_estancia_actual = computed<string>(
    () => this.tipo_hosp() ?? '-',
  );

  readonly nombre_prioridad_actual = computed<string>(
    () => this.prioridades_orden().find((p) => p.prioridad_id === this.prioridad_id())?.nombre ?? '-',
  );

  readonly nombre_servicio_destino_actual = computed<string>(
    () =>
      this.servicios_destino().find((s) => s.servicio_id === this.servicio_destino_id())?.nombre ??
      '-',
  );

  readonly nombre_motivo_actual = computed<string>(
    () =>
      this.motivos_hospitalizacion().find((m) => m.motivo_id === this.motivo_hospitalizacion_id())
        ?.nombre ?? '-',
  );

  readonly nombre_dieta_actual = computed<string>(
    () =>
      this.tipos_dieta().find((d) => d.tipo_dieta_id === this.dieta_hospitalizacion())?.nombre ??
      '-',
  );

  readonly nombre_aislamiento_actual = computed<string>(() => {
    const val = this.aislamiento_hospitalizacion();
    if (val === 1) return 'Sí';
    if (val === 0) return 'No';
    return '-';
  });

  readonly tipos_hosp_opciones = [
    { valor: 'Sala Observación', nombre: 'Sala Observación' },
    { valor: 'Hospitalización Piso', nombre: 'Hospitalización Piso' },
  ] as const;

  readonly tipos_estancia_opciones = computed<readonly TipoEstanciaHospitalizacion[]>(() =>
    this.tipos_estancia(),
  );

  readonly estados_clinicos_hospitalizacion: SelectOption[] = [
    { value: 'Estable', label: 'Estable' },
    { value: 'Regular', label: 'Regular' },
    { value: 'Grave', label: 'Grave' },
    { value: 'Crítico', label: 'Crítico' },
  ];

  readonly dietas_hospitalizacion = computed<SelectOption[]>(() =>
    this.tipos_dieta().map((d) => ({
      value: d.tipo_dieta_id,
      label: d.nombre,
    })),
  );

  readonly prioridades_hospitalizacion = computed<SelectOption[]>(() =>
    this.prioridades_orden().map((prioridad) => ({
      value: prioridad.prioridad_id,
      label: prioridad.nombre,
    })),
  );

  readonly reposos_hospitalizacion: SelectOption[] = [
    { value: 'Relativo', label: 'Relativo' },
    { value: 'Absoluto', label: 'Absoluto' },
    { value: 'Deambulación asistida', label: 'Deambulación asistida' },
  ];

  readonly aislamientos_hospitalizacion: SelectOption[] = [
    { value: 1, label: 'Sí' },
    { value: 0, label: 'No' },
  ];

  readonly tipo_hosp = signal<string | null>(null);
  readonly tipo_estancia_id = signal<number | null>(null);
  readonly prioridad_id = signal<number | null>(null);
  readonly servicio_destino_id = signal<number | null>(null);
  readonly estado_clinico_hospitalizacion = signal<string | null>(null);
  readonly dieta_hospitalizacion = signal<number | null>(null);
  readonly reposo_hospitalizacion = signal<string | null>(null);
  readonly aislamiento_hospitalizacion = signal<number | null>(null);
  readonly dias_aprox_hos = signal<string>('');
  readonly diagnosticos_hospitalizacion_ids = signal<number[]>([]);
  readonly diagnostico_selector_id = signal<number | null>(null);
  readonly motivo_hospitalizacion_id = signal<number | null>(null);
  readonly observacion_hospitalizacion = signal('');
  readonly descripcion_motivo = signal('');

  seleccionar_tipo_hosp(valor: string): void {
    if (this.formulario_bloqueado()) {
      return;
    }
    this.tipo_hosp.set(valor);
    const actual = this.servicio_destino_id();
    if (actual !== null) {
      const sigueValido = this.serviciosDestinoOptions().some((o) => o.value === actual);
      if (!sigueValido) {
        this.servicio_destino_id.set(null);
      }
    }
  }

  seleccionar_tipo_estancia(id: number): void {
    this.tipo_estancia_id.set(id);
    const actual = this.servicio_destino_id();
    if (actual !== null) {
      const sigueValido = this.servicios_destino().some(
        (s) => s.servicio_id === actual && (s.tipo_estancia_id == null || s.tipo_estancia_id === id),
      );
      if (!sigueValido) {
        this.servicio_destino_id.set(null);
      }
    }
  }

  actualizar_servicio_destino(value: SelectValue): void {
    this.servicio_destino_id.set(this.parsear_numero(value));
  }

  actualizar_prioridad(value: SelectValue): void {
    this.prioridad_id.set(this.parsear_numero(value));
  }

  actualizar_estado_clinico(value: SelectValue): void {
    this.estado_clinico_hospitalizacion.set(value ? String(value) : null);
  }

  actualizar_dieta(value: SelectValue): void {
    this.dieta_hospitalizacion.set(this.parsear_numero(value));
  }

  actualizar_reposo(value: SelectValue): void {
    this.reposo_hospitalizacion.set(value ? String(value) : null);
  }

  private parsear_numero(value: SelectValue): number | null {
    return value !== null && value !== undefined && value !== '' ? Number(value) : null;
  }

  private prioridad_predeterminada_id(): number | null {
    return (
      this.prioridades_orden().find((prioridad) => prioridad.codigo === 'URG')?.prioridad_id ??
      this.prioridades_orden()[0]?.prioridad_id ??
      null
    );
  }

  private normalizar_texto(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  private filtrar_opciones(
    lista: readonly SelectOption[],
    termino: string,
  ): Observable<readonly SelectOption[]> {
    const query = this.normalizar_texto(termino);
    if (!query) {
      return of(lista);
    }
    return of(lista.filter((item) => this.normalizar_texto(item.label).includes(query)));
  }

  private obtener_opcion_por_valor(
    lista: readonly SelectOption[],
    valor: unknown,
  ): Observable<SelectOption | null> {
    if (valor === null || valor === undefined || valor === '') {
      return of(null);
    }
    return of(lista.find((item) => String(item.value) === String(valor)) ?? null);
  }

  readonly buscar_estados_datasource: AutoCompleteDataSource<SelectOption> = (termino) =>
    this.filtrar_opciones(this.estados_clinicos_hospitalizacion, termino);

  readonly obtener_estado: AutoCompleteLookup<SelectOption> = (valor) =>
    this.obtener_opcion_por_valor(this.estados_clinicos_hospitalizacion, valor);

  readonly buscar_dietas_datasource: AutoCompleteDataSource<SelectOption> = (termino) =>
    this.filtrar_opciones(this.dietas_hospitalizacion(), termino);

  readonly obtener_dieta: AutoCompleteLookup<SelectOption> = (valor) =>
    this.obtener_opcion_por_valor(this.dietas_hospitalizacion(), valor);

  readonly buscar_reposos_datasource: AutoCompleteDataSource<SelectOption> = (termino) =>
    this.filtrar_opciones(this.reposos_hospitalizacion, termino);

  readonly obtener_reposo: AutoCompleteLookup<SelectOption> = (valor) =>
    this.obtener_opcion_por_valor(this.reposos_hospitalizacion, valor);

  seleccionar_aislamiento(value: SelectValue): void {
    const numero = this.parsear_numero(value);
    this.aislamiento_hospitalizacion.update((actual) => (actual === numero ? null : numero));
  }

  readonly diagnostico_principal = computed<Diagnostico | null>(() => {
    const list = this.diagnosticos();
    if (list.length === 0) return null;
    return list.find((d) => this.es_diagnostico_principal(d)) ?? list[0] ?? null;
  });

  readonly serviciosDestinoOptions = computed<SelectOption[]>(() => {
    const tipoId = this.tipo_estancia_id();
    const tipoHosp = this.tipo_hosp();
    return this.servicios_destino()
      .filter((s) => {
        const coincideEstancia = tipoId === null || s.tipo_estancia_id == null || s.tipo_estancia_id === tipoId;
        if (!coincideEstancia) {
          return false;
        }
        const sTyped = s as { tipo_hosp?: string | null };
        if (tipoHosp && sTyped.tipo_hosp) {
          return sTyped.tipo_hosp === tipoHosp;
        }
        return true;
      })
      .map((s) => ({
        value: s.servicio_id,
        label: s.nombre,
      }));
  });

  es_diagnostico_principal(diagnostico: Diagnostico): boolean {
    return (
      diagnostico.clasificacion_codigo?.toUpperCase() === 'PRI' ||
      diagnostico.clasificacion_nombre?.trim().toUpperCase() === 'PRINCIPAL'
    );
  }

  readonly diagnosticosSeleccionados = computed<Diagnostico[]>(() => {
    const ids = this.diagnosticos_hospitalizacion_ids();
    const map = new Map(this.diagnosticos().map((d) => [d.diagnostico_id, d]));
    return ids
      .map((id) => map.get(id))
      .filter((d): d is Diagnostico => d !== undefined)
      .sort((a, b) => Number(this.es_diagnostico_principal(b)) - Number(this.es_diagnostico_principal(a)));
  });

  readonly diagnosticosOptions = computed<SelectOption[]>(() => {
    const seleccionados = new Set(this.diagnosticos_hospitalizacion_ids());
    const list = this.diagnosticos()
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

  constructor() {
    effect(() => {
      const ordenes = this.ordenes_hospitalizacion();
      const orden = ordenes[0] ?? null;
      const tipo_estancia_codigo_solicitado = this.tipo_estancia_codigo_preseleccionado();
      const codigo_solicitado = tipo_estancia_codigo_solicitado
        ? normalizar_texto(tipo_estancia_codigo_solicitado)
        : null;
      const tipo_estancia_solicitado = tipo_estancia_codigo_solicitado
        ? this.tipos_estancia_opciones().find((tipo) => {
            const codigo = normalizar_texto(tipo.codigo);
            const nombre = normalizar_texto(tipo.nombre);

            return (
              codigo === codigo_solicitado ||
              (codigo_solicitado === 'OBSERVACION' && nombre.includes('SALA DE OBSERVACION')) ||
              (codigo_solicitado === 'PISO' && nombre.includes('HOSPITALIZACION'))
            );
          })?.tipo_estancia_id ?? null
        : null;
      untracked(() => {
        if (orden) {
          this.tipo_hosp.set((orden.tipo_hosp as 'Sala Observación' | 'Hospitalización Piso' | null) ?? null);
          this.tipo_estancia_id.set(
            orden.tipo_estancia_id ??
              tipo_estancia_solicitado ??
              this.tipos_estancia_opciones()[0]?.tipo_estancia_id ??
              null,
          );
          this.servicio_destino_id.set(
            orden.servicio_destino_id ?? this.servicio_destino_id() ?? null,
          );
          const diagnosticos_guardados = Array.from(
            new Set(ordenes.map((item) => item.diagnostico_id).filter((id) => id > 0)),
          );
          this.diagnosticos_hospitalizacion_ids.set(
            diagnosticos_guardados.length > 0
              ? diagnosticos_guardados
              : this.diagnostico_principal()?.diagnostico_id !== undefined
                ? [this.diagnostico_principal()!.diagnostico_id]
                : [],
          );
          this.diagnostico_selector_id.set(null);
           this.motivo_hospitalizacion_id.set(orden.motivo_id);
           this.prioridad_id.set(orden.prioridad_id ?? null);
          this.estado_clinico_hospitalizacion.set(orden.estado_clinico ?? null);
          this.dieta_hospitalizacion.set(orden.tipo_dieta_id ?? null);
          this.reposo_hospitalizacion.set(orden.tipo_reposo ?? null);
          this.aislamiento_hospitalizacion.set(orden.ind_aislamiento ?? null);
          this.descripcion_motivo.set(orden.descripcion_motivo ?? '');
          this.dias_aprox_hos.set(
            orden.dias_aprox_hos !== null && orden.dias_aprox_hos !== undefined
              ? String(orden.dias_aprox_hos)
              : '',
          );
          this.observacion_hospitalizacion.set(orden.observacion ?? '');
        } else {
          this.tipo_estancia_id.set(
            tipo_estancia_solicitado ??
              this.tipos_estancia_opciones()[0]?.tipo_estancia_id ??
              null,
          );
          this.servicio_destino_id.set(null);
           this.motivo_hospitalizacion_id.set(null);
           this.prioridad_id.set(this.prioridad_predeterminada_id());
          this.estado_clinico_hospitalizacion.set(null);
          this.dieta_hospitalizacion.set(null);
          this.reposo_hospitalizacion.set(null);
          this.aislamiento_hospitalizacion.set(null);
          this.observacion_hospitalizacion.set('');
          const principalId = this.diagnostico_principal()?.diagnostico_id ?? null;
          this.diagnosticos_hospitalizacion_ids.set(principalId !== null ? [principalId] : []);
          this.diagnostico_selector_id.set(null);
        }
      });
    });

    effect(() => {
      if (!this.guardando_hospitalizacion()) {
        untracked(() => this.accion_en_curso.set(null));
      }
    });

    effect(() => {
      const principal = this.diagnostico_principal();
      untracked(() => {
        if (
          !this.orden_hospitalizacion_actual() &&
          this.diagnosticos_hospitalizacion_ids().length === 0 &&
          principal
        ) {
          this.diagnosticos_hospitalizacion_ids.set([principal.diagnostico_id]);
        }
      });
    });
  }

  actualizar_diagnostico(value: SelectValue): void {
    const id = value ? Number(value) : null;
    if (id === null) {
      this.diagnostico_selector_id.set(null);
      return;
    }

    this.diagnosticos_hospitalizacion_ids.update((actual) =>
      actual.includes(id) ? actual : [...actual, id],
    );
    this.diagnostico_selector_id.set(null);
  }

  quitar_diagnostico(diagnostico_id: number): void {
    this.diagnosticos_hospitalizacion_ids.update((actual) =>
      actual.filter((id) => id !== diagnostico_id),
    );
  }

  actualizar_observacion(value: string | number | null | undefined): void {
    this.observacion_hospitalizacion.set(
      value !== null && value !== undefined ? String(value) : '',
    );
  }

  seleccionar_motivo(motivo_id: number): void {
    this.motivo_hospitalizacion_id.update((prev) => (prev === motivo_id ? null : motivo_id));
  }

  guardar(emitir_despues_de_guardar = false): void {
    const diagnostico_ids = this.diagnosticos_hospitalizacion_ids();
    const prioridad_id = this.prioridad_id();
    const motivo_id = this.motivo_hospitalizacion_id();
    const tipo_estancia_id = this.tipo_estancia_id();
    const servicio_destino_id = this.servicio_destino_id();
    const estado_clinico = this.estado_clinico_hospitalizacion();
    const tipo_dieta_id = this.dieta_hospitalizacion();
    const ind_aislamiento = this.aislamiento_hospitalizacion();
    const observacion = this.observacion_hospitalizacion().trim();

    if (
      diagnostico_ids.length === 0 ||
      prioridad_id === null ||
      motivo_id === null ||
      this.tipo_hosp() === null ||
      servicio_destino_id === null ||
      estado_clinico === null ||
      ind_aislamiento === null ||
      !observacion
    ) {
      return;
    }

    this.accion_en_curso.set('guardar');
    this.guardarHospitalizacion.emit({
      prioridad_id,
      diagnostico_ids,
      motivo_id,
      tipo_hosp: this.tipo_hosp(),
      tipo_estancia_id,
      servicio_destino_id,
      estado_clinico,
      tipo_dieta_id,
      tipo_reposo: this.reposo_hospitalizacion(),
      ind_aislamiento,
      dias_aprox_hos: this.dias_aprox_hos().trim() ? Number(this.dias_aprox_hos()) : null,
      descripcion_motivo: this.descripcion_motivo().trim() || null,
      observacion,
      emitir_despues_de_guardar,
    });
  }

  abrir_modal_confirmacion_emision(): void {
    if (this.orden_emitida() || !this.formulario_valido()) {
      return;
    }
    this.modal_confirmacion_emision()?.open();
  }

  cerrar_modal_confirmacion_emision(): void {
    this.modal_confirmacion_emision()?.close();
  }

  confirmar_emision(): void {
    if (this.orden_emitida() || !this.formulario_valido()) {
      return;
    }

    if (!this.orden_hospitalizacion_actual() || this.tiene_cambios_sin_guardar()) {
      this.guardar(false);
      this.modal_confirmacion_emision()?.close();
      return;
    }

    this.modal_confirmacion_emision()?.close();
  }

  formulario_valido(): boolean {
    return this.diagnosticos_hospitalizacion_ids().length > 0
      && this.prioridad_id() !== null
      && this.motivo_hospitalizacion_id() !== null
      && this.tipo_hosp() !== null
      && this.servicio_destino_id() !== null
      && this.estado_clinico_hospitalizacion() !== null
      && this.aislamiento_hospitalizacion() !== null
      && !!this.observacion_hospitalizacion().trim();
  }

  anular(): void {
    const orden = this.orden_hospitalizacion_actual();
    if (!orden || this.guardando_hospitalizacion()) {
      return;
    }

    this.accion_en_curso.set('anular');
    this.servicio_destino_id.set(null);
    this.eliminarHospitalizacion.emit(orden.orden_hospitalizacion_id);
  }

  limpiar(): void {
    const principalId = this.diagnostico_principal()?.diagnostico_id ?? null;
    this.diagnosticos_hospitalizacion_ids.set(principalId !== null ? [principalId] : []);
    this.diagnostico_selector_id.set(null);
    this.motivo_hospitalizacion_id.set(null);
    this.prioridad_id.set(this.prioridad_predeterminada_id());
    this.dieta_hospitalizacion.set(null);
    this.aislamiento_hospitalizacion.set(null);
    this.observacion_hospitalizacion.set('');
  }

  imprimir_orden_hospitalizacion(): void {
    const atencionId = this.detalle()?.atencion_id;
    if (!atencionId) {
      this.utilService.mostrar_alerta(
        'No se identificó la atención médica para generar el PDF.',
        'warning',
      );
      return;
    }

    this.hospitalizacionService.descargar_reporte_pdf(atencionId, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (archivo: Blob) => {
        this.documentoVisor.abrir(archivo, `orden_hospitalizacion_${atencionId}.pdf`);
      },
      error: () => {
        this.utilService.mostrar_error('No se pudo generar la orden de hospitalización.');
      },
    });
  }

  private imprimir_elemento(elemento: HTMLElement, titulo: string): void {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    const estilos = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(
      `<!doctype html><html><head><base href="${document.baseURI}"><title>${titulo}</title>${estilos}<style>@page{size:A5 portrait;margin:10mm}body{margin:0;padding:1rem}.laboratory-print-area,.hospitalization-print-area{display:block!important;position:static!important}.laboratory-print-document{display:block!important}</style></head><body>${elemento.outerHTML}</body></html>`,
    );
    doc.close();

    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      document.body.removeChild(iframe);
    }, 250);
  }
}
