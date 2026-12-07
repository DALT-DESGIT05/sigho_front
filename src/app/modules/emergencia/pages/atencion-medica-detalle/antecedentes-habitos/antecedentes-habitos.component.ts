import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { SelectComponent, SelectValue } from '../../../../../components/select/select.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import {
  AntecedenteHabito,
  AntecedenteHabitoContexto,
  RegistrarAntecedenteHabitoRequest,
} from '../../../../../interfaces/emergencia/antecedente-habito.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../../interfaces/util.interface';
import { AntecedenteHabitoService } from '../../../../../services/emergencia/antecedente-habito.service';
import { UtilService } from '../../../../../services/util.service';

export interface AntecedenteHabitoFormValue {
  id_habitos: number | null;
  tiempo_consumo: string;
  fecha_inicio_consu: string;
  fecha_termino_cons: string;
  ind_act_realiza: boolean;
  observacion: string;
}

interface AntecedenteHabitoFila extends AntecedenteHabito {
  tiempo_texto: string;
  actual_texto: string;
}

const CONTEXTO_INICIAL: AntecedenteHabitoContexto = {
  antecedentes_habitos: [],
  habitos: [],
};

const FORMULARIO_INICIAL: AntecedenteHabitoFormValue = {
  id_habitos: null,
  tiempo_consumo: '',
  fecha_inicio_consu: '',
  fecha_termino_cons: '',
  ind_act_realiza: false,
  observacion: '',
};

const TIEMPO_MAXIMO = 150;
const LONGITUD_MAXIMA_OBSERVACION = 100;

