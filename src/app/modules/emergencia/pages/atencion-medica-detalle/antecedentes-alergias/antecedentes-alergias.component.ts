import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { Observable, finalize, of } from 'rxjs';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import {
  AutoCompleteComponent,
  AutoCompleteDataSource,
  AutoCompleteLookup,
} from '../../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { SelectComponent, SelectValue } from '../../../../../components/select/select.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import { MESSAGE_CONFIRMATION_DEFAULT, TITLE_MODAL } from '../../../../../config/constants';
import {
  AlergiaContexto,
  AlergiaPaciente,
  RegistrarAlergiaRequest,
} from '../../../../../interfaces/emergencia/alergia.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../../interfaces/util.interface';
import { AlergiaService } from '../../../../../services/emergencia/alergia.service';
import { UtilService } from '../../../../../services/util.service';

export interface AlergiaFormValue {
  tipo_id: number | null;
  sustancia_id: number | null;
  gravedad_id: number | null;
  via_administracion_id: number | null;
  reaccion: string;
  edad_reaccion: string;
  fecha_ultima_reaccion: string;
  descripcion_adicional: string;
}

const CONTEXTO_INICIAL: AlergiaContexto = {
  alergias: [],
  tipos: [],
  sustancias: [],
  gravedades: [],
  vias: [],
};

const FORMULARIO_INICIAL: AlergiaFormValue = {
  tipo_id: null,
  sustancia_id: null,
  gravedad_id: null,
  via_administracion_id: null,
  reaccion: '',
  edad_reaccion: '',
  fecha_ultima_reaccion: '',
  descripcion_adicional: '',
};

const EDAD_MAXIMA_REACCION = 150;
const LONGITUD_MAXIMA_REACCION = 200;
const LONGITUD_MAXIMA_DESCRIPCION = 500;

