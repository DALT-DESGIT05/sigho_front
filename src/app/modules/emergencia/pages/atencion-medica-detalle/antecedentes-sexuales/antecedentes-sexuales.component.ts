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
import { form, maxLength, required } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { SelectComponent, SelectValue } from '../../../../../components/select/select.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import {
  AntecedenteRepSex,
  AntecedenteRepSexContexto,
  RegistrarAntecedenteRepSexRequest,
} from '../../../../../interfaces/emergencia/antecedente-rep-sex.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../../interfaces/util.interface';
import { AntecedenteRepSexService } from '../../../../../services/emergencia/antecedente-rep-sex.service';
import { UtilService } from '../../../../../services/util.service';

export interface AntecedenteRepSexFormValue {
  id_ciclo: number | null;
  id_orien_sex: number | null;
  id_resul_pap: number | null;
  id_met_anticon: number | null;
  id_resul_mamograf: number | null;
  fur: string;
  dur_ciclo: string;
  dur_mes: string;
  gestas: string;
  partos: string;
  abortos: string;
  hijos_vivos: string;
  ult_par_abor: string;
  desea_embarazo: boolean;
  tiempo_uso_met: string;
  comentario: string;
  fecha_ult_pap: string;
  obs_ginecologica: string;
  ini_vida_sex: string;
  parejas_sex: string;
  acti_sex_actual: boolean;
  uso_preservativo: boolean;
  ets: boolean;
  obs_sexuales: string;
}

interface AntecedenteRepSexFila extends AntecedenteRepSex {
  actividad_texto: string;
}

type CampoNumeroTexto =
  | 'dur_ciclo'
  | 'dur_mes'
  | 'gestas'
  | 'partos'
  | 'abortos'
  | 'hijos_vivos'
  | 'tiempo_uso_met'
  | 'ini_vida_sex'
  | 'parejas_sex'
  | 'fur'
  | 'ult_par_abor'
  | 'fecha_ult_pap'
  | 'comentario'
  | 'obs_ginecologica'
  | 'obs_sexuales';

type CampoSelect =
  | 'id_ciclo'
  | 'id_orien_sex'
  | 'id_resul_pap'
  | 'id_met_anticon'
  | 'id_resul_mamograf';

type CampoBooleano = 'desea_embarazo' | 'acti_sex_actual' | 'uso_preservativo' | 'ets';

const CONTEXTO_INICIAL: AntecedenteRepSexContexto = {
  antecedentes_rep_sex: [],
  ciclos: [],
  orientaciones: [],
  resultados_pap: [],
  metodos_anticonceptivos: [],
  resultados_mamografia: [],
};

const FORMULARIO_INICIAL: AntecedenteRepSexFormValue = {
  id_ciclo: null,
  id_orien_sex: null,
  id_resul_pap: null,
  id_met_anticon: null,
  id_resul_mamograf: null,
  fur: '',
  dur_ciclo: '',
  dur_mes: '',
  gestas: '',
  partos: '',
  abortos: '',
  hijos_vivos: '',
  ult_par_abor: '',
  desea_embarazo: false,
  tiempo_uso_met: '',
  comentario: '',
  fecha_ult_pap: '',
  obs_ginecologica: '',
  ini_vida_sex: '',
  parejas_sex: '',
  acti_sex_actual: false,
  uso_preservativo: false,
  ets: false,
  obs_sexuales: '',
};

