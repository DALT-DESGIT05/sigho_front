import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EChartsOption } from 'echarts';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { ContainerGraficComponent } from '../../../../../components/container-grafic/container-grafic.component';
import { InputGroupComponent } from '../../../../../components/input-group/input-group.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { ProgressBarsComponent } from '../../../../../components/progress-bars/progress-bars.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { CatalogoParametroClinico } from '../../../../../interfaces/emergencia/catalogo-emergencia.interface';
import {
  ControlVitalHistorial,
  SignoVitalDetalleHistorial,
  TriajeDetalleRequest,
} from '../../../../../interfaces/emergencia/triaje.interface';
import {
  PaletteColor,
  TableCellContext,
  TableColumn,
} from '../../../../../interfaces/util.interface';
import {
  calculate_imc,
  estado_desde_maestro,
  imc_descripcion,
  imc_status,
} from '../../../utils/rango-signo-vital.util';
import { CatalogoEmergenciaService } from '../../../../../services/emergencia/catalogo-emergencia.service';
import { UtilService } from '../../../../../services/util.service';

type CampoSignoVital =
  'temperatura' | 'paSistolica' | 'paDiastolica' | 'saturacion' | 'fc' | 'fr' | 'peso' | 'talla';

const CODIGOS_SIGNOS_VITALES_VISIBLES = new Set([
  'TEMP',
  'PA',
  'SATO2',
  'FC',
  'FR',
  'PESO',
  'TALLA',
]);