function obtener_fecha_local_iso(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function construir_payload_alergia(
  atencion_id: number,
  valores: AlergiaFormValue,
  alergia_id: number | null,
): RegistrarAlergiaRequest {
  const edad_limpia = valores.edad_reaccion.trim();
  const payload: RegistrarAlergiaRequest = {
    atencion_id,
    sustancia_id: valores.sustancia_id!,
    gravedad_id: valores.gravedad_id!,
    via_administracion_id: valores.via_administracion_id,
    reaccion: valores.reaccion.trim() || null,
    edad_reaccion: edad_limpia === '' ? null : Number(edad_limpia),
    fecha_ultima_reaccion: valores.fecha_ultima_reaccion.trim() || null,
    descripcion_adicional: valores.descripcion_adicional.trim() || null,
  };

  if (alergia_id !== null) {
    payload.alergia_id = alergia_id;
  }

  return payload;
}

function mapear_alergia_a_formulario(alergia: AlergiaPaciente): AlergiaFormValue {
  return {
    tipo_id: alergia.tipo_id,
    sustancia_id: alergia.sustancia_id,
    gravedad_id: alergia.gravedad_id,
    via_administracion_id: alergia.via_administracion_id,
    reaccion: alergia.reaccion ?? '',
    edad_reaccion: alergia.edad_reaccion?.toString() ?? '',
    fecha_ultima_reaccion: alergia.fecha_ultima_reaccion ?? '',
    descripcion_adicional: alergia.descripcion_adicional ?? '',
  };
}

@Component({
  selector: 'app-antecedentes-alergias',
  standalone: true,
  imports: [
    FormsModule,
    AlertDialogComponent,
    AutoCompleteComponent,
    ButtonComponent,
    InputDateComponent,
    InputTextComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './antecedentes-alergias.component.html',
  styleUrl: './antecedentes-alergias.component.scss',
})
export class AntecedentesAlergiasComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  readonly atencionId = input.required<number>();
  readonly habilitado = input(false);
  readonly alergiasChange = output<AlergiaPaciente[]>();

  private readonly alergiaService = inject(AlergiaService);
  private readonly utilService = inject(UtilService);
  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly fecha_maxima_hoy = obtener_fecha_local_iso();
  readonly contexto = signal<AlergiaContexto>(CONTEXTO_INICIAL);
  readonly alergia_model = signal<AlergiaFormValue>({ ...FORMULARIO_INICIAL });
  readonly alergia_form = form(this.alergia_model, (schema) => {
    required(schema.tipo_id, { message: 'Seleccione un tipo de alérgeno.' });
    required(schema.sustancia_id, { message: 'Seleccione una sustancia.' });
    required(schema.gravedad_id, { message: 'Seleccione la gravedad.' });
    required(schema.reaccion, { message: 'Ingrese la reacción producida.' });
    maxLength(schema.reaccion, LONGITUD_MAXIMA_REACCION, {
      message: `Máximo ${LONGITUD_MAXIMA_REACCION} caracteres.`,
    });
    maxLength(schema.descripcion_adicional, LONGITUD_MAXIMA_DESCRIPCION, {
      message: `Máximo ${LONGITUD_MAXIMA_DESCRIPCION} caracteres.`,
    });
    validate(schema.edad_reaccion, ({ value }) => {
      const texto = String(value() ?? '').trim();
      if (texto === '') {
        return null;
      }
      const numero = Number(texto);
      if (!Number.isInteger(numero) || numero < 0 || numero > EDAD_MAXIMA_REACCION) {
        return {
          kind: 'rango_edad',
          message: `La edad debe estar entre 0 y ${EDAD_MAXIMA_REACCION} años.`,
        };
      }
      return null;
    });
    validate(schema.fecha_ultima_reaccion, ({ value }) => {
      const fecha = String(value() ?? '').trim();
      if (fecha !== '' && fecha > this.fecha_maxima_hoy) {
        return {
          kind: 'fecha_futura',
          message: 'La fecha no puede ser mayor a hoy.',
        };
      }
      return null;
    });
  });

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly mostrar_errores = signal(false);
  readonly alergia_editando = signal<number | null>(null);

  readonly alergias = computed(() => this.contexto().alergias);
  readonly sustanciasFiltradas = computed(() => {
    const tipoId = this.alergia_model().tipo_id;
    const alergiaEditando = this.alergia_editando();
    const registradas = new Set(
      this.alergias()
        .filter((alergia) => alergia.alergia_id !== alergiaEditando)
        .map((alergia) => alergia.sustancia_id),
    );
    return this.contexto().sustancias.filter(
      (sustancia) => sustancia.tipo_id === tipoId && !registradas.has(sustancia.sustancia_id),
    );
  });

  readonly formularioValido = computed(() => this.alergia_form().valid());

  readonly columnas: TableColumn<AlergiaPaciente>[] = [
    { key: 'tipo_nombre', label: 'TIPO' },
    { key: 'sustancia_nombre', label: 'SUSTANCIA' },
    { key: 'gravedad_nombre', label: 'GRAVEDAD' },
    {
      key: 'via_administracion_nombre',
      label: 'VÍA',
      formatter: (valor) => String(valor ?? '-'),
    },
    { key: 'reaccion', label: 'REACCIÓN', formatter: (valor) => String(valor ?? '-') },
    {
      key: 'fecha_ultima_reaccion',
      label: 'ÚLTIMA REACCIÓN',
      formatter: (valor) => String(valor ?? '-'),
    },
    {
      key: 'descripcion_adicional',
      label: 'DETALLE',
      formatter: (valor) => String(valor ?? '-'),
    },
  ];

  readonly acciones: TableRowAction<AlergiaPaciente>[] = [
    {
      id: 'editar',
      icon: 'fa-solid fa-pen-to-square',
      color: 'primary',
      iconOnly: true,
      title: 'Editar alergia',
    },
    {
      id: 'eliminar',
      icon: 'fa-solid fa-trash-can',
      color: 'danger',
      iconOnly: true,
      title: 'Eliminar alergia',
    },
  ];

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    if (this.cargando()) {
      return;
    }
    this.cargando.set(true);
    this.alergiaService
      .obtener_alergias(this.atencionId())
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.establecerContexto(data),
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(error.message ?? 'No se pudieron consultar las alergias.'),
      });
  }

  private normalizarTexto(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  private filtrarLista<T extends { nombre: string }>(
    lista: readonly T[],
    termino: string,
  ): Observable<readonly T[]> {
    const query = this.normalizarTexto(termino);
    if (!query) {
      return of(lista);
    }
    return of(lista.filter((item) => this.normalizarTexto(item.nombre).includes(query)));
  }

  private obtener_por_id<T>(
    lista: readonly T[],
    campo: keyof T,
    valor: unknown,
  ): Observable<T | null> {
    const id = Number(valor);
    return of(lista.find((item) => item[campo] === id) ?? null);
  }

  readonly buscar_tipos_datasource: AutoCompleteDataSource<AlergiaContexto['tipos'][number]> = (
    termino,
  ) => this.filtrarLista(this.contexto().tipos, termino);

  readonly obtener_tipo: AutoCompleteLookup<AlergiaContexto['tipos'][number]> = (valor) =>
    this.obtener_por_id(this.contexto().tipos, 'tipo_id', valor);

  readonly buscar_sustancias_datasource: AutoCompleteDataSource<
    AlergiaContexto['sustancias'][number]
  > = (termino) => this.filtrarLista(this.sustanciasFiltradas(), termino);

  readonly obtener_sustancia: AutoCompleteLookup<
    AlergiaContexto['sustancias'][number]
  > = (valor) => this.obtener_por_id(this.contexto().sustancias, 'sustancia_id', valor);

  readonly buscar_vias_datasource: AutoCompleteDataSource<AlergiaContexto['vias'][number]> = (
    termino,
  ) => this.filtrarLista(this.contexto().vias, termino);

  readonly obtener_via: AutoCompleteLookup<AlergiaContexto['vias'][number]> = (valor) =>
    this.obtener_por_id(this.contexto().vias, 'via_administracion_id', valor);

  actualizarSeleccion(
    campo: 'tipo_id' | 'sustancia_id' | 'gravedad_id' | 'via_administracion_id',
    valor: SelectValue,
  ): void {
    const numero = valor === null || valor === '' ? null : Number(valor);
    this.alergia_model.update((actual) => ({
      ...actual,
      [campo]: Number.isNaN(numero) ? null : numero,
      ...(campo === 'tipo_id' ? { sustancia_id: null } : {}),
    }));
  }

  actualizarTexto(
    campo: 'reaccion' | 'edad_reaccion' | 'fecha_ultima_reaccion' | 'descripcion_adicional',
    valor: string | number | Date | null | undefined,
  ): void {
    const texto =
      valor instanceof Date
        ? `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}`
        : valor == null
          ? ''
          : String(valor);
    this.alergia_model.update((actual) => ({ ...actual, [campo]: texto }));
  }

  error_campo(campo: keyof AlergiaFormValue): string {
    const control = this.alergia_form[campo]();
    if (!control.invalid()) {
      return '';
    }
    if (!control.touched() && !this.mostrar_errores()) {
      return '';
    }
    return control.errors()[0]?.message ?? 'Campo inválido.';
  }

  cancelar_edicion(): void {
    this.alergia_editando.set(null);
    this.alergia_model.set({ ...FORMULARIO_INICIAL });
    this.alergia_form().reset();
    this.mostrar_errores.set(false);
  }

  async guardar(): Promise<void> {
    this.mostrar_errores.set(true);
    if (!this.habilitado() || !this.formularioValido() || this.guardando()) {
      return;
    }

    const alergiaId = this.alergia_editando();
    const confirmado = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: TITLE_MODAL,
      mensaje: MESSAGE_CONFIRMATION_DEFAULT,
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    const request = construir_payload_alergia(this.atencionId(), this.alergia_model(), alergiaId);

    this.guardando.set(true);
    const operacion =
      alergiaId === null
        ? this.alergiaService.guardar_alergia(request)
        : this.alergiaService.actualizar_alergia({ ...request, alergia_id: alergiaId });

    operacion.pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data, message }) => {
        this.establecerContexto(data);
        this.cancelar_edicion();
        this.utilService.mostrar_alerta(
          message ??
            (alergiaId === null
              ? 'Alergia registrada correctamente.'
              : 'Alergia actualizada correctamente.'),
          'success',
        );
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(error.message ?? 'No se pudo registrar la alergia.'),
    });
  }

  manejar_accion(evento: TableActionEvent<AlergiaPaciente>): void {
    if (evento.action === 'editar') {
      this.editar(evento.row);
      return;
    }

    if (evento.action === 'eliminar') {
      void this.eliminar(evento.row);
    }
  }

  editar(alergia: AlergiaPaciente): void {
    this.alergia_editando.set(alergia.alergia_id);
    this.alergia_model.set(mapear_alergia_a_formulario(alergia));
    this.mostrar_errores.set(false);
  }

  async eliminar(alergia: AlergiaPaciente): Promise<void> {
    if (!this.habilitado() || this.guardando()) {
      return;
    }

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar alergia?',
      mensaje: `¿Está seguro de eliminar la alergia a ${alergia.sustancia_nombre}?`,
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.guardando.set(true);
    this.alergiaService
      .eliminar_alergia(this.atencionId(), alergia.alergia_id)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.establecerContexto(data);
          if (this.alergia_editando() === alergia.alergia_id) {
            this.cancelar_edicion();
          }
          this.utilService.mostrar_alerta(
            message ?? 'Alergia eliminada correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(error.message ?? 'No se pudo eliminar la alergia.'),
      });
  }

  private establecerContexto(contexto: AlergiaContexto): void {
    this.contexto.set(contexto);
    this.alergiasChange.emit(contexto.alergias);
  }
}
