import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ButtonComponent } from '../../../../../../components/button/button.component';
import { DocumentoVisorService } from '../../../../../../services/documento-visor.service';
import { BadgeComponent } from '../../../../../../components/badge/badge.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../../components/select/select.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import { TableCellContext, TableColumn } from '../../../../../../interfaces/util.interface';

import {
  DetalleAtencionResponse,
  Diagnostico,
  PrioridadOrdenMedica,
} from '../../../../../../interfaces/emergencia/triaje.interface';
import {
  OrdenHistorialLaboratorio,
  OrdenLaboratorio,
  ServicioLaboratorio,
} from '../../../../../../interfaces/laboratorio/laboratorio.interface';
import { LaboratorioService } from '../../../../../../services/laboratorio/laboratorio.service';
import { UtilService } from '../../../../../../services/util.service';

export interface GuardarLaboratorioPayload {
  prioridad_id: number;
  diagnostico_id: number;
  servicios: string[];
}

@Component({
  selector: 'app-tab-laboratorio',
  standalone: true,
  imports: [CommonModule, ButtonComponent, BadgeComponent, TableComponent, SelectComponent],
  templateUrl: './tab-laboratorio.component.html',
  styleUrl: '../medical-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabLaboratorioComponent {
  private readonly laboratorioService = inject(LaboratorioService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly utilService = inject(UtilService);
  private readonly documentoVisor = inject(DocumentoVisorService);
  private readonly orden_impresion = viewChild<ElementRef<HTMLElement>>('orden_impresion');

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly ordenes_laboratorio = input<readonly OrdenLaboratorio[]>([]);
  readonly catalogo_laboratorio = input<readonly ServicioLaboratorio[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly soloModal = input(false);
  readonly cargando_laboratorio = input(false);
  readonly guardando_laboratorio = input(false);
  readonly historial_laboratorio = input<readonly OrdenHistorialLaboratorio[]>([]);
  readonly cargando_historial_laboratorio = input(false);

  readonly guardarLaboratorio = output<GuardarLaboratorioPayload>();
  readonly eliminarLaboratorio = output<number>();
  readonly cargarHistorialLaboratorio = output<void>();

  private readonly estadoTpl =
    viewChild<TemplateRef<TableCellContext<OrdenLaboratorio>>>('estadoTpl');
  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<OrdenLaboratorio>>>('accionesTpl');

  readonly plantillasCelda = computed<
    Record<string, TemplateRef<TableCellContext<OrdenLaboratorio>>>
  >(() => {
    const plantillas: Record<string, TemplateRef<TableCellContext<OrdenLaboratorio>>> = {};
    const estado = this.estadoTpl();
    const acciones = this.accionesTpl();
    if (estado) plantillas['estado'] = estado;
    if (acciones) plantillas['acciones'] = acciones;
    return plantillas;
  });

  readonly columnasOrdenes: TableColumn<OrdenLaboratorio>[] = [
    {
      key: 'fecha_hora_orden',
      label: 'FECHA SOLICITUD',
      formatter: (_val, fila) => fila.fecha_hora_orden || '-',
    },
    {
      key: 'area_nombre',
      label: 'ÁREA',
      formatter: (_val, fila) => fila.area_nombre || '-',
    },
    {
      key: 'servicio_nombre',
      label: 'EXAMEN',
      formatter: (_val, fila) => fila.servicio_nombre || fila.servicio_codigo || '-',
    },
    {
      key: 'prioridad_nombre',
      label: 'PRIORIDAD',
      formatter: (_val, fila) => fila.prioridad_nombre || '-',
    },
    {
      key: 'estado',
      label: 'ESTADO',
    },
    {
      key: 'acciones',
      label: 'ACCIONES',
      align: 'center',
    },
  ];

  readonly laboratorio_modal_abierto = signal(false);
  readonly laboratorio_area_activa = signal<string | null>(null);
  readonly laboratorio_filtro = signal('');
  readonly laboratorio_vista = signal<'solicitudes' | 'historial'>('solicitudes');
  readonly prioridad_laboratorio_id = signal<number | null>(null);
  readonly diagnostico_laboratorio_id = signal<number | null>(null);
  readonly servicios_laboratorio_seleccionados = signal<Set<string>>(new Set());

  readonly areas_laboratorio = computed(() => {
    const areas = new Map<
      string,
      { codigo: string; nombre: string; servicios: ServicioLaboratorio[] }
    >();

    for (const servicio of this.catalogo_laboratorio()) {
      const area = areas.get(servicio.area_codigo) ?? {
        codigo: servicio.area_codigo,
        nombre: servicio.area_nombre,
        servicios: [],
      };
      area.servicios.push(servicio);
      areas.set(servicio.area_codigo, area);
    }

    return Array.from(areas.values());
  });

  readonly servicios_laboratorio_filtrados = computed(() => {
    const filtro = this.laboratorio_filtro().trim().toLowerCase();
    return this.catalogo_laboratorio().filter((servicio) => {
      const perteneceAlArea =
        this.laboratorio_area_activa() === null ||
        servicio.area_codigo === this.laboratorio_area_activa();
      const coincide =
        !filtro ||
        servicio.codigo.toLowerCase().includes(filtro) ||
        servicio.nombre.toLowerCase().includes(filtro);
      return perteneceAlArea && coincide;
    });
  });

  readonly columnas_laboratorio = computed(() => {
    const servicios = this.servicios_laboratorio_filtrados();
    const mitad = Math.ceil(servicios.length / 2);
    return [servicios.slice(0, mitad), servicios.slice(mitad)];
  });

  readonly total_servicios_laboratorio = computed(() => this.catalogo_laboratorio().length);

  readonly areas_orden_laboratorio = computed(() => {
    const areas = new Map<string, { nombre: string; ordenes: OrdenLaboratorio[] }>();

    for (const orden of this.ordenes_laboratorio()) {
      const nombre = orden.area_nombre || 'Sin área';
      const area = areas.get(nombre) ?? { nombre, ordenes: [] };
      area.ordenes.push(orden);
      areas.set(nombre, area);
    }

    return Array.from(areas.values());
  });

  abrir_modal_laboratorio(): void {
    const preseleccionados = new Set(
      this.catalogo_laboratorio()
        .filter((servicio) => Number(servicio.en_uso) === 1)
        .map((servicio) => servicio.codigo),
    );
    this.servicios_laboratorio_seleccionados.set(preseleccionados);
    this.laboratorio_area_activa.set(null);
    this.laboratorio_filtro.set('');
    this.prioridad_laboratorio_id.set(this.obtener_prioridad_por_defecto());
    this.diagnostico_laboratorio_id.set(this.obtener_diagnostico_por_defecto());
    this.laboratorio_modal_abierto.set(true);
  }

  private obtener_prioridad_por_defecto(): number | null {
    const muy_urgente = this.prioridades_orden().find((prioridad) => prioridad.codigo === 'MUR');

    return muy_urgente?.prioridad_id ?? null;
  }

  private obtener_diagnostico_por_defecto(): number | null {
    const principal = this.diagnosticos().find((diagnostico) => diagnostico.clasificacion_codigo === 'PRI');

    return principal?.diagnostico_id ?? null;
  }

  cerrar_modal_laboratorio(): void {
    this.laboratorio_modal_abierto.set(false);
    this.prioridad_laboratorio_id.set(null);
    this.diagnostico_laboratorio_id.set(null);
  }

  seleccionar_area(area_codigo: string | null): void {
    this.laboratorio_area_activa.set(area_codigo);
    this.laboratorio_filtro.set('');
  }

  actualizar_filtro(event: Event): void {
    this.laboratorio_filtro.set((event.target as HTMLInputElement).value);
  }

  alternar_servicio(event: Event, codigo: string): void {
    const seleccionado = (event.target as HTMLInputElement).checked;
    const servicios = new Set(this.servicios_laboratorio_seleccionados());

    if (seleccionado) {
      servicios.add(codigo);
    } else {
      servicios.delete(codigo);
    }

    this.servicios_laboratorio_seleccionados.set(servicios);
  }

  readonly servicios_seleccionados_lista = computed(() => {
    const seleccionados = this.servicios_laboratorio_seleccionados();
    const catalogo = this.catalogo_laboratorio();
    const catalogoMap = new Map<string, ServicioLaboratorio>();
    for (const servicio of catalogo) {
      catalogoMap.set(servicio.codigo, servicio);
    }

    const resultado: Array<{
      codigo: string;
      nombre: string;
      area_codigo: string;
      area_nombre: string;
    }> = [];

    for (const codigo of seleccionados) {
      const servicio = catalogoMap.get(codigo);
      if (servicio) {
        resultado.push({
          codigo: servicio.codigo,
          nombre: servicio.nombre,
          area_codigo: servicio.area_codigo,
          area_nombre: servicio.area_nombre,
        });
      }
    }

    return resultado;
  });

  quitar_servicio_laboratorio(codigo: string): void {
    const servicios = new Set(this.servicios_laboratorio_seleccionados());
    servicios.delete(codigo);
    this.servicios_laboratorio_seleccionados.set(servicios);
  }

  limpiar_servicios_seleccionados(): void {
    this.servicios_laboratorio_seleccionados.set(new Set());
  }

  servicio_laboratorio_marcado(codigo: string): boolean {
    return this.servicios_laboratorio_seleccionados().has(codigo);
  }

  indice_laboratorio(columna: number, indice: number): number {
    return columna === 0 ? indice : this.columnas_laboratorio()[0].length + indice;
  }

  seleccionar_vista_laboratorio(vista: 'solicitudes' | 'historial'): void {
    this.laboratorio_vista.set(vista);

    if (vista === 'historial') this.cargarHistorialLaboratorio.emit();
  }

  readonly prioridadesOptions = computed<SelectOption[]>(() => {
    return this.prioridades_orden().map((p) => ({
        value: p.prioridad_id,
        label: p.nombre,
        tone: this.utilService.color_alerta(p.color) ?? 'secondary',
      }));
  });

  readonly diagnosticosOptions = computed<SelectOption[]>(() => {
    return this.diagnosticos().map((d) => ({
      value: d.diagnostico_id,
      label: d.clasificacion_nombre
        ? `${d.clasificacion_nombre} · ${d.codigo} - ${d.descripcion}`
        : `${d.codigo} - ${d.descripcion}`,
    }));
  });

  actualizar_prioridad(value: SelectValue): void {
    this.prioridad_laboratorio_id.set(value ? Number(value) : null);
  }

  actualizar_diagnostico(value: SelectValue): void {
    this.diagnostico_laboratorio_id.set(value ? Number(value) : null);
  }

  guardar(): void {
    const servicios = this.servicios_laboratorio_seleccionados();
    const prioridad_id = this.prioridad_laboratorio_id();
    const diagnostico_id = this.diagnostico_laboratorio_id();

    if (servicios.size === 0 || prioridad_id === null || diagnostico_id === null) {
      return;
    }

    this.guardarLaboratorio.emit({
      prioridad_id,
      diagnostico_id,
      servicios: Array.from(servicios),
    });
  }

  imprimir_orden(): void {
    const atencionId = this.detalle()?.atencion_id;
    if (!atencionId) {
      this.utilService.mostrar_alerta(
        'No se identificó la atención médica para generar el PDF.',
        'warning',
      );
      return;
    }

    this.laboratorioService.descargar_reporte_pdf(atencionId, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (archivo: Blob) => {
        this.documentoVisor.abrir(archivo, `orden_laboratorio_${atencionId}.pdf`);
      },
      error: (error: { message?: string }) => {
        this.utilService.mostrar_error(
          error.message ?? 'No se pudo generar el PDF de la orden de laboratorio.',
        );
      },
    });
  }

  estado_badge_class(estado: string | null | undefined): string {
    return this.utilService.situacion_examen_badge_class(estado ?? '');
  }

  private imprimir_elemento(elemento: HTMLElement, titulo: string): void {
    const ventana = window.open('', '_blank', 'height=850,width=700');
    if (!ventana) {
      this.utilService.mostrar_alerta(
        'Permita las ventanas emergentes para imprimir la orden.',
        'warning',
      );
      return;
    }

    const estilos = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((item) => item.outerHTML)
      .join('');
    let impresion_iniciada = false;
    const imprimir = (): void => {
      if (impresion_iniciada) return;

      impresion_iniciada = true;
      ventana.focus();
      ventana.print();
    };
    ventana.addEventListener('load', imprimir, { once: true });
    ventana.document.write(
      `<!doctype html><html><head><base href="${document.baseURI}"><title>${titulo}</title>${estilos}<style>@page{size:A5 portrait;margin:10mm}body{margin:0;padding:1rem}.laboratory-print-area{display:block!important}table{width:100%;border-collapse:collapse}th,td{border:1px solid #adb5bd;padding:4px 6px;font-size:12px;text-align:left}h4,h5{margin:0 0 6px}</style></head><body>${elemento.outerHTML}</body></html>`,
    );
    ventana.document.close();
    if (ventana.document.readyState === 'complete') {
      ventana.setTimeout(imprimir);
    }
  }
}
