import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Observable, map } from 'rxjs';
import { AutoCompleteComponent } from '../../../../../../components/auto-complete/auto-complete.component';
import { BadgeComponent } from '../../../../../../components/badge/badge.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../../components/label/label.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../../components/select/select.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { TableCellContext, TableColumn } from '../../../../../../interfaces/util.interface';
import {
  Diagnostico,
  DiagnosticoCatalogo,
  TipoDiagnostico,
} from '../../../../../../interfaces/emergencia/triaje.interface';
import { DiagnosticoService } from '../../../../../../services/emergencia/diagnostico.service';
import { UtilService } from '../../../../../../services/util.service';

export interface DiagnosticoItemPayload {
  cie10_id: number;
  tipo_id: number;
  clasificacion_id: number;
  observacion: string;
}

interface DiagnosticoTemporalItem {
  cie10_id: number;
  codigo: string;
  descripcion: string;
  tipo_id: number;
  tipo_nombre: string;
  clasificacion_id: number;
  clasificacion_nombre: string;
  observacion: string;
}

@Component({
  selector: 'app-tab-diagnosticos',
  standalone: true,
  imports: [
    CommonModule,
    ModalComponent,
    BadgeComponent,
    ButtonComponent,
    LabelComponent,
    AutoCompleteComponent,
    TableComponent,
    SelectComponent,
    TextAreaComponent,
  ],
  templateUrl: './tab-diagnosticos.component.html',
  styleUrl: '../medical-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabDiagnosticosComponent {
  private readonly diagnosticoService = inject(DiagnosticoService);
  private readonly utilService = inject(UtilService);

  situacion_badge_class(situacion: string | null | undefined): string {
    return this.utilService.situacion_badge_class(situacion ?? '');
  }

  readonly modal = viewChild<ModalComponent>('modal');

  diagnosticos = input<readonly Diagnostico[]>([]);
  tipos_diagnostico = input<readonly TipoDiagnostico[]>([]);
  clasificaciones_diagnostico = input<readonly TipoDiagnostico[]>([]);
  habilitado = input<boolean>(false);
  cargando = input<boolean>(false);
  guardando = input<boolean>(false);
  soloModal = input<boolean>(false);

  eliminar = output<number>();
  guardarDiagnosticos = output<DiagnosticoItemPayload[]>();
  actualizarDiagnostico = output<{
    diagnostico_id: number;
    cie10_id: number;
    tipo_id: number;
    clasificacion_id: number | null;
    observacion: string;
    situ_dx?: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
    cie10_mod_id?: number | null;
  }>();

  readonly diagnostico_editando = signal<Diagnostico | null>(null);

  readonly tiposDiagnosticoOptions = computed<SelectOption[]>(() => {
    return this.tipos_diagnostico().map((tipo) => ({
      value: tipo.tipo_id,
      label: tipo.nombre,
    }));
  });

  readonly clasificacionesDiagnosticoOptions = computed<SelectOption[]>(() => {
    return this.clasificaciones_diagnostico().map((clasificacion) => ({
      value: clasificacion.tipo_id,
      label: clasificacion.nombre,
    }));
  });

  readonly modoReevaluacion = input(false);
  readonly menuAbiertoId = signal<number | null>(null);

  @HostListener('document:click')
  onDocumentClick(): void {
    this.cerrarMenu();
  }

  toggleMenu(diagnostico_id: number, event: Event): void {
    event.stopPropagation();
    this.menuAbiertoId.update((actual) => (actual === diagnostico_id ? null : diagnostico_id));
  }

  cerrarMenu(): void {
    this.menuAbiertoId.set(null);
  }
  readonly cambiarSituacion = output<{
    fila: Diagnostico;
    situ_dx: 'PERSISTE' | 'RESUELTO' | 'DESCARTADO' | 'MODIFICADO';
  }>();

  private readonly situacionTpl =
    viewChild<TemplateRef<TableCellContext<Diagnostico>>>('situacionTpl');
  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<Diagnostico>>>('accionesTpl');
  private readonly accionesTempTpl =
    viewChild<TemplateRef<TableCellContext<DiagnosticoTemporalItem>>>('accionesTempTpl');

  readonly plantillasCelda = computed<Record<string, TemplateRef<TableCellContext<Diagnostico>>>>(
    () => {
      const plantillas: Record<string, TemplateRef<TableCellContext<Diagnostico>>> = {};
      const sit = this.situacionTpl();
      if (sit) plantillas['situ_dx'] = sit;
      const acc = this.accionesTpl();
      if (acc) plantillas['acciones'] = acc;
      return plantillas;
    },
  );

  readonly plantillasTempCelda = computed<
    Record<string, TemplateRef<TableCellContext<DiagnosticoTemporalItem>>>
  >(() => {
    const plantillas: Record<string, TemplateRef<TableCellContext<DiagnosticoTemporalItem>>> = {};
    const acc = this.accionesTempTpl();
    if (acc) plantillas['acciones'] = acc;
    return plantillas;
  });

  private crearColumnasDiagnostico<
    T extends {
      codigo?: string | null;
      descripcion?: string | null;
      tipo_nombre?: string | null;
      clasificacion_nombre?: string | null;
      observacion?: string | null;
    },
  >(): TableColumn<T>[] {
    return [
      { key: 'codigo', label: 'CIE-10', formatter: (_val, fila) => fila.codigo || '-' },
      { key: 'descripcion', label: 'Diagnóstico', formatter: (_val, fila) => fila.descripcion || '-' },
      { key: 'tipo_nombre', label: 'Tipo', formatter: (_val, fila) => fila.tipo_nombre || '-' },
      {
        key: 'clasificacion_nombre',
        label: 'Clasificación',
        formatter: (_val, fila) => fila.clasificacion_nombre || '-',
      },
      { key: 'observacion', label: 'Descripción', formatter: (_val, fila) => fila.observacion || '-' },
      { key: 'acciones', label: 'Acciones', align: 'center' },
    ];
  }

  readonly columnasDiagnosticos = computed<TableColumn<Diagnostico>[]>(() => {
    const base = this.crearColumnasDiagnostico<Diagnostico>();
    if (!this.modoReevaluacion()) {
      return base;
    }

    const sinAcciones = base.slice(0, -1).filter((col) => col.key !== 'observacion');
    return [
      ...sinAcciones,
      { key: 'situ_dx', label: 'Situación', align: 'center' },
      base[base.length - 1],
    ];
  });
  readonly columnasTemporales: TableColumn<DiagnosticoTemporalItem>[] =
    this.crearColumnasDiagnostico();

  readonly diagnostico_seleccionado = signal<DiagnosticoCatalogo | null>(null);
  readonly tipo_diagnostico_id = signal<number | null>(null);
  readonly clasificacion_diagnostico_id = signal<number | null>(null);
  readonly observacion_diagnostico = signal<string>('');
  readonly diagnosticos_temporales = signal<DiagnosticoTemporalItem[]>([]);
  readonly formulario_valido = computed(
    () =>
      this.diagnostico_seleccionado() !== null &&
      this.tipo_diagnostico_id() !== null &&
      this.clasificacion_diagnostico_id() !== null,
  );

  constructor() {
    effect(() => {
      const tipos = this.tipos_diagnostico();
      if (this.tipo_diagnostico_id() === null && tipos.length > 0) {
        this.tipo_diagnostico_id.set(this.obtener_tipo_presuntivo_id());
      }
    });
  }

  private obtener_tipo_presuntivo_id(): number | null {
    const tipos = this.tipos_diagnostico();
    const presuntivo =
      tipos.find((t) => t.codigo?.toUpperCase() === 'PRE') ??
      tipos.find((t) => t.nombre?.toLowerCase().includes('presuntivo')) ??
      tipos[0];
    return presuntivo?.tipo_id ?? null;
  }

  readonly buscar_diagnostico_datasource = (
    termino: string,
  ): Observable<readonly DiagnosticoCatalogo[]> => {
    return this.diagnosticoService.buscar_diagnosticos(termino).pipe(map((res) => res.data ?? []));
  };

  mostrar_diagnostico = (diagnostico: DiagnosticoCatalogo): string =>
    `${diagnostico.codigo} - ${diagnostico.descripcion}`;

  seleccionar_diagnostico(diagnostico: DiagnosticoCatalogo): void {
    this.diagnostico_seleccionado.set(diagnostico);
  }

  actualizar_tipo(value: SelectValue): void {
    this.tipo_diagnostico_id.set(value ? Number(value) : null);
  }

  actualizar_clasificacion(value: SelectValue): void {
    this.clasificacion_diagnostico_id.set(value ? Number(value) : null);
  }

  actualizar_observacion(value: string | number | null | undefined): void {
    this.observacion_diagnostico.set(value !== null && value !== undefined ? String(value) : '');
  }

  abrir_modal(): void {
    this.diagnostico_editando.set(null);
    this.diagnosticos_temporales.set([]);
    this.limpiar_formulario();
    this.modal()?.open();
  }

  cerrar_modal(): void {
    this.diagnostico_editando.set(null);
    this.diagnosticos_temporales.set([]);
    this.limpiar_formulario();
    this.modal()?.close();
  }

  iniciar_edicion(diagnostico: Diagnostico): void {
    this.diagnostico_editando.set(diagnostico);
    this.diagnosticos_temporales.set([]);
    this.diagnostico_seleccionado.set({
      cie10_id: diagnostico.cie10_id,
      codigo: diagnostico.codigo,
      descripcion: diagnostico.descripcion,
    });
    this.tipo_diagnostico_id.set(
      diagnostico.tipo_id !== null && diagnostico.tipo_id !== undefined
        ? Number(diagnostico.tipo_id)
        : null,
    );
    this.clasificacion_diagnostico_id.set(
      diagnostico.clasificacion_id !== null && diagnostico.clasificacion_id !== undefined
        ? Number(diagnostico.clasificacion_id)
        : null,
    );
    this.observacion_diagnostico.set(diagnostico.observacion ?? '');
    this.modal()?.open();
  }

  guardar_edicion(): void {
    const editando = this.diagnostico_editando();
    const seleccionado = this.diagnostico_seleccionado();
    const tipoId = this.tipo_diagnostico_id();
    const clasificacionId = this.clasificacion_diagnostico_id();

    if (!editando || !seleccionado || tipoId === null || clasificacionId === null) {
      return;
    }

    this.actualizarDiagnostico.emit({
      diagnostico_id: editando.diagnostico_id,
      cie10_id: seleccionado.cie10_id,
      tipo_id: tipoId,
      clasificacion_id: clasificacionId,
      observacion: this.observacion_diagnostico().trim(),
      ...(this.modoReevaluacion() ? { situ_dx: 'MODIFICADO' as const } : {}),
    });

    this.cerrar_modal();
  }

  quitar_diagnostico_seleccionado(): void {
    this.diagnostico_seleccionado.set(null);
  }

  limpiar_formulario(): void {
    this.diagnostico_seleccionado.set(null);
    this.tipo_diagnostico_id.set(this.obtener_tipo_presuntivo_id());
    this.clasificacion_diagnostico_id.set(null);
    this.observacion_diagnostico.set('');
  }

  agregar_temporal(): void {
    const seleccionado = this.diagnostico_seleccionado();
    const tipoId = this.tipo_diagnostico_id();
    const clasificacionId = this.clasificacion_diagnostico_id();

    if (!seleccionado || tipoId === null || clasificacionId === null) {
      return;
    }

    const temporales = this.diagnosticos_temporales();
    const yaExiste = temporales.some((item) => item.cie10_id === seleccionado.cie10_id);

    if (yaExiste) {
      this.utilService.mostrar_error('El diagnóstico ya se encuentra agregado en la lista.');
      return;
    }

    const tipoObj = this.tipos_diagnostico().find((t) => t.tipo_id === tipoId);
    const clasificacionObj = this.clasificaciones_diagnostico().find(
      (c) => c.tipo_id === clasificacionId,
    );

    const nuevoItem: DiagnosticoTemporalItem = {
      cie10_id: seleccionado.cie10_id,
      codigo: seleccionado.codigo,
      descripcion: seleccionado.descripcion,
      tipo_id: tipoId,
      tipo_nombre: tipoObj?.nombre ?? 'Desconocido',
      clasificacion_id: clasificacionId,
      clasificacion_nombre: clasificacionObj?.nombre ?? 'Desconocido',
      observacion: this.observacion_diagnostico().trim(),
    };

    this.diagnosticos_temporales.set([...temporales, nuevoItem]);
    this.limpiar_formulario();
  }

  quitar_temporal(cie10_id: number): void {
    this.diagnosticos_temporales.set(
      this.diagnosticos_temporales().filter((item) => item.cie10_id !== cie10_id),
    );
  }

  guardar(): void {
    const listaParaGuardar: DiagnosticoItemPayload[] = this.diagnosticos_temporales().map((d) => ({
      cie10_id: d.cie10_id,
      tipo_id: d.tipo_id,
      clasificacion_id: d.clasificacion_id,
      observacion: d.observacion,
    }));

    const seleccionado = this.diagnostico_seleccionado();
    const tipoId = this.tipo_diagnostico_id();
    const clasificacionId = this.clasificacion_diagnostico_id();

    if (seleccionado && tipoId !== null && clasificacionId !== null) {
      const yaEnLista = listaParaGuardar.some((item) => item.cie10_id === seleccionado.cie10_id);
      if (!yaEnLista) {
        listaParaGuardar.push({
          cie10_id: seleccionado.cie10_id,
          tipo_id: tipoId,
          clasificacion_id: clasificacionId,
          observacion: this.observacion_diagnostico().trim(),
        });
      }
    }

    if (listaParaGuardar.length === 0) {
      return;
    }

    this.guardarDiagnosticos.emit(listaParaGuardar);

    this.diagnosticos_temporales.set([]);
    this.limpiar_formulario();
    this.modal()?.close();
  }
}
