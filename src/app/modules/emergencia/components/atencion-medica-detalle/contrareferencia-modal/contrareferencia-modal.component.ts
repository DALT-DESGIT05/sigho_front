import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, maxLength, required } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { BadgeComponent } from '../../../../../components/badge/badge.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { LoadingApiComponent } from '../../../../../components/loading-api/loading-api.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../components/select/select.component';
import { StepperComponent, StepperStep } from '../../../../../components/stepper/stepper.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { MESSAGE_CONFIRMATION_DEFAULT, TITLE_MODAL } from '../../../../../config/constants';
import {
  ContrareferenciaContexto,
  ContrareferenciaFormValue,
  ContrareferenciaPayload,
  ContrareferenciaResponse,
  DocumentoAdjuntoContrareferencia,
} from '../../../../../interfaces/emergencia/contrareferencia.interface';
import { TableColumn } from '../../../../../interfaces/util.interface';
import { ContrareferenciaService } from '../../../../../services/emergencia/contrareferencia.service';
import { UtilService } from '../../../../../services/util.service';

const CONTRAREFERENCIA_INICIAL: ContrareferenciaFormValue = {
  id_referencia: 0,
  id_estado: 1,
  id_persona_personal: null,
  medico_responsable_nombre: '',
  id_especialidad: null,
  id_cie10_dx_egreso: null,
  diagnostico_egreso_texto: '',
  id_area_recepcion: null,
  id_ipress_recepcion: null,
  profesional_origen_nombre: '',
  nro_contraref: '',
  fecha_ingreso: new Date().toISOString().slice(0, 10),
  fecha_egreso: new Date().toISOString().slice(0, 10),
  resumen_contraref: '',
  observaciones: '',
  indicaciones_seguimiento: '',
  medicacion_alta: '',
  observaciones_adicionales: '',
};