function obtener_fecha_local_iso(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function entero_o_nulo(valor: string): number | null {
  const limpio = valor.trim();
  return limpio ? Number(limpio) : null;
}

function construir_payload_rep_sex(
  atencion_id: number,
  valores: AntecedenteRepSexFormValue,
  antecedente_rep_sex_id: number | null,
): RegistrarAntecedenteRepSexRequest {
  const payload: RegistrarAntecedenteRepSexRequest = {
    atencion_id,
    id_ciclo: valores.id_ciclo ?? 0,
    id_orien_sex: valores.id_orien_sex ?? 0,
    id_resul_pap: valores.id_resul_pap,
    id_met_anticon: valores.id_met_anticon,
    id_resul_mamograf: valores.id_resul_mamograf,
    fur: valores.fur.trim() || null,
    dur_ciclo: entero_o_nulo(valores.dur_ciclo),
    dur_mes: entero_o_nulo(valores.dur_mes),
    gestas: entero_o_nulo(valores.gestas),
    partos: entero_o_nulo(valores.partos),
    abortos: entero_o_nulo(valores.abortos),
    hijos_vivos: entero_o_nulo(valores.hijos_vivos),
    ult_par_abor: valores.ult_par_abor.trim() || null,
    desea_embarazo: valores.desea_embarazo ? 1 : 0,
    tiempo_uso_met: entero_o_nulo(valores.tiempo_uso_met),
    comentario: valores.comentario.trim() || null,
    fecha_ult_pap: valores.fecha_ult_pap.trim() || null,
    obs_ginecologica: valores.obs_ginecologica.trim() || null,
    ini_vida_sex: entero_o_nulo(valores.ini_vida_sex),
    parejas_sex: entero_o_nulo(valores.parejas_sex),
    acti_sex_actual: valores.acti_sex_actual ? 1 : 0,
    uso_preservativo: valores.uso_preservativo ? 1 : 0,
    ets: valores.ets ? 1 : 0,
    obs_sexuales: valores.obs_sexuales.trim() || null,
  };

  if (antecedente_rep_sex_id !== null) {
    payload.antecedente_rep_sex_id = antecedente_rep_sex_id;
  }

  return payload;
}

function mapear_rep_sex_a_formulario(item: AntecedenteRepSex): AntecedenteRepSexFormValue {
  return {
    id_ciclo: item.id_ciclo,
    id_orien_sex: item.id_orien_sex,
    id_resul_pap: item.id_resul_pap,
    id_met_anticon: item.id_met_anticon,
    id_resul_mamograf: item.id_resul_mamograf,
    fur: item.fur ?? '',
    dur_ciclo: item.dur_ciclo !== null ? String(item.dur_ciclo) : '',
    dur_mes: item.dur_mes !== null ? String(item.dur_mes) : '',
    gestas: item.gestas !== null ? String(item.gestas) : '',
    partos: item.partos !== null ? String(item.partos) : '',
    abortos: item.abortos !== null ? String(item.abortos) : '',
    hijos_vivos: item.hijos_vivos !== null ? String(item.hijos_vivos) : '',
    ult_par_abor: item.ult_par_abor ?? '',
    desea_embarazo: Number(item.desea_embarazo) === 1,
    tiempo_uso_met: item.tiempo_uso_met !== null ? String(item.tiempo_uso_met) : '',
    comentario: item.comentario ?? '',
    fecha_ult_pap: item.fecha_ult_pap ?? '',
    obs_ginecologica: item.obs_ginecologica ?? '',
    ini_vida_sex: item.ini_vida_sex !== null ? String(item.ini_vida_sex) : '',
    parejas_sex: item.parejas_sex !== null ? String(item.parejas_sex) : '',
    acti_sex_actual: Number(item.acti_sex_actual) === 1,
    uso_preservativo: Number(item.uso_preservativo) === 1,
    ets: Number(item.ets) === 1,
    obs_sexuales: item.obs_sexuales ?? '',
  };
}

@Component({
  selector: 'app-antecedentes-sexuales',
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
  templateUrl: './antecedentes-sexuales.component.html',
  styleUrl: './antecedentes-sexuales.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AntecedentesSexualesComponent implements OnInit {
  private readonly antecedenteRepSexService = inject(AntecedenteRepSexService);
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
  readonly contexto = signal<AntecedenteRepSexContexto>(CONTEXTO_INICIAL);

  readonly formulario_model = signal<AntecedenteRepSexFormValue>({ ...FORMULARIO_INICIAL });

  readonly formulario = form(this.formulario_model, (schema) => {
    required(schema.id_ciclo, { message: 'Seleccione el ciclo menstrual.' });
    required(schema.id_orien_sex, { message: 'Seleccione la orientación sexual.' });
    maxLength(schema.comentario, 100, {
      message: 'El comentario no puede superar los 100 caracteres.',
    });
    maxLength(schema.obs_ginecologica, 200, {
      message: 'La observación ginecológica no puede superar los 200 caracteres.',
    });
    maxLength(schema.obs_sexuales, 200, {
      message: 'La observación sexual no puede superar los 200 caracteres.',
    });
  });

  readonly registros = computed<AntecedenteRepSexFila[]>(() =>
    this.contexto().antecedentes_rep_sex.map((item) => ({
      ...item,
      actividad_texto: Number(item.acti_sex_actual) === 1 ? 'Sí' : 'No',
    })),
  );

  readonly columnas: TableColumn<AntecedenteRepSexFila>[] = [
    { key: 'ciclo_nombre', label: 'Ciclo' },
    { key: 'orientacion_nombre', label: 'Orientación' },
    { key: 'fur', label: 'FUR', align: 'center' },
    { key: 'gestas', label: 'G', align: 'center' },
    { key: 'partos', label: 'P', align: 'center' },
    { key: 'abortos', label: 'A', align: 'center' },
    { key: 'hijos_vivos', label: 'HV', align: 'center' },
    { key: 'metodo_anticonceptivo_nombre', label: 'Anticonceptivo' },
    { key: 'actividad_texto', label: 'Act. Sexual', align: 'center' },
    { key: 'fecha_registro', label: 'Registro' },
  ];

  readonly acciones: TableRowAction<AntecedenteRepSexFila>[] = [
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
    this.antecedenteRepSexService
      .obtener_antecedentes_rep_sex(this.atencionId())
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.contexto.set(data ?? CONTEXTO_INICIAL),
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudieron cargar los antecedentes reproductivos/sexuales.',
          ),
      });
  }

  actualizar_select(campo: CampoSelect, valor: SelectValue): void {
    const id = valor === null || valor === undefined || valor === '' ? null : Number(valor);
    this.formulario_model.update((actual) => ({
      ...actual,
      [campo]: id,
    }));
  }

  actualizar_texto(
    campo: CampoNumeroTexto,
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

  actualizar_booleano(campo: CampoBooleano, checked: boolean): void {
    this.formulario_model.update((actual) => ({
      ...actual,
      [campo]: checked,
    }));
  }

  error_campo(campo: keyof AntecedenteRepSexFormValue): string {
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
    const payload = construir_payload_rep_sex(
      this.atencionId(),
      this.formulario_model(),
      editando_id,
    );

    this.guardando.set(true);
    const peticion$ =
      editando_id !== null
        ? this.antecedenteRepSexService.actualizar_antecedente_rep_sex(
            payload as RegistrarAntecedenteRepSexRequest & { antecedente_rep_sex_id: number },
          )
        : this.antecedenteRepSexService.guardar_antecedente_rep_sex(payload);

    peticion$.pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data, message }) => {
        this.contexto.set(data ?? CONTEXTO_INICIAL);
        this.cancelar_edicion();
        this.utilService.mostrar_alerta(
          message ??
            (editando_id !== null
              ? 'Antecedente reproductivo/sexual actualizado correctamente.'
              : 'Antecedente reproductivo/sexual registrado correctamente.'),
          'success',
        );
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(
          error.message ?? 'No se pudo guardar el antecedente reproductivo/sexual.',
        ),
    });
  }

  manejar_accion(evento: TableActionEvent<AntecedenteRepSexFila>): void {
    if (evento.action === 'editar') {
      this.editar(evento.row);
      return;
    }

    if (evento.action === 'eliminar') {
      void this.eliminar(evento.row);
    }
  }

  editar(item: AntecedenteRepSexFila): void {
    this.antecedente_editando.set(item.antecedente_rep_sex_id);
    this.formulario_model.set(mapear_rep_sex_a_formulario(item));
    this.mostrar_errores.set(false);
  }

  async eliminar(item: AntecedenteRepSexFila): Promise<void> {
    if (!this.habilitado() || this.guardando()) {
      return;
    }

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar antecedente reproductivo/sexual?',
      mensaje: `¿Está seguro de eliminar el registro (${item.ciclo_nombre} / ${item.orientacion_nombre})?`,
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.guardando.set(true);
    this.antecedenteRepSexService
      .eliminar_antecedente_rep_sex(this.atencionId(), item.antecedente_rep_sex_id)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.contexto.set(data ?? CONTEXTO_INICIAL);
          if (this.antecedente_editando() === item.antecedente_rep_sex_id) {
            this.cancelar_edicion();
          }
          this.utilService.mostrar_alerta(
            message ?? 'Antecedente reproductivo/sexual eliminado correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo eliminar el antecedente reproductivo/sexual.',
          ),
      });
  }
}
