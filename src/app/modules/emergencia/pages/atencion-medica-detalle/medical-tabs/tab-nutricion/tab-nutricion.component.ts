import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { CheckComponent } from '../../../../../../components/check/check.component';
import { InputDateComponent } from '../../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import {
  SelectComponent,
  SelectOption,
} from '../../../../../../components/select/select.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { SummaryCardGroup1Component, SummaryCardGroup1Item } from '../../../../../../components/summary-card-group-1/summary-card-group-1.component';
import { PrioridadOrdenMedica } from '../../../../../../interfaces/emergencia/interconsulta.interface';
import { AlergiaPaciente, DetalleAtencionResponse } from '../../../../../../interfaces/emergencia/triaje.interface';
import { NutricionCatalogos, NutricionDistribucionForm, NutricionOrder } from '../../../../../../interfaces/emergencia/nutricion.interface';
import { NutricionService } from '../../../../../../services/emergencia/nutricion.service';
import { DocumentoVisorService } from '../../../../../../services/documento-visor.service';
import { UtilService } from '../../../../../../services/util.service';
import {
  calcular_proteinas_requeridas,
  calcular_requerimientos_nutricionales,
  calcular_valor_distribuido,
  FACTOR_PROTEICO_INICIAL,
  GRASAS_PORCENTAJE_INICIAL,
  validar_factor_proteico,
  validar_grasas_porcentaje,
} from './nutricion-calculos.util';

