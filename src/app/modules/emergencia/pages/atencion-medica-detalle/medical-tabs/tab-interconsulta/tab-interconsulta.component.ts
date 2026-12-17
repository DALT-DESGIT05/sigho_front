import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import { TableCellContext, TableColumn } from '../../../../../../interfaces/util.interface';
import {
  AreaInterconsulta,
  DetalleAtencionResponse,
  Diagnostico,
  EspecialidadInterconsulta,
  OrdenInterconsulta,
  PersonalInterconsulta,
  PrioridadOrdenMedica,
} from '../../../../../../interfaces/emergencia/triaje.interface';
import { InterconsultaService } from '../../../../../../services/emergencia/interconsulta.service';
import { UtilService } from '../../../../../../services/util.service';
import { formatear_nombre_medico } from '../../../../utils/nombre-medico.util';

export interface GuardarInterconsultaPayload {
  prioridad_id: number;
  diagnostico_id: number;
  especialidad_id: number;
  area_id: number;
  programacion_personal_id: number;
  que_solicita: string;
  observaciones: string;
}

@Component({
  selector: 'app-tab-interconsulta',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    BadgeComponent,
    ModalComponent,
    TableComponent,
    SelectComponent,
    InputTextComponent,
  ],
  templateUrl: './tab-interconsulta.component.html',
  styleUrl: '../medical-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabInterconsultaComponent {
  private readonly interconsultaService = inject(InterconsultaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly utilService = inject(UtilService);
  private readonly documentoVisor = inject(DocumentoVisorService);

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly ordenes_interconsulta = input<readonly OrdenInterconsulta[]>([]);
  readonly areas_interconsulta = input<readonly AreaInterconsulta[]>([]);
  readonly especialidades_interconsulta = input<readonly EspecialidadInterconsulta[]>([]);
  readonly personal_interconsulta = input<readonly PersonalInterconsulta[]>([]);
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly prioridades_orden = input<readonly PrioridadOrdenMedica[]>([]);
  readonly cargando_interconsultas = input(false);
  readonly guardando_interconsulta = input(false);

  readonly guardarInterconsulta = output<GuardarInterconsultaPayload>();
  readonly eliminarInterconsulta = output<number>();

  private readonly modalInterconsulta = viewChild<ModalComponent>('modalInterconsulta');
  private readonly especialidadTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('especialidadTpl');
  private readonly estadoTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('estadoTpl');
  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('accionesTpl');

  readonly plantillasCelda = computed<
    Record<string, TemplateRef<TableCellContext<OrdenInterconsulta>>>
  >(() => {
    const plantillas: Record<string, TemplateRef<TableCellContext<OrdenInterconsulta>>> = {};
    const esp = this.especialidadTpl();
    const est = this.estadoTpl();
    const acc = this.accionesTpl();
    if (esp) plantillas['especialidad'] = esp;
    if (est) plantillas['estado'] = est;
    if (acc) plantillas['acciones'] = acc;
    return plantillas;
  });

  readonly columnasOrdenes: TableColumn<OrdenInterconsulta>[] = [
    {
      key: 'prioridad_nombre',
      label: 'Clase',
      formatter: (_val, fila) => fila.prioridad_nombre || fila.prioridad_codigo || '-',
    },
    {
      key: 'area_nombre',
      label: 'Área',
      formatter: (_val, fila) => fila.area_nombre || '-',
    },
    {
      key: 'especialidad',
      label: 'Especialidad / Médico',
    },
    {
      key: 'diagnostico',
      label: 'Dx Relacionado',
      formatter: (_val, fila) => {
        const clasif = (fila as { diagnostico_clasif?: string | null }).diagnostico_clasif;
        const prefijo = clasif ? `(${clasif}) ` : '';
        return fila.diagnostico_codigo
          ? `${prefijo}${fila.diagnostico_codigo} - ${fila.diagnostico_nombre}`
          : `${prefijo}${fila.diagnostico_nombre || '-'}`;
      },
    },
    {
      key: 'que_solicita',
      label: 'Qué se Solicita',
      formatter: (_val, fila) => fila.que_solicita || '-',
    },
    {
      key: 'estado',
      label: 'Estado',
    },
    {
      key: 'fecha_hora_orden',
      label: 'Fecha',
      formatter: (_val, fila) => fila.fecha_hora_orden || '-',
    },
    {
      key: 'acciones',
      label: 'Acciones',
      align: 'center',
    },
  ];

  readonly prioridad_interconsulta_id = signal<number | null>(null);
  readonly diagnostico_interconsulta_id = signal<number | null>(null);
  readonly especialidad_interconsulta_id = signal<number | null>(null);
  readonly area_interconsulta_id = signal<number | null>(null);
  readonly programacion_personal_interconsulta_id = signal<number | null>(null);
  readonly que_solicita_interconsulta = signal('');
  readonly observaciones_interconsulta = signal('');

  readonly solicitas = [
    { id: 1, nombre: 'Especialidad' },
    { id: 2, nombre: 'Diagnóstico' },
    { id: 3, nombre: 'Recomendaciones' },
  ];

  readonly clases = [
    { id: 1, nombre: 'Urgente' },
    { id: 2, nombre: 'Previa Cita' },
    { id: 3, nombre: 'En Cama' },
    { id: 4, nombre: 'En Consultorio' },
  ];

  readonly solicita_seleccionado = signal<string>('Especialidad');
  readonly clase_seleccionada = signal<string>('Urgente');

  seleccionar_solicita(nombre: string): void {
    this.solicita_seleccionado.set(nombre);
  }

  seleccionar_clase(nombre: string): void {
    this.clase_seleccionada.set(nombre);
    const prioridades = this.prioridades_orden();
    if (nombre === 'Urgente') {
      const urg = prioridades.find(
        (p) => p.codigo === 'URG' || p.nombre?.toLowerCase().includes('urgente'),
      );
      if (urg) this.prioridad_interconsulta_id.set(urg.prioridad_id);
    } else {
      const normal = prioridades.find(
        (p) =>
          p.codigo === 'NOR' ||
          p.nombre?.toLowerCase().includes('normal') ||
          p.nombre?.toLowerCase().includes('programad'),
      );
      if (normal) this.prioridad_interconsulta_id.set(normal.prioridad_id);
    }
  }

  readonly especialidades_admisibles = computed(() => {
    const todas = this.especialidades_interconsulta();
    const paciente = this.detalle().paciente;
    const sexo = (paciente?.sexo_codigo || '').toUpperCase();
    const edad = paciente?.edad ?? null;

    const ESPEC_GINECO_OBSTETRICIA = [12, 79, 77];
    const ESPEC_PEDIATRICAS = [21, 66, 68, 65, 76, 80, 25, 34];
    const ESPEC_GERIATRICAS = [30, 27, 28, 29, 58, 59];
    const ESPEC_NEONATOLOGIA = [51];

    return todas.filter((esp) => {
      if (sexo === 'M' && ESPEC_GINECO_OBSTETRICIA.includes(esp.especialidad_id)) {
        return false;
      }

      if (edad !== null && edad !== undefined) {
        if (edad >= 18 && ESPEC_PEDIATRICAS.includes(esp.especialidad_id)) {
          return false;
        }

        if (edad < 60 && ESPEC_GERIATRICAS.includes(esp.especialidad_id)) {
          return false;
        }

        if (edad > 0 && ESPEC_NEONATOLOGIA.includes(esp.especialidad_id)) {
          return false;
        }
      }

      return true;
    });
  });

  readonly especialidades_filtradas = computed(() => {
    const areaId = this.area_interconsulta_id();
    const upssId = this.upss_id();
    if (areaId === null) {
      return [];
    }
    return this.especialidades_admisibles().filter((esp) => {
      const espUpss = (esp as { id_upss?: number | string | null }).id_upss;
      const coincideUpss = upssId === null || espUpss === undefined || espUpss === null || Number(espUpss) === upssId;
      return esp.area_id === areaId && coincideUpss;
    });
  });

  readonly personal_interconsulta_filtrado = computed(() => {
    const especialidadId = this.especialidad_interconsulta_id();
    if (especialidadId === null) {
      return [];
    }
    return this.personal_interconsulta().filter(
      (personal) => personal.especialidad_id === especialidadId,
    );
  });

  readonly areas_filtradas = computed(() => {
    const admisibles = this.especialidades_admisibles();
    return this.areas_interconsulta().filter((a) =>
      admisibles.some((esp) => esp.area_id === a.area_id),
    );
  });

  readonly upss_id = signal<number | null>(null);
  readonly formatear_nombre_medico = formatear_nombre_medico;
  readonly upssOptions: SelectOption[] = [
    { value: 1, label: 'Emergencia' },
    { value: 3, label: 'Consulta Externa' },
  ];

  readonly areasOptions = computed<SelectOption[]>(() => {
    return this.areas_filtradas()
      .filter((a) => a.area_id === 8 || a.nombre.toLowerCase().includes('consultorios'))
      .map((a) => ({
        value: a.area_id,
        label: a.nombre,
      }));
  });

  readonly especialidadesOptions = computed<SelectOption[]>(() => {
    return this.especialidades_filtradas().map((e) => ({
      value: e.especialidad_id,
      label: e.nombre,
    }));
  });

  readonly personalOptions = computed<SelectOption[]>(() => {
    return this.personal_interconsulta_filtrado().map((p) => ({
      value: p.programacion_personal_id,
      label: `${formatear_nombre_medico(p.nombre_completo)} · ${p.turno}`,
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

  actualizar_upss(value: SelectValue): void {
    const id = value ? Number(value) : null;
    this.upss_id.set(id);
    const consultorios = this.areas_filtradas().find(
      (a) => a.area_id === 8 || a.nombre.toLowerCase().includes('consultorios'),
    );
    this.area_interconsulta_id.set(id !== null ? (consultorios?.area_id ?? 8) : null);
    this.especialidad_interconsulta_id.set(null);
    this.programacion_personal_interconsulta_id.set(null);
  }

  actualizar_area(value: SelectValue): void {
    this.area_interconsulta_id.set(value ? Number(value) : null);
    this.especialidad_interconsulta_id.set(null);
    this.programacion_personal_interconsulta_id.set(null);
  }

  actualizar_especialidad(value: SelectValue): void {
    this.especialidad_interconsulta_id.set(value ? Number(value) : null);
    this.programacion_personal_interconsulta_id.set(null);
  }

  actualizar_personal(value: SelectValue): void {
    this.programacion_personal_interconsulta_id.set(value ? Number(value) : null);
  }

  actualizar_diagnostico(value: SelectValue): void {
    this.diagnostico_interconsulta_id.set(value ? Number(value) : null);
  }

  actualizar_que_solicita(value: string | number | null | undefined): void {
    this.que_solicita_interconsulta.set(value != null ? String(value) : '');
  }

  actualizar_observaciones(value: string | number | null | undefined): void {
    this.observaciones_interconsulta.set(value != null ? String(value) : '');
  }

  guardar(): void {
    let prioridad_id = this.prioridad_interconsulta_id();
    if (prioridad_id === null) {
      const prioridades = this.prioridades_orden();
      if (this.clase_seleccionada() === 'Urgente') {
        const urg = prioridades.find(
          (p) => p.codigo === 'URG' || p.nombre?.toLowerCase().includes('urgente'),
        );
        prioridad_id = urg?.prioridad_id ?? prioridades[0]?.prioridad_id ?? 1;
      } else {
        const nor = prioridades.find(
          (p) =>
            p.codigo === 'NOR' ||
            p.nombre?.toLowerCase().includes('normal') ||
            p.nombre?.toLowerCase().includes('programad'),
        );
        prioridad_id = nor?.prioridad_id ?? prioridades[0]?.prioridad_id ?? 1;
      }
    }

    const diagnostico_id = this.diagnostico_interconsulta_id();
    const especialidad_id = this.especialidad_interconsulta_id();
    const area_id = this.area_interconsulta_id();
    const programacion_personal_id = this.programacion_personal_interconsulta_id();
    const que_solicita = this.que_solicita_interconsulta().trim();
    const observaciones = this.observaciones_interconsulta().trim();

    if (
      prioridad_id === null ||
      diagnostico_id === null ||
      especialidad_id === null ||
      area_id === null ||
      programacion_personal_id === null ||
      !que_solicita
    ) {
      return;
    }

    this.guardarInterconsulta.emit({
      prioridad_id,
      diagnostico_id,
      especialidad_id,
      area_id,
      programacion_personal_id,
      que_solicita,
      observaciones,
    });

    this.cerrar_modal_interconsulta();
  }

  abrir_modal_interconsulta(): void {
    this.limpiar();
    this.diagnostico_interconsulta_id.set(this.obtener_diagnostico_por_defecto());
    this.modalInterconsulta()?.open();
  }

  private obtener_diagnostico_por_defecto(): number | null {
    const principal = this.diagnosticos().find((diagnostico) => diagnostico.clasificacion_codigo === 'PRI');

    return principal?.diagnostico_id ?? null;
  }

  cerrar_modal_interconsulta(): void {
    this.modalInterconsulta()?.close();
  }

  limpiar(): void {
    this.solicita_seleccionado.set('Especialidad');
    this.clase_seleccionada.set('Urgente');
    this.prioridad_interconsulta_id.set(null);
    this.diagnostico_interconsulta_id.set(null);
    this.especialidad_interconsulta_id.set(null);
    this.area_interconsulta_id.set(null);
    this.programacion_personal_interconsulta_id.set(null);
    this.que_solicita_interconsulta.set('');
    this.observaciones_interconsulta.set('');
  }

  imprimir_orden_interconsulta(interconsulta_id?: number | null): void {
    const atencionId = this.detalle()?.atencion_id;
    if (!atencionId) {
      this.utilService.mostrar_alerta(
        'No se identificó la atención médica para generar el PDF.',
        'warning',
      );
      return;
    }

    this.interconsultaService.descargar_reporte_pdf(atencionId, interconsulta_id, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (archivo: Blob) => {
        this.documentoVisor.abrir(archivo, `orden_interconsulta_${atencionId}.pdf`);
      },
      error: () => {
        this.utilService.mostrar_error('No se pudo generar la orden de interconsulta.');
      },
    });
  }

  estado_badge_class(estado: string | null | undefined): string {
    return this.utilService.situacion_examen_badge_class(estado ?? '');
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
