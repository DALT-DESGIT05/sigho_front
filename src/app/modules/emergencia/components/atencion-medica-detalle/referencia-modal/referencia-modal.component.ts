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
import { ButtonComponent } from '../../../../../components/button/button.component';
import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { CheckComponent } from '../../../../../components/check/check.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { LoadingApiComponent } from '../../../../../components/loading-api/loading-api.component';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { PatientIdentityComponent } from '../../../../../components/patient-identity/patient-identity.component';
import { RadioComponent } from '../../../../../components/radio/radio.component';
import {
  SelectComponent,
  SelectOption,
  SelectValue,
} from '../../../../../components/select/select.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { MESSAGE_CONFIRMATION_DEFAULT, TITLE_MODAL } from '../../../../../config/constants';
import {
  PrioridadReferencia,
  RefExamenItem,
  ReferenciaContexto,
  ReferenciaFormValue,
  ReferenciaPayload,
  ReferenciaResponse,
  TipoIpressFiltro,
} from '../../../../../interfaces/emergencia/referencia.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../../interfaces/util.interface';
import { ReferenciaService } from '../../../../../services/emergencia/referencia.service';
import { UtilService } from '../../../../../services/util.service';

const REFERENCIA_INICIAL: ReferenciaFormValue = {
  atencion_id: 0,
  cod_ipress_origen: null,
  tipos_ipress_filtro: ['FAP'],
  cod_ipress_destino: null,
  id_area_destino: null,
  id_persona_personal: null,
  id_tipo_tte: null,
  detalle_transporte: '',
  id_cie10: null,
  cie10_label: '',
  nro_referencia: '',
  fecha_referencia: new Date().toISOString().slice(0, 16),
  motivo_referencia: '',
  prioridad: 'ALTA',
  resumen_caso_clinico: '',
  nombre_contacto: '',
  cargo_contacto: '',
  telefono_contacto: '',
  examenes: [],
};

