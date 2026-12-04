import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { form, min, required } from '@angular/forms/signals';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';
import { BadgeComponent } from '../../../../../../components/badge/badge.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../../components/select/select.component';
import { TableComponent } from '../../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { MESSAGE_CONFIRMATION_DEFAULT, TITLE_MODAL } from '../../../../../../config/constants';
import { Diagnostico } from '../../../../../../interfaces/emergencia/triaje.interface';
import { TableCellContext, TableColumn } from '../../../../../../interfaces/util.interface';
import { UtilService } from '../../../../../../services/util.service';

export interface ProcedimientoMedicoItem {
  id_det_ord_med: number;
  id_diagnostico: number | null;
  diagnostico_nombre: string;
  id_rest_serv_espec: number;
  procedimiento_nombre: string;
  cantidad: number;
  des_indicaciones: string;
  observaciones: string;
  estado_nombre: string;
}

interface ProcedimientoFormValue {
  id_diagnostico: number | null;
  id_rest_serv_espec: number | null;
  cantidad: number;
  des_indicaciones: string;
  observaciones: string;
}

const PROCEDIMIENTO_INICIAL: ProcedimientoFormValue = {
  id_diagnostico: null,
  id_rest_serv_espec: null,
  cantidad: 1,
  des_indicaciones: '',
  observaciones: '',
};

@Component({
  selector: 'app-tab-procedimientos',
  imports: [
    CommonModule,
    AlertDialogComponent,
    BadgeComponent,
    ButtonComponent,
    InputTextComponent,
    ModalComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
  ],
  templateUrl: './tab-procedimientos.component.html',
  styleUrl: './tab-procedimientos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabProcedimientosComponent {
  private readonly modal = viewChild.required<ModalComponent>('modal_procedimiento');
  private readonly estado_tpl = viewChild<TemplateRef<TableCellContext<ProcedimientoMedicoItem>>>('estadoTpl');
  private readonly acciones_tpl = viewChild<TemplateRef<TableCellContext<ProcedimientoMedicoItem>>>('accionesTpl');
  private readonly util_service = inject(UtilService);
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly diagnosticos = input<readonly Diagnostico[]>([]);
  readonly habilitado = input(false);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly mostrar_errores = signal(false);
  private secuencia_id = 1;

  readonly procedimientos = signal<ProcedimientoMedicoItem[]>([]);
  readonly procedimiento_model = signal<ProcedimientoFormValue>({ ...PROCEDIMIENTO_INICIAL });
  readonly procedimiento_form = form(this.procedimiento_model, (schema) => {
    required(schema.id_rest_serv_espec);
    required(schema.cantidad);
    min(schema.cantidad, 1);
  });

  readonly catalogo_procedimientos: SelectOption[] = [
    { value: 1, label: 'Curación de herida menor' },
    { value: 2, label: 'Sutura de herida superficial' },
    { value: 3, label: 'Colocación de sonda nasogástrica' },
    { value: 4, label: 'Cateterismo vesical' },
    { value: 5, label: 'Nebulización terapéutica' },
    { value: 6, label: 'Inmovilización con férula' },
  ];

  readonly opciones_diagnostico = computed<SelectOption[]>(() =>
    this.diagnosticos().map((dx) => ({
      value: dx.diagnostico_id,
      label: `${dx.codigo} - ${dx.descripcion}`,
    })),
  );

  readonly columnas_procedimientos: TableColumn<ProcedimientoMedicoItem>[] = [
    { key: 'procedimiento_nombre', label: 'Procedimiento' },
    { key: 'diagnostico_nombre', label: 'Diagnóstico' },
    { key: 'cantidad', label: 'Cant.', align: 'center' },
    { key: 'des_indicaciones', label: 'Indicaciones' },
    { key: 'estado_nombre', label: 'Estado', align: 'center' },
    { key: 'acciones', label: 'Acciones', align: 'center' },
  ];

  readonly plantillas_celda = computed<Record<string, TemplateRef<TableCellContext<ProcedimientoMedicoItem>>>>(
    () => {
      const templates: Record<string, TemplateRef<TableCellContext<ProcedimientoMedicoItem>>> = {};
      const estado = this.estado_tpl();
      const acciones = this.acciones_tpl();
      if (estado) templates['estado_nombre'] = estado;
      if (acciones) templates['acciones'] = acciones;
      return templates;
    },
  );

  abrir_modal(): void {
    this.mostrar_errores.set(false);
    this.procedimiento_model.set({ ...PROCEDIMIENTO_INICIAL });
    this.modal().open();
  }

  cerrar_modal(): void {
    this.modal().close();
  }

  actualizar_select(campo: 'id_diagnostico' | 'id_rest_serv_espec', valor: SelectValue): void {
    const id = valor === null || valor === '' ? null : Number(valor);
    this.procedimiento_model.update((m) => ({ ...m, [campo]: id }));
  }

  actualizar_cantidad(valor: string | number | null | undefined): void {
    const numero = Number(valor ?? 1);
    this.procedimiento_model.update((m) => ({
      ...m,
      cantidad: Number.isFinite(numero) && numero > 0 ? Math.trunc(numero) : 1,
    }));
  }

  actualizar_texto(campo: 'des_indicaciones' | 'observaciones', valor: string | number | null | undefined): void {
    this.procedimiento_model.update((m) => ({ ...m, [campo]: String(valor ?? '') }));
  }

  error_campo(invalido: boolean, touched: boolean, mensaje: string): string {
    if (!(this.mostrar_errores() || touched) || !invalido) {
      return '';
    }

    return mensaje;
  }

  async guardar_procedimiento(): Promise<void> {
    if (this.guardando()) {
      return;
    }

    this.mostrar_errores.set(true);
    if (this.procedimiento_form().invalid()) {
      return;
    }

    const confirmado = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: TITLE_MODAL,
      mensaje: MESSAGE_CONFIRMATION_DEFAULT,
      texto_confirmar: 'Sí, grabar',
      texto_cancelar: 'No',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    const m = this.procedimiento_model();
    const proc_opcion = this.catalogo_procedimientos.find((p) => p.value === m.id_rest_serv_espec);
    const dx_opcion = this.opciones_diagnostico().find((d) => d.value === m.id_diagnostico);

    const nuevo: ProcedimientoMedicoItem = {
      id_det_ord_med: this.secuencia_id++,
      id_diagnostico: m.id_diagnostico,
      diagnostico_nombre: dx_opcion?.label ?? '-',
      id_rest_serv_espec: m.id_rest_serv_espec ?? 0,
      procedimiento_nombre: proc_opcion?.label ?? 'Procedimiento',
      cantidad: m.cantidad,
      des_indicaciones: m.des_indicaciones.trim() || '-',
      observaciones: m.observaciones.trim(),
      estado_nombre: 'REGISTRADO',
    };

    this.procedimientos.update((lista) => [nuevo, ...lista]);
    this.util_service.mostrar_alerta('Procedimiento agregado correctamente.');
    this.cerrar_modal();
  }

  async eliminar_procedimiento(id_det_ord_med: number): Promise<void> {
    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: TITLE_MODAL,
      mensaje: MESSAGE_CONFIRMATION_DEFAULT,
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'No',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.procedimientos.update((lista) =>
      lista.filter((item) => item.id_det_ord_med !== id_det_ord_med),
    );
    this.util_service.mostrar_alerta('Procedimiento eliminado correctamente.');
  }

  estado_badge_class(estado: string): string {
    return this.util_service.situacion_examen_badge_class(estado);
  }
}
