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
import { CardGeneralComponent } from '../../../../../../components/card-general/card-general.component';
import { EmergencyPatientCardComponent } from '../../emergency-patient-card/emergency-patient-card.component';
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
  programacion_personal_id: number | null;
  que_solicita: string;
  observaciones: string;
  modalidad_atencion: string;
  lugar_evaluacion: string;
  solicita_examen: string;
}

@Component({
  selector: 'app-tab-interconsulta',
  standalone: true,
  imports: [
    CommonModule,
    ButtonComponent,
    BadgeComponent,
    ModalComponent,
    CardGeneralComponent,
    EmergencyPatientCardComponent,
    TableComponent,
    SelectComponent,
    InputTextComponent,
  ],
  templateUrl: './tab-interconsulta.component.html',
  styleUrls: ['../medical-tabs.component.scss', './tab-interconsulta.component.scss'],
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
  private readonly modalConfirmacionInterconsulta = viewChild<ModalComponent>('modalConfirmacionInterconsulta');
  private readonly modalDetalleInterconsulta = viewChild<ModalComponent>('modalDetalleInterconsulta');
  readonly detalleSeleccionado = signal<OrdenInterconsulta | null>(null);
  private readonly nroSolicitudTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('nroSolicitudTpl');
  private readonly especialidadTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('especialidadTpl');
  private readonly prioridadTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('prioridadTpl');
  private readonly estadoTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('estadoTpl');
  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<OrdenInterconsulta>>>('accionesTpl');

  readonly plantillasCelda = computed<
    Record<string, TemplateRef<TableCellContext<OrdenInterconsulta>>>
  >(() => {
    const plantillas: Record<string, TemplateRef<TableCellContext<OrdenInterconsulta>>> = {};
    const nro = this.nroSolicitudTpl();
    const esp = this.especialidadTpl();
    const pri = this.prioridadTpl();
    const est = this.estadoTpl();
    const acc = this.accionesTpl();
    if (nro) plantillas['interconsulta_id'] = nro;
    if (esp) plantillas['especialidad'] = esp;
    if (pri) plantillas['prioridad_nombre'] = pri;
    if (est) plantillas['estado'] = est;
    if (acc) plantillas['acciones'] = acc;
    return plantillas;
  });

  readonly columnasOrdenes: TableColumn<OrdenInterconsulta>[] = [
    {
      key: 'interconsulta_id',
      label: 'N° Solicitud',
      formatter: (_val, fila) => {
        const id = fila.interconsulta_id ?? fila.orden_id;
        return id ? `INT-${String(id).padStart(6, '0')}` : '-';
      },
    },
    {
      key: 'fecha_hora_orden',
      label: 'Fecha Solicitud',
      formatter: (_val, fila) => {
        if (!fila.fecha_hora_orden) return '-';
        const fecha = new Date(fila.fecha_hora_orden.replace(' ', 'T'));
        return Number.isNaN(fecha.getTime())
          ? fila.fecha_hora_orden
          : fecha
              .toLocaleString('es-PE', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              })
              .replace(/([ap])\.\s*m\./gi, '$1.m.');
      },
    },
    {
      key: 'especialidad_nombre',
      label: 'Especialidad',
      formatter: (_val, fila) => fila.especialidad_nombre || '-',
    },
    {
      key: 'diagnostico',
      label: 'Dx. Relacionado',
      formatter: (_val, fila) => {
        const clasif = (fila as { diagnostico_clasif?: string | null }).diagnostico_clasif;
        const prefijo = clasif ? `(${clasif}) ` : '';
        return fila.diagnostico_codigo
          ? `${prefijo}${fila.diagnostico_codigo} - ${fila.diagnostico_nombre}`
          : `${prefijo}${fila.diagnostico_nombre || '-'}`;
      },
    },
    {
      key: 'prioridad_nombre',
      label: 'Prioridad',
      formatter: (_val, fila) => fila.prioridad_nombre || fila.prioridad_codigo || '-',
    },
    {
      key: 'estado',
      label: 'Estado',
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

  readonly modalidades_atencion = [
    { id: 1, nombre: 'Inmediata' },
    { id: 2, nombre: 'Previa Cita / Programada' },
  ] as const;

  readonly lugares_evaluacion = [
    { id: 1, nombre: 'Hospitalización Piso' },
    { id: 2, nombre: 'En Consultorio' },
    { id: 3, nombre: 'Sala Observación' },
  ] as const;

  readonly modalidadesAtencionOptions = this.modalidades_atencion.map((m) => ({
    value: m.nombre,
    label: m.nombre,
  }));

  readonly lugaresEvaluacionOptions = this.lugares_evaluacion.map((l) => ({
    value: l.nombre,
    label: l.nombre,
  }));

  actualizar_modalidad_atencion(valor: unknown): void {
    this.modalidad_atencion_seleccionada.set(valor ? String(valor) : 'Inmediata');
  }

  actualizar_lugar_evaluacion(valor: unknown): void {
    this.lugar_evaluacion_seleccionado.set(valor ? String(valor) : 'En Consultorio');
  }

  readonly solicita_seleccionado = signal<string>('Especialidad');
  readonly clase_seleccionada = signal<string>('Urgente');
  readonly modalidad_atencion_seleccionada = signal<string>('Inmediata');
  readonly lugar_evaluacion_seleccionado = signal<string>('En Consultorio');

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
    return this.especialidades_interconsulta();
  });

  readonly especialidades_filtradas = computed(() => {
    const areaId = this.area_interconsulta_id();
    const upssId = this.upss_id();
    if (areaId === null) {
      return [];
    }

    const paciente = this.detalle()?.paciente;
    const esNn = Boolean(paciente?.es_nn);
    const edad = paciente?.edad !== null && paciente?.edad !== undefined ? Number(paciente.edad) : null;
    const sexo = (paciente?.sexo_codigo ?? '').toUpperCase().trim();
    const sexoValido = sexo === 'M' || sexo === 'F' || sexo.startsWith('MASC') || sexo.startsWith('FEM');

    const esUpssConValidacionClinica = upssId === 1 || upssId === 3;
    if (esUpssConValidacionClinica && !esNn && (edad === null || Number.isNaN(edad) || edad < 0 || !sexoValido)) {
      return [];
    }

    return this.especialidades_admisibles().filter((esp) => {
      const espTyped = esp as {
        id_upss?: number | string | null;
        requiere_pediatria?: boolean;
        sexo_permitido?: string | null;
      };
      const coincideUpss = upssId === null || espTyped.id_upss === undefined || espTyped.id_upss === null || Number(espTyped.id_upss) === upssId;
      if (esp.area_id !== areaId || !coincideUpss) {
        return false;
      }

      if (esUpssConValidacionClinica && !esNn) {
        if (espTyped.requiere_pediatria && edad !== null && edad >= 12) {
          return false;
        }
        const esFemenino = sexo === 'F' || sexo.startsWith('FEM');
        if (espTyped.sexo_permitido === 'F' && !esFemenino) {
          return false;
        }
      }

      return true;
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

  readonly resumen_preview = computed(() => {
    const upss = this.upssOptions.find((o) => o.value === this.upss_id());
    const esp = this.especialidadesOptions().find((o) => o.value === this.especialidad_interconsulta_id());
    const area = this.areasOptions().find((o) => o.value === this.area_interconsulta_id());
    const med = this.personalOptions().find((o) => o.value === this.programacion_personal_interconsulta_id());
    const dx = this.diagnosticosOptions().find((o) => o.value === this.diagnostico_interconsulta_id());
    const prio = this.prioridades_orden().find((p) => p.prioridad_id === this.prioridad_interconsulta_id());

    const d = this.detalle();
    const origen = [
      d?.triaje_upss_nombre || '-',
      d?.triaje_area_nombre || '-',
      d?.triaje_especialidad_nombre || '-',
    ].join(' -> ');

    return {
      origen,
      upss: upss?.label ?? '-',
      especialidad: esp?.label ?? '-',
      area: area?.label ?? '-',
      medico: med?.label ?? '-',
      diagnostico: dx?.label ?? '-',
      solicita_examen: this.solicita_seleccionado(),
      que_solicita: this.que_solicita_interconsulta().trim() || '-',
      prioridad: prio?.nombre ?? '-',
      modalidad_atencion: this.modalidad_atencion_seleccionada(),
      lugar_evaluacion: this.lugar_evaluacion_seleccionado(),
      observaciones: this.observaciones_interconsulta().trim() || 'Sin observaciones',
    };
  });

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
      !que_solicita
    ) {
      return;
    }

    this.modalConfirmacionInterconsulta()?.open();
  }

  cerrar_confirmacion_interconsulta(): void {
    this.modalConfirmacionInterconsulta()?.close();
  }

  confirmar_guardar_interconsulta(): void {
    let prioridad_id = this.prioridad_interconsulta_id();
    if (prioridad_id === null) {
      const prioridades = this.prioridades_orden();
      prioridad_id = prioridades[0]?.prioridad_id ?? 1;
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
      modalidad_atencion: this.modalidad_atencion_seleccionada(),
      lugar_evaluacion: this.lugar_evaluacion_seleccionado(),
      solicita_examen: this.solicita_seleccionado(),
    });

    this.cerrar_confirmacion_interconsulta();
    this.cerrar_modal_interconsulta();
  }

  ver_detalle_interconsulta(fila: OrdenInterconsulta): void {
    this.detalleSeleccionado.set(fila);
    this.modalDetalleInterconsulta()?.open();
  }

  cerrar_detalle_interconsulta(): void {
    this.modalDetalleInterconsulta()?.close();
  }

  prioridad_badge_class(nombre?: string | null): string {
    const texto = (nombre ?? '').toLowerCase();
    if (texto.includes('muy urgente')) return 'bg-danger-subtle text-danger';
    if (texto.includes('urgente')) return 'bg-warning-subtle text-warning';
    if (texto.includes('prioritaria')) return 'bg-primary-subtle text-primary';
    if (texto.includes('programada')) return 'bg-success-subtle text-success';
    return 'bg-secondary-subtle text-secondary';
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
    this.modalidad_atencion_seleccionada.set('Inmediata');
    this.lugar_evaluacion_seleccionado.set('En Consultorio');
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