@Component({
  selector: 'app-referencia-modal',
  imports: [
    AlertDialogComponent,
    ButtonComponent,
    CardGeneralComponent,
    CheckComponent,
    InputTextComponent,
    LabelComponent,
    LoadingApiComponent,
    ModalComponent,
    PatientIdentityComponent,
    RadioComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
  ],
  templateUrl: './referencia-modal.component.html',
  styleUrl: './referencia-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferenciaModalComponent {
  private readonly modal = viewChild.required<ModalComponent>('modal');
  private readonly alerta_dialog = viewChild.required<AlertDialogComponent>('alerta_dialog');
  private readonly referencia_service = inject(ReferenciaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly util_service = inject(UtilService);

  readonly guardada = output<ReferenciaResponse>();
  readonly enviada = output<ReferenciaResponse>();

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly enviando = signal(false);
  readonly mostrar_errores = signal(false);
  readonly contexto = signal<ReferenciaContexto | null>(null);
  readonly referencia_id = signal<number | null>(null);

  readonly referencia_model = signal<ReferenciaFormValue>({ ...REFERENCIA_INICIAL });
  readonly referencia_form = form(this.referencia_model, (schema) => {
    required(schema.cod_ipress_destino);
    required(schema.id_area_destino);
    required(schema.motivo_referencia);
    maxLength(schema.motivo_referencia, 200);
    required(schema.resumen_caso_clinico);
    maxLength(schema.resumen_caso_clinico, 1000);
    maxLength(schema.nombre_contacto, 200);
    maxLength(schema.telefono_contacto, 20);
  });

  readonly nuevo_examen_nombre = signal('');
  readonly nuevo_examen_resultado = signal('');
  readonly nuevo_examen_archivo = signal('');

  readonly tipos_ipress_disponibles: readonly { codigo: TipoIpressFiltro; label: string }[] = [
    { codigo: 'FAP', label: 'FAP' },
    { codigo: 'MINSA', label: 'MINSA' },
    { codigo: 'ESSALUD', label: 'ESSALUD' },
    { codigo: 'PRIVADA', label: 'Privada' },
  ];

  readonly opciones_ipress_destino = computed<SelectOption[]>(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return [];
    }

    const filtros = this.referencia_model().tipos_ipress_filtro;
    const filtradas = filtros.length
      ? ctx.ipress_destinos.filter((item) => filtros.includes(item.tipo_ipress))
      : ctx.ipress_destinos;

    return filtradas.map((item) => ({
      value: item.cod_ipress,
      label: item.nombre,
      detail: item.tipo_ipress,
    }));
  });

  readonly opciones_areas_destino = computed<SelectOption[]>(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return [];
    }

    const cod_ipress = this.referencia_model().cod_ipress_destino;
    return ctx.areas_destino
      .filter((area) => !cod_ipress || area.cod_ipress === cod_ipress)
      .map((area) => ({
        value: area.id_area,
        label: area.nombre,
      }));
  });

  readonly opciones_transporte = computed<SelectOption[]>(() => {
    const ctx = this.contexto();
    if (!ctx) {
      return [];
    }

    return ctx.tipos_transporte
      .filter((t) => t.activo)
      .map((t) => ({
        value: t.id_tipo_tte,
        label: t.nom_tte,
        detail: t.cod_tte,
      }));
  });

  readonly columnas_examenes: TableColumn<RefExamenItem>[] = [
    { key: 'ref_examen', label: 'Examen' },
    { key: 'fecha', label: 'Fecha' },
    { key: 'resul_examen', label: 'Resultado' },
    {
      key: 'link_archivo',
      label: 'Archivo Adjunto',
      formatter: (value) => (value ? String(value) : 'Sin adjunto'),
    },
  ];

  readonly acciones_examenes: TableRowAction<RefExamenItem>[] = [
    { id: 'delete', action: 'delete', iconOnly: true, title: 'Eliminar examen' },
  ];

  abrir(atencion_id: number): void {
    this.referencia_id.set(null);
    this.mostrar_errores.set(false);
    this.referencia_model.set({
      ...REFERENCIA_INICIAL,
      atencion_id,
      fecha_referencia: new Date().toISOString().slice(0, 16),
    });
    this.modal().open();
    this.cargar_contexto(atencion_id);
  }

  cerrar(): void {
    this.modal().close();
  }

  private cargar_contexto(atencion_id: number): void {
    this.cargando.set(true);
    this.referencia_service
      .obtener_contexto(atencion_id)
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this.contexto.set(data);
          this.referencia_model.update((m) => ({
            ...m,
            atencion_id: data.id_aten,
            cod_ipress_origen: data.ipress_origen.cod_ipress,
            id_persona_personal: data.medico_responsable.id_persona_personal,
            nro_referencia: data.nro_referencia_sugerido,
          }));
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo cargar el contexto de referencia.');
        },
      });
  }

  toggle_tipo_ipress(tipo: TipoIpressFiltro, marcado: boolean): void {
    this.referencia_model.update((m) => {
      const actuales = m.tipos_ipress_filtro;
      const siguientes = marcado
        ? [...new Set([...actuales, tipo])]
        : actuales.filter((t) => t !== tipo);
      return {
        ...m,
        tipos_ipress_filtro: siguientes,
        cod_ipress_destino: null,
        id_area_destino: null,
      };
    });
  }

  tiene_tipo_ipress(tipo: TipoIpressFiltro): boolean {
    return this.referencia_model().tipos_ipress_filtro.includes(tipo);
  }

  actualizar_texto(
    campo:
      | 'nro_referencia'
      | 'fecha_referencia'
      | 'cie10_label'
      | 'motivo_referencia'
      | 'resumen_caso_clinico'
      | 'detalle_transporte'
      | 'nombre_contacto'
      | 'cargo_contacto'
      | 'telefono_contacto',
    valor: string | number | null | undefined,
  ): void {
    this.referencia_model.update((m) => ({ ...m, [campo]: String(valor ?? '') }));
  }

  actualizar_select(
    campo: 'cod_ipress_destino' | 'id_area_destino' | 'id_tipo_tte',
    valor: SelectValue,
  ): void {
    const id = valor === null || valor === '' ? null : Number(valor);
    this.referencia_model.update((m) => ({
      ...m,
      [campo]: id,
      ...(campo === 'cod_ipress_destino' ? { id_area_destino: null } : {}),
    }));
  }

  seleccionar_prioridad(prioridad: PrioridadReferencia): void {
    this.referencia_model.update((m) => ({ ...m, prioridad }));
  }

  error_campo(invalido: boolean, touched: boolean, mensaje: string): string {
    if (!(this.mostrar_errores() || touched) || !invalido) {
      return '';
    }

    return mensaje;
  }

  agregar_examen(): void {
    const nombre = this.nuevo_examen_nombre().trim();
    const resultado = this.nuevo_examen_resultado().trim();
    if (!nombre || !resultado) {
      this.util_service.mostrar_error('Debe ingresar el nombre y resultado del examen.');
      return;
    }

    const nuevo_item: RefExamenItem = {
      ref_examen: nombre.slice(0, 10),
      fecha: new Date().toLocaleDateString('es-PE'),
      resul_examen: resultado,
      link_archivo: this.nuevo_examen_archivo().trim() || null,
    };

    this.referencia_model.update((m) => ({
      ...m,
      examenes: [...m.examenes, nuevo_item],
    }));

    this.nuevo_examen_nombre.set('');
    this.nuevo_examen_resultado.set('');
    this.nuevo_examen_archivo.set('');
  }

  manejar_accion_examen(event: TableActionEvent<RefExamenItem>): void {
    if (event.action !== 'delete') {
      return;
    }

    this.referencia_model.update((m) => ({
      ...m,
      examenes: m.examenes.filter((item) => item !== event.row),
    }));
  }

  async guardar(): Promise<void> {
    if (this.guardando()) {
      return;
    }

    this.mostrar_errores.set(true);
    if (this.referencia_form().invalid()) {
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
    this.referencia_service
      .guardar_referencia(payload)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.referencia_id.set(data.id_referencia);
          this.util_service.mostrar_alerta(message ?? 'Referencia grabada correctamente.');
          this.guardada.emit(data);
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo grabar la referencia.');
        },
      });
  }

  async enviar(): Promise<void> {
    const id = this.referencia_id();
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
    this.referencia_service
      .enviar_referencia(id)
      .pipe(finalize(() => this.enviando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.util_service.mostrar_alerta(message ?? 'Referencia enviada correctamente.');
          this.enviada.emit(data);
          this.cerrar();
        },
        error: () => {
          this.util_service.mostrar_error('No se pudo enviar la referencia.');
        },
      });
  }

  imprimir_hoja(): void {
    this.util_service.mostrar_alerta(
      'Vista de impresión disponible cuando se integre el reporte PDF.',
    );
  }

  private construir_payload(id_estado: number): ReferenciaPayload {
    const m = this.referencia_model();
    return {
      id_aten: m.atencion_id,
      cod_ipress_origen: m.cod_ipress_origen ?? 0,
      cod_ipress_destino: m.cod_ipress_destino ?? 0,
      id_persona_personal: m.id_persona_personal ?? 0,
      id_tipo_tte: m.id_tipo_tte,
      id_cie10: m.id_cie10,
      id_estado,
      id_area: m.id_area_destino,
      fecha_referencia: m.fecha_referencia,
      nro_referencia: m.nro_referencia,
      motivo_referencia: m.motivo_referencia,
      prioridad: m.prioridad,
      resumen_caso_clinico: m.resumen_caso_clinico,
      nombre_contacto: m.nombre_contacto,
      telefono_contacto: m.telefono_contacto,
      examenes: m.examenes,
    };
  }
}