@Component({
  selector: 'app-signos-vitales-historial',
  standalone: true,
  imports: [
    CommonModule,
    AlertDialogComponent,
    ButtonComponent,
    ContainerGraficComponent,
    InputGroupComponent,
    ModalComponent,
    ProgressBarsComponent,
    TableComponent,
  ],
  templateUrl: './signos-vitales-historial.component.html',
  styleUrl: './signos-vitales-historial.component.scss',
  host: { '[class.vitales-host--solo-modal]': 'soloModal()' },
})
export class SignosVitalesHistorialComponent {
  private readonly catalogoEmergenciaService = inject(CatalogoEmergenciaService);
  private readonly utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);

  readonly historial = input<ControlVitalHistorial[]>([]);
  readonly edad = input<number | null>(null);
  readonly cargando = input(false);
  readonly guardando = input(false);
  readonly habilitado = input(false);
  readonly errorGuardado = input<string | null>(null);
  readonly mostrarGrafico = input(true);
  readonly requiereSignosCompletos = input(true);
  /** Renderiza solo los modales (gráfico/historial); el disparador vive en el componente padre. */
  readonly soloModal = input(false);
  /** Vista de preview: el historial se muestra sin acciones de edición ni eliminación. */
  readonly soloLectura = input(false);

  readonly registrar = output<{ detalles: TriajeDetalleRequest[]; observaciones: string | null }>();
  readonly actualizar = output<{ control_vital_id: number; detalles: TriajeDetalleRequest[]; observaciones: string | null }>();
  readonly eliminar = output<ControlVitalHistorial>();

  readonly control_vital_id_editando = signal<number | null>(null);

  private readonly modal = viewChild<ModalComponent>('modal');
  private readonly modalGrafico = viewChild<ModalComponent>('modalGrafico');
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly modalGraficoVisible = signal(false);

  private readonly parametrosClinicos = signal<CatalogoParametroClinico[]>([]);
  private intentoGuardado = false;

  private es_control_signos_vitales(control: ControlVitalHistorial): boolean {
    return control.detalles.some((detalle) =>
      CODIGOS_SIGNOS_VITALES_VISIBLES.has(detalle.parametro_codigo),
    );
  }

  private readonly CAMPOS_VALIDABLES: {
    codigo: string;
    componente?: string;
    etiqueta: string;
    valor: () => string;
  }[] = [
    { codigo: 'TEMP', etiqueta: 'Temperatura', valor: () => this.temperatura },
    { codigo: 'PA', componente: 'PAS', etiqueta: 'PA sistólica', valor: () => this.paSistolica },
    { codigo: 'PA', componente: 'PAD', etiqueta: 'PA diastólica', valor: () => this.paDiastolica },
    { codigo: 'SATO2', etiqueta: 'Saturación de oxígeno', valor: () => this.saturacion },
    { codigo: 'FC', etiqueta: 'Frecuencia cardíaca', valor: () => this.fc },
    { codigo: 'FR', etiqueta: 'Frecuencia respiratoria', valor: () => this.fr },
    { codigo: 'PESO', etiqueta: 'Peso', valor: () => this.peso },
    { codigo: 'TALLA', etiqueta: 'Talla', valor: () => this.talla },
  ];

  temperatura = '';
  paSistolica = '';
  paDiastolica = '';
  saturacion = '';
  fc = '';
  fr = '';
  peso = '';
  talla = '';
  observaciones = '';

  readonly historialAscendente = computed(() => [...this.historial()].reverse());
  readonly historial_grafico_ascendente = computed(() =>
    this.historial()
      .filter((control) => this.es_control_signos_vitales(control))
      .reverse(),
  );
  readonly registroActivo = computed(() => this.historial()[0] ?? null);

  readonly opcionesGraficoEvolucion = computed<EChartsOption>(() => {
    const lista = this.historial_grafico_ascendente();

    if (!lista || lista.length === 0) {
      return {
        title: {
          text: 'Sin registros de evolución',
          left: 'center',
          top: 'middle',
          textStyle: { color: '#6c757d', fontSize: 13, fontWeight: 'normal' },
        },
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value' },
        series: [],
      };
    }

    const categoriasX = lista.map((item) => {
      const horaStr = this.formatearHora(item.fecha_hora);
      return horaStr || '-';
    });

    const datosSistolica = lista.map((item) => this.valor(item.detalles, 'PA', 'PAS'));
    const datosFC = lista.map((item) => this.valor(item.detalles, 'FC'));
    const datosFR = lista.map((item) => this.valor(item.detalles, 'FR'));

    return {
      tooltip: {
        trigger: 'axis',
        confine: true,
        appendTo: 'body',
        extraCssText:
          'z-index: 999999 !important; box-shadow: 0 4px 14px rgba(0,0,0,0.15); border-radius: 6px; border: 1px solid #e5e7eb;',
        axisPointer: { type: 'line' },
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return '';
          const idx = params[0].dataIndex;
          const reg = lista[idx];
          const origen = reg?.origen_nombre ? ` (${reg.origen_nombre})` : '';
          const fechaHora = reg?.fecha_hora
            ? `${this.formatearFecha(reg.fecha_hora)} ${this.formatearHora(reg.fecha_hora)}`
            : '';
          let html = `<div style="font-size:12px; font-weight:600; margin-bottom:4px;">${fechaHora}${origen}</div>`;
          for (const p of params) {
            if (p.value !== null && p.value !== undefined) {
              html += `<div style="display:flex; align-items:center; justify-content:space-between; gap:12px; font-size:11px;">
                <span><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background-color:${p.color}; margin-right:5px;"></span>${p.seriesName}:</span>
                <b>${p.value}</b>
              </div>`;
            }
          }
          return html;
        },
      },
      legend: {
        data: ['TA Sistólica', 'FC (lpm)', 'FR (rpm)'],
        top: 2,
        icon: 'circle',
        itemGap: 10,
        textStyle: { fontSize: 10, color: '#374151', fontWeight: 600 },
      },
      grid: {
        top: 24,
        left: 30,
        right: 12,
        bottom: 18,
        containLabel: false,
      },
      xAxis: {
        type: 'category',
        data: categoriasX,
        boundaryGap: false,
        axisLine: { lineStyle: { color: '#e5e7eb' } },
        axisLabel: { color: '#4b5563', fontSize: 10, fontWeight: 500 },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: (val: { max: number }) => Math.max(160, Math.ceil((val.max + 20) / 20) * 20),
        splitLine: {
          show: true,
          lineStyle: { color: '#f3f4f6', type: 'dashed' },
        },
        axisLabel: { color: '#6b7280', fontSize: 9 },
      },
      series: [
        {
          name: 'TA Sistólica',
          type: 'line',
          smooth: true,
          data: datosSistolica,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#1a56db' },
          lineStyle: { width: 2.5, color: '#1a56db' },
        },
        {
          name: 'FC (lpm)',
          type: 'line',
          smooth: true,
          data: datosFC,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#0e9f6e' },
          lineStyle: { width: 2.5, color: '#0e9f6e' },
        },
        {
          name: 'FR (rpm)',
          type: 'line',
          smooth: true,
          data: datosFR,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#7e3af2' },
          lineStyle: { width: 2.5, color: '#7e3af2' },
        },
      ],
    };
  });

  readonly opcionesGraficoEvolucionModal = computed<EChartsOption>(() => {
    const lista = this.historial_grafico_ascendente();

    if (!lista || lista.length === 0) {
      return {
        title: {
          text: 'Sin registros de evolución',
          left: 'center',
          top: 'middle',
          textStyle: { color: '#6c757d', fontSize: 16, fontWeight: 'normal' },
        },
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value' },
        series: [],
      };
    }

    const categoriasX = lista.map((item) => {
      const fecha = this.formatearFecha(item.fecha_hora);
      const hora = this.formatearHora(item.fecha_hora);
      return fecha && hora ? `${fecha}\n${hora}` : hora || '-';
    });

    const datosSistolica = lista.map((item) => this.valor(item.detalles, 'PA', 'PAS'));
    const datosDiastolica = lista.map((item) => this.valor(item.detalles, 'PA', 'PAD'));
    const datosFC = lista.map((item) => this.valor(item.detalles, 'FC'));
    const datosFR = lista.map((item) => this.valor(item.detalles, 'FR'));
    const datosTemp = lista.map((item) => this.valor(item.detalles, 'TEMP'));
    const datosSat = lista.map((item) => this.valor(item.detalles, 'SATO2'));

    return {
      tooltip: {
        trigger: 'axis',
        confine: true,
        appendTo: 'body',
        extraCssText:
          'z-index: 999999 !important; box-shadow: 0 6px 18px rgba(0,0,0,0.15); border-radius: 8px; border: 1px solid #e5e7eb; padding: 12px;',
        axisPointer: { type: 'cross' },
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return '';
          const idx = params[0].dataIndex;
          const reg = lista[idx];
          const origen = reg?.origen_nombre ? ` (${reg.origen_nombre})` : '';
          const fechaHora = reg?.fecha_hora
            ? `${this.formatearFecha(reg.fecha_hora)} ${this.formatearHora(reg.fecha_hora)}`
            : '';
          let html = `<div style="font-size:13px; font-weight:700; margin-bottom:8px; border-bottom:1px solid #eee; padding-bottom:4px;">${fechaHora}${origen}</div>`;
          for (const p of params) {
            if (p.value !== null && p.value !== undefined) {
              html += `<div style="display:flex; align-items:center; justify-content:space-between; gap:16px; font-size:12px; margin-bottom:3px;">
                <span><span style="display:inline-block; width:10px; height:10px; border-radius:50%; background-color:${p.color}; margin-right:6px;"></span>${p.seriesName}:</span>
                <b style="font-size:12px;">${p.value}</b>
              </div>`;
            }
          }
          return html;
        },
      },
      legend: {
        data: [
          'TA Sistólica',
          'TA Diastólica',
          'FC (lpm)',
          'FR (rpm)',
          'Temperatura (°C)',
          'Sat. O₂ (%)',
        ],
        type: 'scroll',
        top: 28,
        left: 16,
        right: 16,
        icon: 'circle',
        itemGap: 14,
        textStyle: { fontSize: 12, color: '#374151', fontWeight: 600 },
      },
      toolbox: {
        right: 12,
        top: 0,
        feature: {
          saveAsImage: { title: 'Descargar imagen' },
          dataZoom: { title: { zoom: 'Zoom', back: 'Restablecer' } },
          restore: { title: 'Restablecer' },
        },
      },
      grid: {
        top: 60,
        left: 50,
        right: 30,
        bottom: 50,
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: categoriasX,
        boundaryGap: false,
        axisLine: { lineStyle: { color: '#d1d5db' } },
        axisLabel: { color: '#374151', fontSize: 11, fontWeight: 500 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: (val: { max: number }) => Math.max(160, Math.ceil((val.max + 20) / 20) * 20),
        splitLine: {
          show: true,
          lineStyle: { color: '#f3f4f6', type: 'dashed' },
        },
        axisLabel: { color: '#6b7280', fontSize: 11 },
      },
      series: [
        {
          name: 'TA Sistólica',
          type: 'line',
          smooth: true,
          data: datosSistolica,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#1a56db' },
          lineStyle: { width: 3, color: '#1a56db' },
        },
        {
          name: 'TA Diastólica',
          type: 'line',
          smooth: true,
          data: datosDiastolica,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: '#3b82f6' },
          lineStyle: { width: 2, type: 'dashed', color: '#3b82f6' },
        },
        {
          name: 'FC (lpm)',
          type: 'line',
          smooth: true,
          data: datosFC,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#0e9f6e' },
          lineStyle: { width: 2.5, color: '#0e9f6e' },
        },
        {
          name: 'FR (rpm)',
          type: 'line',
          smooth: true,
          data: datosFR,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#7e3af2' },
          lineStyle: { width: 2.5, color: '#7e3af2' },
        },
        {
          name: 'Temperatura (°C)',
          type: 'line',
          smooth: true,
          data: datosTemp,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: '#d97706' },
          lineStyle: { width: 2, color: '#d97706' },
        },
        {
          name: 'Sat. O₂ (%)',
          type: 'line',
          smooth: true,
          data: datosSat,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: '#06b6d4' },
          lineStyle: { width: 2, color: '#06b6d4' },
        },
      ],
    };
  });

  abrirModalGrafico(event?: Event): void {
    event?.stopPropagation();
    this.modalGraficoVisible.set(true);
    this.modalGrafico()?.open();
  }

  onModalGraficoOpened(): void {
    this.modalGraficoVisible.set(true);
  }

  onModalGraficoClosed(): void {
    this.modalGraficoVisible.set(false);
  }

  imc(): string {
    const valor = calculate_imc(this.peso, this.talla);
    return valor > 0 ? valor.toFixed(2) : '';
  }

  imcStatus(): PaletteColor {
    return imc_status(this.imc());
  }

  imcDescripcion(): string {
    const descripcion = imc_descripcion(this.imc());

    return descripcion === 'Peso normal' ? 'Normal' : descripcion || 'Sin clasificación';
  }

  private readonly tempTpl =
    viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('tempTpl');
  private readonly paTpl = viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('paTpl');
  private readonly satTpl =
    viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('satTpl');
  private readonly fcTpl = viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('fcTpl');
  private readonly frTpl = viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('frTpl');
  private readonly imcTpl =
    viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('imcTpl');
  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<ControlVitalHistorial>>>('accionesTpl');

  readonly plantillasCelda = computed<
    Record<string, TemplateRef<TableCellContext<ControlVitalHistorial>>>
  >(() => {
    const plantillas: Record<string, TemplateRef<TableCellContext<ControlVitalHistorial>>> = {};
    const asignar = (
      clave: string,
      plantilla: TemplateRef<TableCellContext<ControlVitalHistorial>> | undefined,
    ): void => {
      if (plantilla) plantillas[clave] = plantilla;
    };

    asignar('temp', this.tempTpl());
    asignar('pa', this.paTpl());
    asignar('sato2', this.satTpl());
    asignar('fc', this.fcTpl());
    asignar('fr', this.frTpl());
    asignar('imc', this.imcTpl());
    asignar('acciones', this.accionesTpl());

    return plantillas;
  });

  readonly columnas: TableColumn<ControlVitalHistorial>[] = [
    { key: 'origen_nombre', label: 'Atención en' },
    {
      key: 'fecha',
      label: 'Fecha',
      formatter: (_valor, fila) => this.formatearFecha(fila.fecha_hora),
    },
    {
      key: 'hora',
      label: 'Hora',
      formatter: (_valor, fila) => this.formatearHora(fila.fecha_hora),
    },
    { key: 'temp', label: 'T°' },
    { key: 'pa', label: 'PA' },
    { key: 'sato2', label: 'SatO₂' },
    { key: 'fc', label: 'FC' },
    { key: 'fr', label: 'FR' },
    {
      key: 'peso',
      label: 'Peso',
      formatter: (_valor, fila) => `${this.valor(fila.detalles, 'PESO') ?? '-'}`,
    },
    {
      key: 'talla',
      label: 'Talla',
      formatter: (_valor, fila) => `${this.valor(fila.detalles, 'TALLA') ?? '-'}`,
    },
    { key: 'imc', label: 'IMC' },
    { key: 'acciones', label: 'Acciones', align: 'center' },
  ];

  readonly columnasVisibles = computed(() =>
    this.soloLectura() ? this.columnas.filter((columna) => columna.key !== 'acciones') : this.columnas,
  );

  constructor() {
    this.catalogoEmergenciaService.obtenerSignosVitales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data }) => this.parametrosClinicos.set(data.parametros),
      error: (error: { message?: string }) => {
        this.utilService.mostrar_error(
          error.message ?? 'No se pudieron cargar los parámetros clínicos.',
        );
      },
    });

    effect(() => {
      const terminoDeGuardar = !this.guardando();
      if (terminoDeGuardar && this.intentoGuardado) {
        this.intentoGuardado = false;
        if (!this.errorGuardado()) {
          this.modal()?.close();
          this.limpiar();
        }
      }
    });
  }

  valor(
    detalles: SignoVitalDetalleHistorial[],
    codigo: string,
    componente?: string,
  ): number | null {
    const detalle = detalles.find(
      (item) =>
        item.parametro_codigo === codigo && (!componente || item.componente_codigo === componente),
    );
    return detalle ? detalle.valor : null;
  }

  colorAlerta(
    detalles: SignoVitalDetalleHistorial[],
    codigo: string,
    componente?: string,
  ): PaletteColor {
    const detalle = detalles.find(
      (item) =>
        item.parametro_codigo === codigo && (!componente || item.componente_codigo === componente),
    );
    return this.utilService.color_alerta(detalle?.alerta_color ?? '') ?? 'secondary';
  }

  imcColorFila(fila: ControlVitalHistorial): PaletteColor {
    const valor = this.imcFila(fila);
    return valor === '-' ? 'secondary' : imc_status(valor);
  }

  imcCategoriaFila(fila: ControlVitalHistorial): string {
    const valor = this.imcFila(fila);
    return valor === '-' ? '' : imc_descripcion(valor);
  }

  imcFila(fila: ControlVitalHistorial): string {
    if (fila.valor_imc) {
      return fila.valor_imc;
    }

    const peso = this.valor(fila.detalles, 'PESO');
    const talla = this.valor(fila.detalles, 'TALLA');
    if (!peso || !talla) return '-';

    const valor = calculate_imc(peso, talla);
    return valor > 0 ? valor.toFixed(2) : '-';
  }

  estado(campo: 'TEMP' | 'SATO2' | 'FC' | 'FR'): PaletteColor {
    const valorPorCampo: Record<typeof campo, string> = {
      TEMP: this.temperatura,
      SATO2: this.saturacion,
      FC: this.fc,
      FR: this.fr,
    } as Record<typeof campo, string>;
    const rawValue = valorPorCampo[campo];
    const edad = this.edad();
    if (edad === null) return 'secondary';
    const maestro = estado_desde_maestro(
      campo,
      rawValue,
      edad,
      this.parametrosClinicos(),
    );
    return maestro ?? 'secondary';
  }

  private rangoAdmisible(
    codigo: string,
    componente?: string,
  ): { minimo: number | null; maximo: number | null } | null {
    const parametro = this.parametrosClinicos().find((item) => item.codigo === codigo);
    if (!parametro) return null;

    if (componente) {
      const detalleComponente = parametro.componentes.find((item) => item.codigo === componente);
      return detalleComponente
        ? { minimo: detalleComponente.puntaje_minimo, maximo: detalleComponente.puntaje_maximo }
        : null;
    }

    return { minimo: parametro.valor_minimo_admisible, maximo: parametro.valor_maximo_admisible };
  }

  fueraDeRango(codigo: string, raw: string, componente?: string): boolean {
    if (raw.trim() === '') return false;

    const valor = Number(raw);
    if (!Number.isFinite(valor)) return false;

    const rango = this.rangoAdmisible(codigo, componente);
    if (!rango) return false;

    return (
      (rango.minimo !== null && valor < rango.minimo) ||
      (rango.maximo !== null && valor > rango.maximo)
    );
  }

  mensajeRango(codigo: string, componente?: string): string {
    const rango = this.rangoAdmisible(codigo, componente);
    if (!rango) return 'Valor fuera de rango.';

    if (rango.minimo !== null && rango.maximo !== null) {
      return `Debe estar entre ${rango.minimo} y ${rango.maximo}.`;
    }
    if (rango.minimo !== null) return `Debe ser mayor o igual a ${rango.minimo}.`;
    if (rango.maximo !== null) return `Debe ser menor o igual a ${rango.maximo}.`;

    return 'Valor fuera de rango.';
  }

  camposFueraDeRango(): string[] {
    return this.CAMPOS_VALIDABLES.filter((campo) =>
      this.fueraDeRango(campo.codigo, campo.valor(), campo.componente),
    ).map((campo) => campo.etiqueta);
  }

  hayCamposFueraDeRango(): boolean {
    return this.camposFueraDeRango().length > 0;
  }

  estadoPresion(): PaletteColor {
    const edad = this.edad();
    if (edad === null) return 'secondary';
    return estado_desde_maestro('PA', this.paSistolica, edad, this.parametrosClinicos()) ?? 'secondary';
  }

  estadoPresionDiastolica(): PaletteColor {
    const edad = this.edad();
    if (edad === null) return 'secondary';
    return estado_desde_maestro('PA', this.paDiastolica, edad, this.parametrosClinicos()) ?? 'secondary';
  }

  actualizar_campo(campo: CampoSignoVital, valor: string | number | null | undefined): void {
    this[campo] = valor == null ? '' : String(valor);
  }

  actualizar_campo_observaciones(valor: string | number | null | undefined): void {
    this.observaciones = valor == null ? '' : String(valor);
  }

  progressBarClasses(color: PaletteColor): string {
    return this.utilService.progress_bar_classes(color);
  }

  editar_registro(fila: ControlVitalHistorial): void {
    if (!this.habilitado() || this.guardando()) return;
    this.control_vital_id_editando.set(fila.id_control_vital);
    this.temperatura = this.valor(fila.detalles, 'TEMP')?.toString() ?? '';
    this.paSistolica = this.valor(fila.detalles, 'PA', 'PAS')?.toString() ?? '';
    this.paDiastolica = this.valor(fila.detalles, 'PA', 'PAD')?.toString() ?? '';
    this.saturacion = this.valor(fila.detalles, 'SATO2')?.toString() ?? '';
    this.fc = this.valor(fila.detalles, 'FC')?.toString() ?? '';
    this.fr = this.valor(fila.detalles, 'FR')?.toString() ?? '';
    this.peso = this.valor(fila.detalles, 'PESO')?.toString() ?? '';
    this.talla = this.valor(fila.detalles, 'TALLA')?.toString() ?? '';
    this.observaciones = fila.observaciones ?? '';
    this.modal()?.open();
  }

  async eliminar_registro(fila: ControlVitalHistorial): Promise<void> {
    if (!this.habilitado() || this.guardando()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Anular control de signos vitales?',
      mensaje: 'Se anulará el registro seleccionado. Esta acción quedará registrada en auditoría clínica.',
      texto_confirmar: 'Sí, anular',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });

    if (confirmado) {
      this.eliminar.emit(fila);
    }
  }

  abrir_modal(): void {
    this.control_vital_id_editando.set(null);
    this.precargar_antropometria_previa();
    this.modal()?.open();
  }

  cerrar_modal(): void {
    this.modal()?.close();
    this.control_vital_id_editando.set(null);
    this.limpiar();
  }

  agregar(): void {
    if (this.guardando()) return;

    if (this.requiereSignosCompletos()) {
      const campos_faltantes = [
        ['temperatura', this.temperatura],
        ['PA sistólica', this.paSistolica],
        ['PA diastólica', this.paDiastolica],
        ['saturación de oxígeno', this.saturacion],
        ['frecuencia cardíaca', this.fc],
        ['frecuencia respiratoria', this.fr],
        ['peso', this.peso],
        ['talla', this.talla],
      ]
        .filter(([, valor]) => valor.trim() === '')
        .map(([campo]) => campo);

      if (campos_faltantes.length > 0) {
        this.utilService.mostrar_alerta(
          `Complete los signos vitales obligatorios: ${campos_faltantes.join(', ')}.`,
          'warning',
        );
        return;
      }
    }

    const camposFueraDeRango = this.camposFueraDeRango();
    if (camposFueraDeRango.length > 0) {
      this.utilService.mostrar_alerta(
        `Hay valores fuera del rango admisible: ${camposFueraDeRango.join(', ')}.`,
        'warning',
      );
      return;
    }

    const detalles: TriajeDetalleRequest[] = [];
    let parametroNoDisponible: string | null = null;

    const add = (codigo: string, raw: string, componente: string | null = null): void => {
      if (raw.trim() === '') return;
      if (!this.parametroDisponible(codigo)) {
        parametroNoDisponible ??= codigo;
        return;
      }
      detalles.push({
        parametro_codigo: codigo,
        componente_codigo: componente,
        valor: Number(raw),
      });
    };

    add('TEMP', this.temperatura);
    add('FC', this.fc);
    add('FR', this.fr);
    add('SATO2', this.saturacion);
    add('PESO', this.peso);
    add('TALLA', this.talla);

    if (this.paSistolica || this.paDiastolica) {
      if (!this.paSistolica || !this.paDiastolica) {
        this.utilService.mostrar_alerta('Ingrese las presiones sistólica y diastólica.', 'warning');
        return;
      }
      add('PA', this.paSistolica, 'PAS');
      add('PA', this.paDiastolica, 'PAD');
    }

    if (parametroNoDisponible) {
      this.utilService.mostrar_alerta(
        `El parámetro clínico ${parametroNoDisponible} no está disponible.`,
        'warning',
      );
      return;
    }

    if (detalles.length === 0) {
      this.utilService.mostrar_alerta('Registre al menos un signo vital.', 'warning');
      return;
    }

    this.intentoGuardado = true;
    const editandoId = this.control_vital_id_editando();
    if (editandoId !== null) {
      this.actualizar.emit({
        control_vital_id: editandoId,
        detalles,
        observaciones: this.observaciones.trim() || null,
      });
    } else {
      this.registrar.emit({ detalles, observaciones: this.observaciones.trim() || null });
    }
  }

  formatearFecha(fechaHora: string): string {
    const fecha = new Date(fechaHora.replace(' ', 'T'));
    if (Number.isNaN(fecha.getTime())) return fechaHora;

    return fecha.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  formatearHora(fechaHora: string): string {
    const fecha = new Date(fechaHora.replace(' ', 'T'));
    if (Number.isNaN(fecha.getTime())) return fechaHora;

    return fecha.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  private parametroDisponible(codigo: string): boolean {
    return this.parametrosClinicos().some((parametro) => parametro.codigo === codigo);
  }

  private precargar_antropometria_previa(): void {
    const lista = this.historial();
    if (!lista || lista.length === 0) return;

    const controlTriaje = lista.find((c) => c.origen_codigo === 'TRI') ?? lista[0];

    if (!controlTriaje?.detalles) return;

    const pesoPrevio = this.valor(controlTriaje.detalles, 'PESO');
    const tallaPrevia = this.valor(controlTriaje.detalles, 'TALLA');

    if (pesoPrevio !== null && pesoPrevio !== undefined) {
      this.peso = String(pesoPrevio);
    }
    if (tallaPrevia !== null && tallaPrevia !== undefined) {
      this.talla = String(tallaPrevia);
    }
  }

  private limpiar(): void {
    this.control_vital_id_editando.set(null);
    this.temperatura = '';
    this.paSistolica = '';
    this.paDiastolica = '';
    this.saturacion = '';
    this.fc = '';
    this.fr = '';
    this.peso = '';
    this.talla = '';
    this.observaciones = '';
  }
}
