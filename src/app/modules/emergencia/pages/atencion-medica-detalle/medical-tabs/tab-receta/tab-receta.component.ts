import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { DocumentoVisorService } from '../../../../../../services/documento-visor.service';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../../components/select/select.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { TableCellContext, TableColumn } from '../../../../../../interfaces/util.interface';
import { Farmacia, RecetaMedica } from '../../../../../../interfaces/farmacia/medicamento.interface';
import { DetalleAtencionResponse } from '../../../../../../interfaces/emergencia/triaje.interface';
import { Diagnostico } from '../../../../../../interfaces/emergencia/diagnostico.interface';
import { MedicamentoService } from '../../../../../../services/farmacia/medicamento.service';
import { UtilService } from '../../../../../../services/util.service';
import { normalizar_texto_busqueda } from '../../../../../../utils/busqueda.util';
import { FormularioRecetaMedicamentoComponent } from '../formulario-receta-medicamento/formulario-receta-medicamento.component';
import { HistorialRecetasModalComponent } from '../historial-recetas-modal/historial-recetas-modal.component';

@Component({
  selector: 'app-tab-receta',
  standalone: true,
  imports: [
    CommonModule,
    AlertDialogComponent,
    ButtonComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
    InputTextComponent,
    FormularioRecetaMedicamentoComponent,
    HistorialRecetasModalComponent,
  ],
  templateUrl: './tab-receta.component.html',
  styleUrls: ['../medical-tabs.component.scss', './tab-receta.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabRecetaComponent {
  private readonly utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recetaService = inject(MedicamentoService);
  private readonly documentoVisor = inject(DocumentoVisorService);

  readonly formularioReceta = viewChild<FormularioRecetaMedicamentoComponent>('formularioReceta');
  readonly modalHistorialRecetas =
    viewChild<HistorialRecetasModalComponent>('modalHistorialRecetas');
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly detalle = input.required<DetalleAtencionResponse>();
  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly modo_conducta = input(false);

  readonly farmacias = signal<Farmacia[]>([]);
  readonly data_receta = signal<RecetaMedica[]>([]);
  readonly cargando_farmacias = signal(false);
  readonly cargando_receta = signal(false);
  readonly guardando_indicacion = signal(false);
  readonly generando_receta = signal(false);
  readonly imprimiendo_receta = signal(false);

  codigo_farmacia = signal('');
  indicaciones_generales = signal('');
  indicaciones_cuidados = signal('');
  existe_receta_imprimir = signal(false);
  readonly modo_ajuste_tratamiento = signal(false);
  readonly tratamientos_suspendidos = signal<Record<string, string>>({});
  readonly suspension_en_edicion = signal<string | null>(null);
  readonly motivo_suspension_edicion = signal('');

  actualizar_indicaciones_generales(valor: string | number | null | undefined): void {
    this.indicaciones_generales.set(valor == null ? '' : String(valor));
  }

  actualizar_indicaciones_cuidados(valor: string | number | null | undefined): void {
    this.indicaciones_cuidados.set(valor == null ? '' : String(valor));
  }

  alternar_ajuste_tratamiento(): void {
    this.modo_ajuste_tratamiento.update((activo) => !activo);
  }

  iniciar_suspension(idtemrec: string): void {
    this.suspension_en_edicion.set(idtemrec);
    this.motivo_suspension_edicion.set('');
  }

  actualizar_motivo_suspension(valor: string | number | null | undefined): void {
    this.motivo_suspension_edicion.set(valor == null ? '' : String(valor));
  }

  suspender_tratamiento(): void {
    const idtemrec = this.suspension_en_edicion();
    const motivo = this.motivo_suspension_edicion().trim();
    if (!idtemrec || !motivo) {
      return;
    }

    this.tratamientos_suspendidos.update((actuales) => ({ ...actuales, [idtemrec]: motivo }));
    this.suspension_en_edicion.set(null);
    this.motivo_suspension_edicion.set('');
  }

  reactivar_tratamiento(idtemrec: string): void {
    this.tratamientos_suspendidos.update((actuales) => {
      const actualizados = { ...actuales };
      delete actualizados[idtemrec];
      return actualizados;
    });
  }

  esta_suspendido(idtemrec: string): boolean {
    return Boolean(this.tratamientos_suspendidos()[idtemrec]);
  }

  motivo_suspension(idtemrec: string): string {
    return this.tratamientos_suspendidos()[idtemrec] ?? '';
  }

  readonly farmaciasOptions = computed<SelectOption[]>(() => {
    return this.farmacias().map((item) => ({
      value: item.idfarm,
      label: item.nomfarm,
    }));
  });

  private readonly accionesTpl =
    viewChild<TemplateRef<TableCellContext<RecetaMedica>>>('accionesTpl');

  readonly plantillasCelda = computed<Record<string, TemplateRef<TableCellContext<RecetaMedica>>>>(
    () => {
      const plantillas: Record<string, TemplateRef<TableCellContext<RecetaMedica>>> = {};
      const acc = this.accionesTpl();
      if (acc) plantillas['acciones'] = acc;
      return plantillas;
    },
  );

  readonly columnasReceta: TableColumn<RecetaMedica>[] = [
    {
      key: 'codcie10',
      label: 'CIE-10',
      formatter: (_val, fila) => fila.codcie10 || '-',
    },
    {
      key: 'item',
      label: 'ITEM',
      formatter: (_val, fila) => fila.item || '-',
    },
    {
      key: 'via',
      label: 'VÍA',
      formatter: (_val, fila) => fila.via || '-',
    },
    {
      key: 'frecuencia',
      label: 'FRECUENCIA',
      formatter: (_val, fila) => fila.frecuencia || '-',
    },
    {
      key: 'cantidad',
      label: 'CANTIDAD',
      formatter: (_val, fila) => String(fila.cantidad ?? '-'),
    },
    {
      key: 'dosis',
      label: 'DOSIS',
      formatter: (_val, fila) => fila.dosis || '-',
    },
    {
      key: 'duracion',
      label: 'DURACIÓN (DÍAS)',
      formatter: (_val, fila) => String(fila.duracion ?? '-'),
    },
    {
      key: 'indicacion',
      label: 'INDICACIÓN',
      formatter: (_val, fila) => fila.indicacion || '-',
    },
    {
      key: 'ult_disp',
      label: 'ULT. DISP.',
      formatter: (_val, fila) => fila.ult_disp || '-',
    },
    {
      key: 'acciones',
      label: 'ACCIONES',
      align: 'center',
    },
  ];

  constructor() {
    this.cargar_farmacias();
  }

  cargar_farmacias(): void {
    this.cargando_farmacias.set(true);
    this.recetaService
      .list_farmacias()
      .pipe(finalize(() => this.cargando_farmacias.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: { data?: Farmacia[] }) => {
          const farmacias = res.data ?? [];
          this.farmacias.set(farmacias);

          if (farmacias.length === 0) return;

          const farmaciaEmergencia = farmacias.find((farmacia) => {
            const nombreCompleto = normalizar_texto_busqueda(`${farmacia.nomfarm} ${farmacia.desfarm}`);
            return nombreCompleto.includes('EMERGENCIA') || nombreCompleto.includes('FAREN');
          });

          const farmaciaSeleccionada = farmaciaEmergencia ?? farmacias[0];
          this.codigo_farmacia.set(String(farmaciaSeleccionada.idfarm));
          this.listar_receta();
        },
        error: () => this.farmacias.set([]),
      });
  }

  actualizar_farmacia(value: SelectValue): void {
    this.codigo_farmacia.set(value ? String(value) : '');
    this.listar_receta();
  }

  listar_receta(): void {
    const cod = this.codigo_farmacia();
    if (!cod) {
      this.data_receta.set([]);
      this.indicaciones_generales.set('');
      this.existe_receta_imprimir.set(false);
      return;
    }

    this.cargando_receta.set(true);
    const fecha = this.detalle().fecha_hora_ingreso
      ? this.detalle().fecha_hora_ingreso.split(' ')[0]
      : null;

    this.recetaService
      .list_receta({
        atencion_id: this.detalle().atencion_id,
        codigo_farmacia: Number(cod),
        fecha_atencion: fecha,
      })
      .pipe(finalize(() => this.cargando_receta.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: { data?: any }) => {
          this.data_receta.set(res.data?.data ?? []);
          this.indicaciones_generales.set(res.data?.indicaciones_generales ?? '');
          this.verificar_receta();
        },
        error: () => {
          this.data_receta.set([]);
        },
      });
  }

  verificar_receta(): void {
    const cod = this.codigo_farmacia();
    if (!cod) return;

    const fecha = this.detalle().fecha_hora_ingreso
      ? this.detalle().fecha_hora_ingreso.split(' ')[0]
      : null;

    this.recetaService
      .verificar_receta({
        atencion_id: this.detalle().atencion_id,
        codigo_farmacia: Number(cod),
        fecha_atencion: fecha,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res: { data?: any }) => {
        this.existe_receta_imprimir.set(res.data?.status === 'ok');
      },
      error: () => {
        this.existe_receta_imprimir.set(false);
      },
    });
  }

  abrir_nueva_receta(): void {
    this.formularioReceta()?.abrir();
  }

  abrir_edicion_receta(idtemrec: number, event: Event): void {
    event.preventDefault();
    this.formularioReceta()?.abrir_edicion(idtemrec);
  }

  abrir_modal_historial_recetas(): void {
    this.modalHistorialRecetas()?.abrir();
  }

  async eliminar_medicamento_receta(idtemrec: number, event: Event): Promise<void> {
    event.preventDefault();
    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar medicamento?',
      mensaje: '¿Está seguro de eliminar este medicamento de la receta?',
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.recetaService.eliminar_medicamento(idtemrec).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.utilService.mostrar_alerta('Medicamento eliminado correctamente.', 'success');
        this.listar_receta();
      },
      error: (err: any) => {
        this.utilService.mostrar_error(err?.message ?? 'No se pudo eliminar el medicamento.');
      },
    });
  }

  guardar_indicacion_general(): void {
    const cod = this.codigo_farmacia();
    if (!cod || this.existe_receta_imprimir()) return;

    const fecha = this.detalle().fecha_hora_ingreso
      ? this.detalle().fecha_hora_ingreso.split(' ')[0]
      : null;

    this.guardando_indicacion.set(true);
    this.recetaService
      .add_indicacion_general({
        atencion_id: this.detalle().atencion_id,
        codigo_farmacia: Number(cod),
        indicaciones_generales: this.indicaciones_generales(),
        fecha_atencion: fecha,
      })
      .pipe(finalize(() => this.guardando_indicacion.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.utilService.mostrar_alerta('Indicaciones generales actualizadas.', 'success');
        },
        error: (err: any) => {
          this.utilService.mostrar_error(
            err?.message ?? 'No se pudo actualizar las indicaciones generales.',
          );
        },
      });
  }

  async generar_receta(): Promise<void> {
    if (this.data_receta().length === 0 || this.generando_receta()) return;

    const confirmado = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: '¿Generar Receta Médica?',
      mensaje: 'Una vez generada no podrá editarse salvo habilitar edición.',
      texto_confirmar: 'Sí, generar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) return;

    this.generando_receta.set(true);
    this.recetaService
      .insertar_receta(this.detalle().atencion_id)
      .pipe(finalize(() => this.generando_receta.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.utilService.mostrar_alerta('Receta médica generada exitosamente.', 'success');
          this.listar_receta();
        },
        error: (err: any) => {
          this.utilService.mostrar_error(
            err?.message ?? 'No se pudo generar la receta médica.',
          );
        },
      });
  }

  habilitar_edicion_receta(): void {
    const cod = this.codigo_farmacia();
    if (!cod) return;

    const fecha = this.detalle().fecha_hora_ingreso
      ? this.detalle().fecha_hora_ingreso.split(' ')[0]
      : null;

    this.recetaService
      .enable_editing_receta({
        atencion_id: this.detalle().atencion_id,
        codigo_farmacia: Number(cod),
        fecha_atencion: fecha,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.existe_receta_imprimir.set(false);
          this.utilService.mostrar_alerta('Edición de receta habilitada.', 'success');
          this.listar_receta();
        },
        error: (err: any) => {
          this.utilService.mostrar_error(
            err?.message ?? 'No se pudo habilitar la edición de la receta.',
          );
        },
      });
  }

  imprimir_receta_medica(): void {
    const cod = this.codigo_farmacia();
    if (this.imprimiendo_receta() || !cod) return;

    const fecha = this.detalle().fecha_hora_ingreso
      ? this.detalle().fecha_hora_ingreso.split(' ')[0]
      : null;

    this.imprimiendo_receta.set(true);
    this.recetaService
      .imprimir_receta(this.detalle().atencion_id, Number(cod), fecha)
      .pipe(finalize(() => this.imprimiendo_receta.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (archivo: Blob) => {
          this.documentoVisor.abrir(archivo, `receta_${this.detalle().atencion_id}.pdf`);
        },
        error: () => {
          this.utilService.mostrar_error('No se pudo descargar el PDF de la receta.');
        },
      });
  }
}