@Component({
  selector: 'app-contrareferencia-modal',
  imports: [
    AlertDialogComponent,
    BadgeComponent,
    ButtonComponent,
    CardGeneralComponent,
    InputTextComponent,
    LabelComponent,
    LoadingApiComponent,
    ModalComponent,
    SelectComponent,
    StepperComponent,
    TableComponent,
    TextAreaComponent,
  ],
  templateUrl: './contrareferencia-modal.component.html',
  styleUrl: './contrareferencia-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContrareferenciaModalComponent {
  private readonly modal = viewChild.required<ModalComponent>('modal');
  private readonly alerta_dialog = viewChild.required<AlertDialogComponent>('alerta_dialog');
  private readonly contrareferencia_service = inject(ContrareferenciaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly util_service = inject(UtilService);

  readonly guardada = output<ContrareferenciaResponse>();
  readonly enviada = output<ContrareferenciaResponse>();

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly enviando = signal(false);
  readonly mostrar_errores = signal(false);
  readonly contexto = signal<ContrareferenciaContexto | null>(null);
  readonly contraref_id = signal<number | null>(null);

  readonly contraref_model = signal<ContrareferenciaFormValue>({ ...CONTRAREFERENCIA_INICIAL });
  readonly contraref_form = form(this.contraref_model, (schema) => {
    required(schema.id_especialidad);
    required(schema.fecha_egreso);
    required(schema.resumen_contraref);
    maxLength(schema.resumen_contraref, 200);
    maxLength(schema.observaciones, 200);
  });

  readonly pasos_stepper = computed<StepperStep[]>(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return [];
    }

    return ctx.pasos_trazabilidad.map((paso) => ({
      label: paso.fecha ? `${paso.titulo} (${paso.fecha})` : paso.titulo,
    }));
  });

  readonly paso_actual = computed<number>(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return 1;
    }

    const indice = ctx.pasos_trazabilidad.findIndex((p) => p.actual);
    return indice >= 0 ? indice + 1 : 1;
  });

  readonly clase_badge_prioridad = computed<string>(() => {
    const prioridad = this.contexto()?.prioridad;
    if (prioridad === 'ALTA') {
      return 'badge bg-danger text-white';
    }
    if (prioridad === 'MEDIA') {
      return 'badge bg-warning text-dark';
    }

    return 'badge bg-success text-white';
  });

  readonly opciones_especialidad = computed<SelectOption[]>(() =>
    (this.contexto()?.especialidades ?? []).map((item) => ({
      value: item.id,
      label: item.nombre,
    })),
  );

  readonly opciones_area_recepcion = computed<SelectOption[]>(() =>
    (this.contexto()?.areas_recepcion ?? []).map((item) => ({
      value: item.id,
      label: item.nombre,
    })),
  );

  readonly opciones_ipress_destino = computed<SelectOption[]>(() =>
    (this.contexto()?.ipress_destino ?? []).map((item) => ({
      value: item.id,
      label: item.nombre,
    })),
  );

  readonly columnas_documentos: TableColumn<DocumentoAdjuntoContrareferencia>[] = [
    { key: 'ref_examen', label: 'Examen' },
    { key: 'fecha', label: 'Fecha' },
    { key: 'resul_examen', label: 'Resultado' },
    {
      key: 'link_archivo',
      label: 'Archivo Adjunto',
      formatter: (value) => (value ? String(value) : 'Sin adjunto'),
    },
  ];

  abrir(referencia_id: number): void {
    this.contraref_id.set(null);
    this.mostrar_errores.set(false);
    this.contraref_model.set({
      ...CONTRAREFERENCIA_INICIAL,
      id_referencia: referencia_id,
    });
    this.modal().open();
    this.cargar_contexto(referencia_id);
  }

  cerrar(): void {
    this.modal().close();
  }

  private cargar_contexto(referencia_id: number): void {
    this.cargando.set(true);
    this.contrareferencia_service
      .obtener_contexto(referencia_id)
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.contexto.set(data);
          this.contraref_model.update((m) => ({
            ...m,
            id_referencia: data.id_referencia,
            nro_contraref: data.nro_contraref_sugerido,
            profesional_origen_nombre: data.medico_referencia,
          }));
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo cargar el contexto de contrareferencia.');
        },
      });
  }

  actualizar_texto(
    campo:
      | 'fecha_ingreso'
      | 'fecha_egreso'
      | 'medico_responsable_nombre'
      | 'diagnostico_egreso_texto'
      | 'resumen_contraref'
      | 'observaciones'
      | 'indicaciones_seguimiento'
      | 'medicacion_alta'
      | 'profesional_origen_nombre'
      | 'observaciones_adicionales',
    valor: string | number | null | undefined,
  ): void {
    this.contraref_model.update((m) => ({ ...m, [campo]: String(valor ?? '') }));
  }

  actualizar_select(
    campo: 'id_especialidad' | 'id_area_recepcion' | 'id_ipress_recepcion',
    valor: SelectValue,
  ): void {
    const id = valor === null || valor === '' ? null : Number(valor);
    this.contraref_model.update((m) => ({ ...m, [campo]: id }));
  }

  error_campo(invalido: boolean, touched: boolean, mensaje: string): string {
    if (!(this.mostrar_errores() || touched) || !invalido) {
      return '';
    }

    return mensaje;
  }

  async guardar(): Promise<void> {
    if (this.guardando()) {
      return;
    }

    this.mostrar_errores.set(true);
    if (this.contraref_form().invalid()) {
      return;
    }

    const confirmado = await this.alerta_dialog().open({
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

    const payload = this.construir_payload(1);
    this.guardando.set(true);
    this.contrareferencia_service
      .guardar_contrareferencia(payload)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.contraref_id.set(data.id_contraref);
          this.util_service.mostrar_alerta(message ?? 'Contrareferencia grabada correctamente.');
          this.guardada.emit(data);
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo grabar la contrareferencia.');
        },
      });
  }

  async enviar(): Promise<void> {
    const id = this.contraref_id();
    if (!id || this.enviando()) {
      return;
    }

    const confirmado = await this.alerta_dialog().open({
      tipo: 'confirm',
      titulo: TITLE_MODAL,
      mensaje: MESSAGE_CONFIRMATION_DEFAULT,
      texto_confirmar: 'Sí, enviar',
      texto_cancelar: 'No',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.enviando.set(true);
    this.contrareferencia_service
      .enviar_contrareferencia(id)
      .pipe(finalize(() => this.enviando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.util_service.mostrar_alerta(message ?? 'Contrareferencia enviada correctamente.');
          this.enviada.emit(data);
          this.cerrar();
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo enviar la contrareferencia.');
        },
      });
  }

  imprimir_hoja(): void {
    this.util_service.mostrar_alerta(
      'Vista de impresión disponible cuando se integre el reporte PDF.',
    );
  }

  private construir_payload(id_estado: number): ContrareferenciaPayload {
    const m = this.contraref_model();
    return {
      id_referencia: m.id_referencia,
      id_estado,
      id_persona_personal: m.id_persona_personal,
      id_especialidad: m.id_especialidad,
      id_cie10_dx_egreso: m.id_cie10_dx_egreso,
      id_area_recepcion: m.id_area_recepcion,
      nro_contraref: m.nro_contraref,
      resumen_contraref: m.resumen_contraref,
      observaciones: m.observaciones,
      fecha_egreso: m.fecha_egreso,
    };
  }
}