function obtener_fecha_local_iso(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function construir_payload_habito(
  atencion_id: number,
  valores: AntecedenteHabitoFormValue,
  antecedente_habito_id: number | null,
): RegistrarAntecedenteHabitoRequest {
  const tiempo_limpio = valores.tiempo_consumo.trim();
  const payload: RegistrarAntecedenteHabitoRequest = {
    atencion_id,
    id_habitos: valores.id_habitos ?? 0,
    tiempo_consumo: tiempo_limpio ? Number(tiempo_limpio) : null,
    fecha_inicio_consu: valores.fecha_inicio_consu.trim() || null,
    fecha_termino_cons: valores.fecha_termino_cons.trim() || null,
    ind_act_realiza: valores.ind_act_realiza ? 1 : 0,
    observacion: valores.observacion.trim() || null,
  };

  if (antecedente_habito_id !== null) {
    payload.antecedente_habito_id = antecedente_habito_id;
  }

  return payload;
}

function mapear_habito_a_formulario(habito: AntecedenteHabito): AntecedenteHabitoFormValue {
  return {
    id_habitos: habito.id_habitos,
    tiempo_consumo: habito.tiempo_consumo !== null ? String(habito.tiempo_consumo) : '',
    fecha_inicio_consu: habito.fecha_inicio_consu ?? '',
    fecha_termino_cons: habito.fecha_termino_cons ?? '',
    ind_act_realiza: Number(habito.ind_act_realiza) === 1,
    observacion: habito.observacion ?? '',
  };
}

@Component({
  selector: 'app-antecedentes-habitos',
  standalone: true,
  imports: [
    AlertDialogComponent,
    ButtonComponent,
    InputDateComponent,
    InputTextComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
  ],
  templateUrl: './antecedentes-habitos.component.html',
  styleUrl: './antecedentes-habitos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AntecedentesHabitosComponent implements OnInit {
  private readonly antecedenteHabitoService = inject(AntecedenteHabitoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly utilService = inject(UtilService);

  readonly atencionId = input.required<number>();
  readonly habilitado = input(false);

  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly fecha_maxima_hoy = obtener_fecha_local_iso();
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly mostrar_errores = signal(false);
  readonly antecedente_editando = signal<number | null>(null);
  readonly contexto = signal<AntecedenteHabitoContexto>(CONTEXTO_INICIAL);

  readonly formulario_model = signal<AntecedenteHabitoFormValue>({ ...FORMULARIO_INICIAL });

  readonly formulario = form(this.formulario_model, (schema) => {
    required(schema.id_habitos, { message: 'Seleccione el hábito.' });
    maxLength(schema.observacion, LONGITUD_MAXIMA_OBSERVACION, {
      message: 'La observación no puede superar los 100 caracteres.',
    });
    validate(schema.tiempo_consumo, ({ value }) => {
      const texto = value().trim();
      if (!texto) {
        return null;
      }

      const numero = Number(texto);
      if (!Number.isInteger(numero) || numero < 0 || numero > TIEMPO_MAXIMO) {
        return {
          kind: 'tiempo_consumo',
          message: 'El tiempo de consumo debe ser un entero entre 0 y 150.',
        };
      }

      return null;
    });
    validate(schema.fecha_termino_cons, ({ value }) => {
      const fin = value().trim();
      const inicio = this.formulario_model().fecha_inicio_consu.trim();
      if (fin && inicio && fin < inicio) {
        return {
          kind: 'fecha_termino_cons',
          message: 'La fecha de término no puede ser menor que la fecha de inicio.',
        };
      }

      return null;
    });
  });

  readonly habitos_registrados = computed<AntecedenteHabitoFila[]>(() =>
    this.contexto().antecedentes_habitos.map((item) => ({
      ...item,
      tiempo_texto: item.tiempo_consumo !== null ? `${item.tiempo_consumo} años` : '—',
      actual_texto: Number(item.ind_act_realiza) === 1 ? 'Sí' : 'No',
    })),
  );

  readonly columnas: TableColumn<AntecedenteHabitoFila>[] = [
    { key: 'habito_nombre', label: 'Hábito' },
    { key: 'tiempo_texto', label: 'Tiempo', align: 'center' },
    { key: 'fecha_inicio_consu', label: 'Inicio', align: 'center' },
    { key: 'fecha_termino_cons', label: 'Término', align: 'center' },
    { key: 'actual_texto', label: 'Actual', align: 'center' },
    { key: 'observacion', label: 'Observación' },
    { key: 'fecha_registro', label: 'Registro' },
  ];

  readonly acciones: TableRowAction<AntecedenteHabitoFila>[] = [
    {
      id: 'editar',
      label: 'Editar',
      icon: 'fa-solid fa-pen-to-square',
      color: 'primary',
      disabled: () => !this.habilitado() || this.guardando(),
    },
    {
      id: 'eliminar',
      label: 'Eliminar',
      icon: 'fa-solid fa-trash',
      color: 'danger',
      disabled: () => !this.habilitado() || this.guardando(),
    },
  ];

  ngOnInit(): void {
    this.cargar_antecedentes();
  }

  cargar_antecedentes(): void {
    this.cargando.set(true);
    this.antecedenteHabitoService
      .obtener_antecedentes_habitos(this.atencionId())
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.contexto.set(data ?? CONTEXTO_INICIAL),
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudieron cargar los antecedentes de hábitos.',
          ),
      });
  }

  actualizar_habito(valor: SelectValue): void {
    const id_habitos =
      valor === null || valor === undefined || valor === '' ? null : Number(valor);
    this.formulario_model.update((actual) => ({
      ...actual,
      id_habitos,
    }));
  }

  actualizar_texto(
    campo: 'tiempo_consumo' | 'fecha_inicio_consu' | 'fecha_termino_cons' | 'observacion',
    valor: string | number | Date | null | undefined,
  ): void {
    let texto = '';
    if (valor instanceof Date) {
      texto = valor.toISOString().slice(0, 10);
    } else if (valor !== null && valor !== undefined) {
      texto = String(valor);
    }

    this.formulario_model.update((actual) => ({
      ...actual,
      [campo]: texto,
    }));
  }

  actualizar_actual(checked: boolean): void {
    this.formulario_model.update((actual) => ({
      ...actual,
      ind_act_realiza: checked,
    }));
  }

  error_campo(campo: keyof AntecedenteHabitoFormValue): string {
    if (!this.mostrar_errores()) {
      return '';
    }

    const fieldState = this.formulario[campo]();
    return fieldState.invalid() ? (fieldState.errors()[0]?.message ?? '') : '';
  }

  cancelar_edicion(): void {
    this.antecedente_editando.set(null);
    this.formulario_model.set({ ...FORMULARIO_INICIAL });
    this.mostrar_errores.set(false);
  }

  guardar(): void {
    if (!this.habilitado() || this.guardando()) {
      return;
    }

    this.mostrar_errores.set(true);
    if (this.formulario().invalid()) {
      return;
    }

    const editando_id = this.antecedente_editando();
    const payload = construir_payload_habito(
      this.atencionId(),
      this.formulario_model(),
      editando_id,
    );

    this.guardando.set(true);
    const peticion$ =
      editando_id !== null
        ? this.antecedenteHabitoService.actualizar_antecedente_habito(
            payload as RegistrarAntecedenteHabitoRequest & { antecedente_habito_id: number },
          )
        : this.antecedenteHabitoService.guardar_antecedente_habito(payload);

    peticion$.pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data, message }) => {
        this.contexto.set(data ?? CONTEXTO_INICIAL);
        this.cancelar_edicion();
        this.utilService.mostrar_alerta(
          message ??
            (editando_id !== null
              ? 'Antecedente de hábito actualizado correctamente.'
              : 'Antecedente de hábito registrado correctamente.'),
          'success',
        );
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(
          error.message ?? 'No se pudo guardar el antecedente de hábito.',
        ),
    });
  }

  manejar_accion(evento: TableActionEvent<AntecedenteHabitoFila>): void {
    if (evento.action === 'editar') {
      this.editar(evento.row);
      return;
    }

    if (evento.action === 'eliminar') {
      void this.eliminar(evento.row);
    }
  }

  editar(habito: AntecedenteHabitoFila): void {
    this.antecedente_editando.set(habito.antecedente_habito_id);
    this.formulario_model.set(mapear_habito_a_formulario(habito));
    this.mostrar_errores.set(false);
  }

  async eliminar(habito: AntecedenteHabitoFila): Promise<void> {
    if (!this.habilitado() || this.guardando()) {
      return;
    }

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar antecedente de hábito?',
      mensaje: `¿Está seguro de eliminar el hábito ${habito.habito_nombre}?`,
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.guardando.set(true);
    this.antecedenteHabitoService
      .eliminar_antecedente_habito(this.atencionId(), habito.antecedente_habito_id)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.contexto.set(data ?? CONTEXTO_INICIAL);
          if (this.antecedente_editando() === habito.antecedente_habito_id) {
            this.cancelar_edicion();
          }
          this.utilService.mostrar_alerta(
            message ?? 'Antecedente de hábito eliminado correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo eliminar el antecedente de hábito.',
          ),
      });
  }
}