@Component({
  selector: 'app-tab-nutricion',
  standalone: true,
  imports: [
    CommonModule,
    AlertDialogComponent,
    ButtonComponent,
    TableComponent,
    CheckComponent,
    InputDateComponent,
    InputTextComponent,
    ModalComponent,
    SelectComponent,
    SummaryCardGroup1Component,
    TextAreaComponent,
  ],
  templateUrl: './tab-nutricion.component.html',
  styleUrls: ['../medical-tabs.component.scss', './tab-nutricion.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabNutricionComponent {
  readonly modal = viewChild<ModalComponent>('modal');
  readonly modalConfirmacion = viewChild<ModalComponent>('modalConfirmacion');
  readonly alertaDialog = viewChild<AlertDialogComponent>('alertaDialog');
  readonly habilitado = input(true);
  readonly atencion_id = input.required<number>();
  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly alergias = input<readonly AlergiaPaciente[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  private readonly nutricionService = inject(NutricionService);
  private readonly documentoVisor = inject(DocumentoVisorService);
  private readonly utilService = inject(UtilService);
  readonly catalogos = signal<NutricionCatalogos | null>(null);
  readonly orden = signal<unknown>(null);
  readonly guardando = signal(false);

  readonly tipo_dieta = signal<number | null>(null);
  readonly consistencia = signal<number | null>(null);
  readonly via_administracion = signal<number | null>(null);
  readonly textura = signal<number | null>(null);
  readonly peso_referencia = signal('');
  readonly caloria_indicada = signal('');
  readonly factor_proteico = signal(FACTOR_PROTEICO_INICIAL.toFixed(1));
  readonly grasas_porcentaje = signal(GRASAS_PORCENTAJE_INICIAL.toFixed(0));
  readonly densidad_energetica = signal('');
  readonly edicion_manual_calculos = signal(false);
  readonly proteinas_manual = signal('');
  readonly carbohidratos_manual = signal('');
  readonly grasas_manual = signal('');
  readonly volumen_manual = signal('');
  readonly prioridad_id = signal<number | null>(null);
  readonly tipo_orden_id = signal<number | null>(null);
  readonly distribucion = signal<number | null>(null);
  readonly restricciones_seleccionadas = signal<number[]>([]);
  readonly suplementos_seleccionados = signal<number[]>([]);
  readonly restriccion_por_agregar = signal<number | null>(null);
  readonly suplemento_por_agregar = signal<number | null>(null);
  readonly restriccion_reciente = signal<number | null>(null);
  readonly suplemento_reciente = signal<number | null>(null);
  readonly distribuciones_detalle = signal<NutricionDistribucionForm[]>([]);
  readonly observaciones_restriccion = signal<Record<number, string>>({});
  readonly detalle_suplementos = signal<Record<number, {
    id_via_adm: number | null;
    dosis_decimal: string;
    fecha_inicio: string;
    fecha_fin: string;
    indicaciones: string;
  }>>({});
  readonly indicaciones = signal('');

  readonly columnasDistribucionOrden = [
    { key: 'comida', header: 'COMIDA' },
    { key: 'horario', header: 'HORARIO' },
    { key: 'distribucion', header: 'DISTRIBUCIÓN' },
    { key: 'kcal', header: 'KCAL' },
    { key: 'proteinas', header: 'PROTEÍNAS (G)' },
    { key: 'carbohidratos', header: 'CARBOHIDRATOS (G)' },
    { key: 'grasas', header: 'GRASAS (G)' },
  ];

  readonly columnasRestriccionesOrden = [
    { key: 'restriccion', header: 'RESTRICCIÓN' },
    { key: 'observacion', header: 'OBSERVACIÓN' },
  ];

  readonly columnasSuplementosOrden = [
    { key: 'suplemento', header: 'SUPLEMENTO' },
    { key: 'via', header: 'VÍA' },
    { key: 'dosis', header: 'DOSIS' },
    { key: 'fecha_inicio', header: 'INICIO' },
    { key: 'fecha_fin', header: 'FIN' },
    { key: 'indicaciones', header: 'INDICACIONES' },
  ];

  readonly resumen_orden = computed(() => {
    const orden = this.orden() as NutricionOrder | null;
    const catalogos = this.catalogos();
    if (!orden) return null;
    const tipo_orden = catalogos?.tipos_orden_nutricional.find((item) => item.id_tipo_ord_nut === orden.id_tipo_ord_nut)?.nombre ?? '-';
    const dieta = catalogos?.tipos_dieta.find((item) => item.id_tip_dieta === orden.id_tip_dieta)?.nombre ?? `#${orden.id_tip_dieta}`;
    const consistencia = catalogos?.consistencias.find((item) => item.id_consistencia === orden.id_consistencia)?.nombre ?? `#${orden.id_consistencia}`;
    const textura = orden.id_text_alim !== null
      ? (catalogos?.textos_alimento.find((item) => item.id_text_alim === orden.id_text_alim)?.nombre ?? '-')
      : '-';
    const via = catalogos?.vias_administracion.find((item) => item.id_via_adm === orden.id_via_adm)?.nombre ?? `#${orden.id_via_adm}`;
    const calorias = Number(orden.calorias_kcal_dia ?? 0);

    return {
      nro_orden: `NUT-${String(orden.id_orden_medica).padStart(6, '0')}`,
      tipo_orden,
      dieta,
      consistencia,
      textura,
      via,
      calorias: `${calorias.toLocaleString('es-PE', { maximumFractionDigits: 2 })} kcal/día`,
      estado: (orden as { estado_orden?: string }).estado_orden || 'Por Revisar',
    };
  });

  estado_badge_clase(estado: string): string {
    const normalizado = estado.trim().toLowerCase();
    if (normalizado.includes('revisar') || normalizado.includes('pendiente')) {
      return 'nutricion-estado-badge--warning';
    }
    if (normalizado.includes('aprobad') || normalizado.includes('ejecuci')) {
      return 'nutricion-estado-badge--success';
    }
    if (normalizado.includes('programad')) {
      return 'nutricion-estado-badge--info';
    }
    if (normalizado.includes('suspendid') || normalizado.includes('sin efecto') || normalizado.includes('anulad')) {
      return 'nutricion-estado-badge--danger';
    }
    return 'nutricion-estado-badge--neutral';
  }

  readonly orden_resumen_izquierda = computed<SummaryCardGroup1Item[]>(() => {
    const r = this.resumen_orden();
    if (!r) return [];
    return [
      { label: 'N° Orden', icon: 'fa-solid fa-hashtag', value: String(r.nro_orden) },
      { label: 'Tipo de Orden', icon: 'fa-solid fa-file-medical', value: r.tipo_orden },
      { label: 'Tipo de Dieta', icon: 'fa-solid fa-utensils', value: r.dieta },
    ];
  });

  readonly orden_resumen_centro = computed<SummaryCardGroup1Item[]>(() => {
    const r = this.resumen_orden();
    if (!r) return [];
    return [
      { label: 'Vía de Administración', icon: 'fa-solid fa-route', value: r.via },
      { label: 'Consistencia', icon: 'fa-solid fa-droplet', value: r.consistencia },
    ];
  });

  readonly orden_resumen_derecha = computed<SummaryCardGroup1Item[]>(() => {
    const r = this.resumen_orden();
    if (!r) return [];
    return [
      { label: 'Textura', icon: 'fa-solid fa-layer-group', value: r.textura },
      { label: 'Calorías Prescritas', icon: 'fa-solid fa-fire', value: r.calorias },
    ];
  });

  readonly filas_distribucion_orden = computed(() => {
    const orden = this.orden() as NutricionOrder | null;
    const catalogos = this.catalogos();
    if (!orden || !catalogos) return [];
    const dist = catalogos.distribuciones_comida.find((item) => item.id_dist_comida === orden.id_dist_comida);
    const guardadas = orden.distribuciones ?? [];
    if (!guardadas.length) return [];
    const calorias = Number(orden.calorias_kcal_dia ?? 0);
    return guardadas.map((guardada, idx) => {
      const param = dist?.parametros?.[idx];
      const pct = Number(guardada.porcentaje_caloria ?? param?.porcentaje ?? 0);
      return {
        comida: param?.nombre ?? `#${idx + 1}`,
        horario: guardada.hora_programada ?? param?.hora_programada ?? '--:--',
        distribucion: `${pct}%`,
        kcal: ((calorias * pct) / 100).toFixed(0),
        proteinas: guardada.proteinas_g !== null ? guardada.proteinas_g.toFixed(2) : '-',
        carbohidratos: guardada.carbohidratos_g !== null ? guardada.carbohidratos_g.toFixed(2) : '-',
        grasas: guardada.grasas_g !== null ? guardada.grasas_g.toFixed(2) : '-',
      };
    });
  });

  readonly filas_restricciones_orden = computed(() => {
    const orden = this.orden() as NutricionOrder | null;
    const catalogos = this.catalogos();
    if (!orden?.restricciones?.length) return [];
    return orden.restricciones.map((r) => ({
      restriccion: catalogos?.restricciones.find((item) => item.id_restriccion === r.id_restriccion)?.nombre ?? `#${r.id_restriccion}`,
      observacion: r.observacion ?? '-',
    }));
  });

  readonly filas_suplementos_orden = computed(() => {
    const orden = this.orden() as NutricionOrder | null;
    const catalogos = this.catalogos();
    if (!orden?.suplementos?.length) return [];
    return orden.suplementos.map((s) => ({
      suplemento: catalogos?.suplementos.find((item) => item.id_suplemento === s.id_suplemento)?.nombre ?? `#${s.id_suplemento}`,
      via: catalogos?.vias_administracion.find((item) => item.id_via_adm === s.id_via_adm)?.nombre ?? `#${s.id_via_adm}`,
      dosis: s.dosis_decimal ?? '-',
      fecha_inicio: s.fecha_inicio ?? '-',
      fecha_fin: s.fecha_fin ?? '-',
      indicaciones: s.indicaciones ?? '-',
    }));
  });

  readonly tipos_dieta = signal<SelectOption[]>([]);

  readonly consistencias = signal<SelectOption[]>([]);

  readonly vias_administracion = signal<SelectOption[]>([]);

  readonly texturas = signal<SelectOption[]>([]);

  readonly distribuciones = signal<SelectOption[]>([]);

  readonly paciente_cabecera = computed<SummaryCardGroup1Item>(() => {
    const paciente = this.detalle().paciente;
    const grado = paciente.grado_codigo?.trim().toUpperCase();
    const retiro = paciente.situacion?.trim().toUpperCase() === 'RETIRO' ? '(r)' : '';
    const nombre = [grado, retiro, paciente.nombre_completo].filter(Boolean).join(' ');
    const titular = paciente.parentesco
      ? paciente.parentesco.charAt(0).toUpperCase() + paciente.parentesco.slice(1).toLowerCase()
      : '';
    const situacion = paciente.situacion
      ? paciente.situacion.charAt(0).toUpperCase() + paciente.situacion.slice(1).toLowerCase()
      : '';
    const grupo_familiar = (paciente as { grupo_familiar?: string | null }).grupo_familiar?.trim() ?? '';
    return {
      label: '',
      value: nombre,
      valueClass: 'summary-card-1__patient-name',
      inlineBadges: [
        ...(paciente.nsa ? [{ text: `HC: ${paciente.nsa}${grupo_familiar}`, class: 'badge-nsa' }] : []),
        ...(titular ? [{ text: titular, class: 'badge-titular' }] : []),
        ...(situacion ? [{ text: situacion, class: 'badge-situacion-retiro' }] : []),
        ...(paciente.grupo_sanguineo ? [{ text: paciente.grupo_sanguineo, class: 'badge-grupo-sanguineo' }] : []),
      ],
    };
  });
  readonly paciente_izquierda = computed<SummaryCardGroup1Item[]>(() => [{
    label: this.detalle().paciente.tipo_documento || 'Documento',
    icon: 'fa-solid fa-id-card',
    value: this.detalle().paciente.numero_documento || 'No registrado',
  }]);
  readonly paciente_cabecera_filas = computed<SummaryCardGroup1Item[][]>(() => {
    const paciente = this.detalle().paciente;
    return [
      [{ label: 'Edad / Sexo', icon: 'fa-solid fa-calendar-user', value: `${paciente.edad ?? 'No registrada'} años - ${paciente.sexo ?? 'No registrado'}` }],
      [{ label: 'Asegurador', icon: 'fa-solid fa-user', value: paciente.es_afiliado ? 'AFILIADO IAFAS - FOSFAP' : 'No registrado' }],
      [{ label: 'Plan de Cobertura', icon: 'fa-solid fa-shield-halved', value: '—' }],
    ];
  });
  readonly paciente_centro = computed<SummaryCardGroup1Item[]>(() => [
    { label: 'N.° de atención', value: this.detalle().codigo_episodio },
    { label: 'Ingreso', value: this.formatear_fecha(this.detalle().fecha_hora_ingreso) },
  ]);
  readonly paciente_derecha = computed<SummaryCardGroup1Item[]>(() => [
    { label: 'Médico tratante', icon: 'fa-solid fa-user-doctor', value: this.detalle().medico_tratante?.nombre_completo ?? '-' },
    { label: 'UPSS', icon: 'fa-solid fa-hospital', value: this.detalle().triaje_upss_nombre ?? '-' },
    { label: 'Área', icon: 'fa-solid fa-location-dot', value: this.detalle().triaje_area_nombre ?? '-' },
    { label: 'Especialidad', icon: 'fa-solid fa-stethoscope', value: this.detalle().triaje_especialidad_nombre ?? '-' },
  ]);

  readonly distribucion_seleccionada = computed(() =>
    this.catalogos()?.distribuciones_comida.find((item) => item.id_dist_comida === this.distribucion()) ?? null,
  );
  readonly porcentaje_distribuido = computed(() => this.distribuciones_detalle()
    .reduce((total, item) => total + item.porcentaje_caloria, 0));
  readonly calorias_diarias = computed(() => {
    const value = Number(this.caloria_indicada());
    return Number.isFinite(value) && value > 0 ? value : 0;
  });
  readonly calculo_nutricional = computed(() => calcular_requerimientos_nutricionales({
    pesoKg: this.numero(this.peso_referencia()),
    caloriasKcalDia: this.calorias_diarias(),
    factorProteico: this.numero(this.factor_proteico()),
    grasasPorcentaje: this.numero(this.grasas_porcentaje()),
    densidadEnergetica: this.numero_opcional(this.densidad_energetica()),
  }));
  readonly factor_proteico_numero = computed(() => this.numero(this.factor_proteico()));
  readonly factor_proteico_error = computed(() => validar_factor_proteico(this.factor_proteico_numero()));
  readonly grasas_porcentaje_numero = computed(() => this.numero(this.grasas_porcentaje()));
  readonly grasas_porcentaje_error = computed(() => validar_grasas_porcentaje(this.grasas_porcentaje_numero()));
  readonly proteinas_requeridas = computed(() => calcular_proteinas_requeridas(
    this.numero(this.peso_referencia()),
    this.factor_proteico_numero(),
  ));
  readonly calculo_nutricional_valido = computed(() => this.calculo_nutricional()?.esConsistente === true);
  readonly resultados_manuales_validos = computed(() => {
    if (!this.edicion_manual_calculos()) return true;

    const proteinas = this.numero_opcional(this.proteinas_manual());
    const carbohidratos = this.numero_opcional(this.carbohidratos_manual());
    const grasas = this.numero_opcional(this.grasas_manual());
    const volumen = this.numero_opcional(this.volumen_manual());
    const densidad = this.numero_opcional(this.densidad_energetica());

    return proteinas !== null
      && proteinas >= 0
      && carbohidratos !== null
      && carbohidratos >= 0
      && grasas !== null
      && grasas >= 0
      && (volumen === null ? densidad === null : volumen > 0);
  });
  readonly calorias_distribuidas = computed(() => this.calorias_diarias() * this.porcentaje_distribuido() / 100);
  readonly distribucion_valida = computed(() => {
    const detalles = this.distribuciones_detalle();
    if (!detalles.length || this.calorias_diarias() <= 0 || Math.abs(this.porcentaje_distribuido() - 100) > 0.01) return false;
    if (detalles.some((item) => item.porcentaje_caloria <= 0 || item.porcentaje_caloria > 100)) return false;
    const seleccionada = this.distribucion_seleccionada();
    return seleccionada !== null && detalles.length === seleccionada.parametros.length;
  });

  readonly restricciones_disponibles = computed(() =>
    (this.catalogos()?.restricciones ?? [])
      .filter((item) => !this.restricciones_seleccionadas().includes(item.id_restriccion))
      .map((item) => ({ value: item.id_restriccion, label: item.nombre })),
  );

  readonly suplementos_disponibles = computed(() =>
    (this.catalogos()?.suplementos ?? [])
      .filter((item) => !this.suplementos_seleccionados().includes(item.id_suplemento))
      .map((item) => ({ value: item.id_suplemento, label: item.nombre })),
  );

  private readonly cargarDatos = effect(() => {
    const atencion_id = this.atencion_id();
    if (this.peso_referencia() === '' && this.detalle().peso_kg !== null && this.detalle().peso_kg !== undefined) {
      this.peso_referencia.set(String(this.detalle().peso_kg));
    }
    this.nutricionService.obtener_catalogos().subscribe(({ data }) => {
      this.catalogos.set(data);
      this.tipos_dieta.set(data.tipos_dieta.map((item) => ({ value: item.id_tip_dieta, label: item.nombre })));
      this.consistencias.set(data.consistencias.map((item) => ({ value: item.id_consistencia, label: item.nombre })));
      this.texturas.set(data.textos_alimento.map((item) => ({ value: item.id_text_alim, label: item.nombre })));
      this.distribuciones.set(data.distribuciones_comida.map((item) => ({ value: item.id_dist_comida, label: item.nombre })));
      this.vias_administracion.set(
        data.vias_administracion
          .filter((item) => ['ORAL', 'POR SONDA ENTERAL', 'INTRAVENOSA'].includes(item.nombre.trim().toUpperCase()))
          .map((item) => ({ value: item.id_via_adm, label: item.nombre })),
      );
      this.tipo_dieta.set(data.tipos_dieta[0]?.id_tip_dieta ?? null);
      this.consistencia.set(data.consistencias[0]?.id_consistencia ?? null);
      this.textura.set(data.textos_alimento[0]?.id_text_alim ?? null);
      this.actualizar_distribucion_principal(data.distribuciones_comida[0]?.id_dist_comida ?? null, false);
      this.via_administracion.set(data.vias_administracion[0]?.id_via_adm ?? null);
    });
    this.nutricionService.obtener(atencion_id).subscribe({ next: ({ data }) => this.orden.set(data), error: () => this.orden.set(null) });
  });

  abrir_modal(): void {
    this.modal()?.open();
  }

  cerrar_modal(): void {
    this.modal()?.close();
  }

  actualizar_valor(campo: 'tipo_dieta' | 'consistencia' | 'via_administracion' | 'textura', value: unknown): void {
    this[campo].set(value === null || value === undefined ? null : Number(value));
  }

  actualizar_distribucion_principal(value: unknown, _confirmar = true): void {
    const id = value === null || value === undefined ? null : Number(value);
    this.distribucion.set(id);
    const seleccionada = this.catalogos()?.distribuciones_comida.find((item) => item.id_dist_comida === id);
    this.distribuciones_detalle.set((seleccionada?.parametros ?? []).map((parametro) => ({
      id_param_distri: parametro.id_param_distri,
      nombre: parametro.nombre,
      hora_programada: parametro.hora_programada,
      porcentaje_caloria: parametro.porcentaje,
    })));
  }

  actualizar_caloria(value: unknown): void {
    this.caloria_indicada.set(value === null || value === undefined ? '' : String(value));
  }

  actualizar_parametro_calculo(
    campo: 'peso_referencia' | 'factor_proteico' | 'grasas_porcentaje' | 'densidad_energetica',
    value: unknown,
  ): void {
    this[campo].set(value === null || value === undefined ? '' : String(value));
  }

  normalizar_factor_proteico(): void {
    const error = this.factor_proteico_error();
    if (error !== null) {
      this.utilService.mostrar_alerta(error, 'warning');

      return;
    }

    this.factor_proteico.set(this.factor_proteico_numero().toFixed(1));
  }

  normalizar_grasas_porcentaje(): void {
    const error = this.grasas_porcentaje_error();
    if (error !== null) {
      this.utilService.mostrar_alerta(error, 'warning');

      return;
    }

    this.grasas_porcentaje.set(this.grasas_porcentaje_numero().toFixed(0));
  }

  alternar_edicion_manual_calculos(habilitar: boolean): void {
    const calculo = this.calculo_nutricional();
    if (habilitar && calculo === null) return;

    this.edicion_manual_calculos.set(habilitar);
    if (!habilitar || calculo === null) return;

    if (!this.proteinas_manual()) this.proteinas_manual.set(calculo.proteinasGramos.toFixed(2));
    if (!this.carbohidratos_manual()) this.carbohidratos_manual.set(calculo.carbohidratosGramos.toFixed(2));
    if (!this.grasas_manual()) this.grasas_manual.set(calculo.grasasGramos.toFixed(2));
    if (!this.volumen_manual()) this.volumen_manual.set(calculo.volumenMililitros?.toFixed(2) ?? '');
  }

  actualizar_resultado_manual(
    campo: 'proteinas_manual' | 'carbohidratos_manual' | 'grasas_manual' | 'volumen_manual',
    value: unknown,
  ): void {
    this[campo].set(value === null || value === undefined ? '' : String(value));
  }

  alternar_restriccion(id_restriccion: number): void {
    this.restricciones_seleccionadas.update((actuales) => actuales.includes(id_restriccion)
      ? actuales.filter((id) => id !== id_restriccion)
      : [...actuales, id_restriccion]);
  }

  agregar_restriccion(value: unknown): void {
    if (value === null || value === undefined) return;
    const id = Number(value);
    if (!this.restricciones_seleccionadas().includes(id)) {
      this.restricciones_seleccionadas.update((actuales) => [...actuales, id]);
      this.resaltar_detalle('restriccion', id);
    }
    this.restriccion_por_agregar.set(id);
    queueMicrotask(() => this.restriccion_por_agregar.set(null));
  }

  alternar_suplemento(id_suplemento: number): void {
    this.suplementos_seleccionados.update((actuales) => actuales.includes(id_suplemento)
      ? actuales.filter((id) => id !== id_suplemento)
      : [...actuales, id_suplemento]);
    if (!this.detalle_suplementos()[id_suplemento]) {
      this.detalle_suplementos.update((actual) => ({
        ...actual,
        [id_suplemento]: {
          id_via_adm: this.via_administracion(),
          dosis_decimal: '', fecha_inicio: '', fecha_fin: '', indicaciones: '',
        },
      }));
    }
  }

  agregar_suplemento(value: unknown): void {
    if (value === null || value === undefined) return;
    const id = Number(value);
    if (!this.suplementos_seleccionados().includes(id)) {
      this.alternar_suplemento(id);
      this.resaltar_detalle('suplemento', id);
    }
    this.suplemento_por_agregar.set(id);
    queueMicrotask(() => this.suplemento_por_agregar.set(null));
  }

  private resaltar_detalle(tipo: 'restriccion' | 'suplemento', id: number): void {
    const reciente = tipo === 'restriccion' ? this.restriccion_reciente : this.suplemento_reciente;
    reciente.set(id);
    requestAnimationFrame(() => {
      document.getElementById(`${tipo}-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    window.setTimeout(() => reciente.set(null), 1800);
  }

  private formatear_fecha(value: string | null | undefined): string {
    if (!value) return 'No registrado';
    const fecha = new Date(value.replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? value : new Intl.DateTimeFormat('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit',
    }).format(fecha);
  }

  calorias_de_distribucion(detalle: NutricionDistribucionForm): number {
    if (detalle.calorias !== null && detalle.calorias !== undefined) return detalle.calorias;
    return Number(calcular_valor_distribuido(this.calorias_diarias(), detalle.porcentaje_caloria).toFixed(2));
  }

  proteinas_de_distribucion(detalle: NutricionDistribucionForm): number {
    if (detalle.proteinas !== null && detalle.proteinas !== undefined) return detalle.proteinas;
    const total = this.edicion_manual_calculos() ? this.numero(this.proteinas_manual()) : this.calculo_nutricional()?.proteinasGramos ?? 0;
    return Number(calcular_valor_distribuido(total, detalle.porcentaje_caloria).toFixed(2));
  }

  carbohidratos_de_distribucion(detalle: NutricionDistribucionForm): number {
    if (detalle.carbohidratos !== null && detalle.carbohidratos !== undefined) return detalle.carbohidratos;
    const total = this.edicion_manual_calculos() ? this.numero(this.carbohidratos_manual()) : this.calculo_nutricional()?.carbohidratosGramos ?? 0;
    return Number(calcular_valor_distribuido(total, detalle.porcentaje_caloria).toFixed(2));
  }

  grasas_de_distribucion(detalle: NutricionDistribucionForm): number {
    if (detalle.grasas !== null && detalle.grasas !== undefined) return detalle.grasas;
    const total = this.edicion_manual_calculos() ? this.numero(this.grasas_manual()) : this.calculo_nutricional()?.grasasGramos ?? 0;
    return Number(calcular_valor_distribuido(total, detalle.porcentaje_caloria).toFixed(2));
  }

  actualizar_parametro_distribucion(
    indice: number,
    campo: 'nombre' | 'hora_programada' | 'porcentaje_caloria' | 'calorias' | 'proteinas' | 'carbohidratos' | 'grasas',
    valor: unknown,
  ): void {
    this.distribuciones_detalle.update((items) => items.map((item, posicion) => {
      if (posicion !== indice) return item;
      if (campo === 'nombre') {
        return { ...item, nombre: valor == null ? '' : String(valor) };
      }
      if (campo === 'hora_programada') {
        return { ...item, hora_programada: valor === '' || valor == null ? null : String(valor) };
      }
      const numero = valor === '' || valor === null || valor === undefined ? 0 : Number(valor);
      const limpio = Number.isFinite(numero) ? numero : 0;
      if (campo === 'porcentaje_caloria') {
        return {
          ...item,
          porcentaje_caloria: limpio,
          calorias: null,
          proteinas: null,
          carbohidratos: null,
          grasas: null,
        };
      }
      return {
        ...item,
        [campo]: valor === '' || valor === null || valor === undefined ? null : limpio,
      };
    }));
  }

  actualizar_observacion_restriccion(id: number, valor: unknown): void {
    this.observaciones_restriccion.update((actual) => ({ ...actual, [id]: valor == null ? '' : String(valor) }));
  }

  actualizar_suplemento(id: number, campo: 'id_via_adm' | 'dosis_decimal' | 'fecha_inicio' | 'fecha_fin' | 'indicaciones', valor: unknown): void {
    const actual = this.detalle_suplementos()[id];
    if (!actual) return;
    this.detalle_suplementos.update((detalles) => ({
      ...detalles,
      [id]: { ...actual, [campo]: campo === 'id_via_adm' ? (valor == null ? null : Number(valor)) : (valor == null ? '' : String(valor)) },
    }));
  }

  actualizar_indicaciones(value: string | number | null | undefined): void {
    this.indicaciones.set(value === null || value === undefined ? '' : String(value));
  }

  nombre_restriccion(id: number): string {
    return this.catalogos()?.restricciones.find((item) => item.id_restriccion === id)?.nombre ?? '';
  }

  nombre_suplemento(id: number): string {
    return this.catalogos()?.suplementos.find((item) => item.id_suplemento === id)?.nombre ?? '';
  }

  readonly resumen_preview = computed(() => {
    const catalogos = this.catalogos();
    const calculo = this.calculo_nutricional();
    const prioridad = this.prioridades_orden().find((item) => item.prioridad_id === this.prioridad_id())?.nombre ?? '-';
    const tipo_orden = catalogos?.tipos_orden_nutricional.find((item) => item.id_tipo_ord_nut === this.tipo_orden_id())?.nombre ?? '-';
    const dieta = this.tipos_dieta().find((item) => item.value === this.tipo_dieta())?.label ?? '-';
    const consistencia = this.consistencias().find((item) => item.value === this.consistencia())?.label ?? '-';
    const textura = this.texturas().find((item) => item.value === this.textura())?.label ?? '-';
    const distribucion = this.distribuciones().find((item) => item.value === this.distribucion())?.label ?? '-';
    const via = this.vias_administracion().find((item) => item.value === this.via_administracion())?.label ?? '-';
    const proteinas = this.edicion_manual_calculos() ? this.numero(this.proteinas_manual()) : (calculo?.proteinasGramos ?? 0);
    const carbohidratos = this.edicion_manual_calculos() ? this.numero(this.carbohidratos_manual()) : (calculo?.carbohidratosGramos ?? 0);
    const grasas = this.edicion_manual_calculos() ? this.numero(this.grasas_manual()) : (calculo?.grasasGramos ?? 0);
    const volumen = this.edicion_manual_calculos() ? this.numero_opcional(this.volumen_manual()) : (calculo?.volumenMililitros ?? null);
    const densidad = this.numero_opcional(this.densidad_energetica());
    const horarios = this.distribuciones_detalle()
      .map((item) => `${item.nombre} (${item.porcentaje_caloria}%): ${item.hora_programada || '--:--'}`)
      .join(' · ');
    const restricciones = this.restricciones_seleccionadas()
      .map((id) => this.nombre_restriccion(id))
      .filter(Boolean)
      .join(', ');
    const suplementos = this.suplementos_seleccionados()
      .map((id) => this.nombre_suplemento(id))
      .filter(Boolean)
      .join(', ');

    return {
      prioridad,
      tipo_orden,
      dieta,
      consistencia,
      textura,
      distribucion,
      via,
      calorias: `${this.calorias_diarias().toLocaleString('es-PE', { maximumFractionDigits: 2 })} kcal/día`,
      peso: `${this.numero(this.peso_referencia()).toFixed(1)} kg`,
      factor_proteico: `${this.factor_proteico() || '-'} g/kg/día`,
      grasas_porcentaje: `${this.grasas_porcentaje() || '-'}%`,
      densidad: densidad !== null ? `${densidad} kcal/ml` : '-',
      proteinas: `${proteinas.toFixed(2)} g/día`,
      carbohidratos: `${carbohidratos.toFixed(2)} g/día`,
      grasas: `${grasas.toFixed(2)} g/día`,
      volumen: volumen !== null ? `${volumen.toLocaleString('es-PE', { maximumFractionDigits: 0 })} ml/día` : '-',
      horarios: horarios || '-',
      restricciones: restricciones || 'Sin restricciones',
      suplementos: suplementos || 'Sin suplementos',
      indicaciones: this.indicaciones().trim() || 'Sin indicaciones adicionales',
    };
  });

  solicitar_confirmacion(): void {
    const prioridad_id = this.prioridad_id();
    const catalogos = this.catalogos();
    const tipo_orden_id = this.tipo_orden_id();
    const calculo = this.calculo_nutricional();
    const resultados_validos = this.edicion_manual_calculos()
      ? this.resultados_manuales_validos()
      : calculo?.esConsistente === true;
    if (!prioridad_id || !tipo_orden_id || !catalogos || !calculo || !resultados_validos || !this.tipo_dieta() || !this.consistencia() || !this.distribucion() || !this.via_administracion() || !this.distribucion_valida()) {
      void this.alertaDialog()?.open({
        tipo: 'warning',
        titulo: 'SIGHO WEB FAP',
        mensaje: 'Complete los campos obligatorios y verifique los cálculos y la distribución al 100%.',
      });
      return;
    }
    this.modalConfirmacion()?.open();
  }

  cerrar_confirmacion(): void {
    this.modalConfirmacion()?.close();
  }

  imprimir_orden(): void {
    const atencionId = this.atencion_id();
    if (!atencionId) return;
    this.nutricionService.descargar_reporte_pdf(atencionId, true).subscribe({
      next: (blob) => {
        this.documentoVisor.abrir(blob, `orden_nutricion_${atencionId}.pdf`);
      },
      error: () => {
        void this.alertaDialog()?.open({
          tipo: 'error',
          titulo: 'SIGHO WEB FAP',
          mensaje: 'No se pudo generar el PDF de la orden nutricional.',
        });
      },
    });
  }

  guardar_orden(): void {
    const prioridad_id = this.prioridad_id();
    const catalogos = this.catalogos();
    const tipo_orden_id = this.tipo_orden_id();
    const calculo = this.calculo_nutricional();
    const resultados_validos = this.edicion_manual_calculos()
      ? this.resultados_manuales_validos()
      : calculo?.esConsistente === true;
    if (!prioridad_id || !tipo_orden_id || !catalogos || !calculo || !resultados_validos || !this.tipo_dieta() || !this.consistencia() || !this.distribucion() || !this.via_administracion() || !this.distribucion_valida()) {
      void this.alertaDialog()?.open({
        tipo: 'warning',
        titulo: 'SIGHO WEB FAP',
        mensaje: 'Complete los campos obligatorios y verifique los cálculos y la distribución al 100%.',
      });
      return;
    }
    const proteinas = this.edicion_manual_calculos() ? this.numero(this.proteinas_manual()) : calculo.proteinasGramos;
    const carbohidratos = this.edicion_manual_calculos() ? this.numero(this.carbohidratos_manual()) : calculo.carbohidratosGramos;
    const grasas = this.edicion_manual_calculos() ? this.numero(this.grasas_manual()) : calculo.grasasGramos;
    const volumen = this.edicion_manual_calculos() ? this.numero_opcional(this.volumen_manual()) : calculo.volumenMililitros;
    this.guardando.set(true);
    this.nutricionService.guardar({
      atencion_id: this.atencion_id(), prioridad_id,
      id_tipo_ord_nut: tipo_orden_id,
      id_tip_dieta: this.tipo_dieta()!, id_consistencia: this.consistencia()!,
      id_text_alim: this.textura(), id_dist_comida: this.distribucion()!, id_via_adm: this.via_administracion()!,
      peso_referencia_kg: this.numero(this.peso_referencia()),
      calorias_kcal_dia: this.numero(this.caloria_indicada()),
      factor_proteico_g_kg_dia: this.numero(this.factor_proteico()),
      grasas_porcentaje: this.numero(this.grasas_porcentaje()),
      densidad_energetica_kcal_ml: this.numero_opcional(this.densidad_energetica()),
      edicion_manual_calculos: this.edicion_manual_calculos(),
      proteinas_g_dia: proteinas,
      carbohidratos_g_dia: carbohidratos,
      grasas_g_dia: grasas,
      volumen_ml_dia: volumen,
      distribuciones: this.distribuciones_detalle().map((item) => {
        const prot_total = this.edicion_manual_calculos() ? this.numero(this.proteinas_manual()) : (calculo.proteinasGramos ?? 0);
        const carb_total = this.edicion_manual_calculos() ? this.numero(this.carbohidratos_manual()) : (calculo.carbohidratosGramos ?? 0);
        const gras_total = this.edicion_manual_calculos() ? this.numero(this.grasas_manual()) : (calculo.grasasGramos ?? 0);
        return {
          hora_programada: item.hora_programada,
          porcentaje_caloria: item.porcentaje_caloria,
          proteinas_g: item.proteinas ?? calcular_valor_distribuido(prot_total, item.porcentaje_caloria),
          carbohidratos_g: item.carbohidratos ?? calcular_valor_distribuido(carb_total, item.porcentaje_caloria),
          grasas_g: item.grasas ?? calcular_valor_distribuido(gras_total, item.porcentaje_caloria),
        };
      }),
      restricciones: this.restricciones_seleccionadas().map((id_restriccion) => ({
        id_restriccion, observacion: this.observaciones_restriccion()[id_restriccion]?.trim() || null,
      })),
      suplementos: this.suplementos_seleccionados().map((id_suplemento) => ({
        id_suplemento,
        id_via_adm: this.detalle_suplementos()[id_suplemento]?.id_via_adm ?? this.via_administracion()!,
        dosis_decimal: this.detalle_suplementos()[id_suplemento]?.dosis_decimal
          ? Number(this.detalle_suplementos()[id_suplemento].dosis_decimal) : null,
        fecha_inicio: this.detalle_suplementos()[id_suplemento]?.fecha_inicio || null,
        fecha_fin: this.detalle_suplementos()[id_suplemento]?.fecha_fin || null,
        indicaciones: this.detalle_suplementos()[id_suplemento]?.indicaciones.trim() || null,
      })),
    }).subscribe({
      next: () => {
        this.cerrar_confirmacion();
        this.cerrar_modal();
        this.nutricionService.obtener(this.atencion_id(), false).subscribe({
          next: (res) => this.orden.set(res.data ?? null),
        });
        void this.alertaDialog()?.open({
          tipo: 'success',
          titulo: 'SIGHO WEB FAP',
          mensaje: 'Orden nutricional registrada correctamente.',
        });
      },
      complete: () => this.guardando.set(false),
      error: () => {
        this.guardando.set(false);
        void this.alertaDialog()?.open({
          tipo: 'error',
          titulo: 'SIGHO WEB FAP',
          mensaje: 'No se pudo registrar la orden nutricional.',
        });
      },
    });
  }

  private numero(value: string): number {
    const numero = Number(value);
    return Number.isFinite(numero) ? numero : 0;
  }

  private numero_opcional(value: string): number | null {
    if (value.trim() === '') return null;
    const numero = Number(value);
    return Number.isFinite(numero) ? numero : null;
  }
}
