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
import { FormsModule } from '@angular/forms';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { Observable, finalize, map } from 'rxjs';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { AutoCompleteComponent } from '../../../../../components/auto-complete/auto-complete.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { SelectComponent, SelectValue } from '../../../../../components/select/select.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { TextAreaComponent } from '../../../../../components/text-area/text-area.component';
import {
  AntecedenteFamiliar,
  AntecedenteFamiliarContexto,
  RegistrarAntecedenteFamiliarRequest,
} from '../../../../../interfaces/emergencia/antecedente-familiar.interface';
import { DiagnosticoCatalogo } from '../../../../../interfaces/emergencia/diagnostico.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../../interfaces/util.interface';
import { AntecedenteFamiliarService } from '../../../../../services/emergencia/antecedente-familiar.service';
import { DiagnosticoService } from '../../../../../services/emergencia/diagnostico.service';
import { UtilService } from '../../../../../services/util.service';

export interface AntecedenteFamiliarFormValue {
  id_parentesco: number | null;
  id_cie10: number | null;
  edad_fam: string;
  ind_antc_siginf: boolean;
  comentario: string;
}

interface AntecedenteFamiliarFila extends AntecedenteFamiliar {
  significativo_texto: string;
  edad_texto: string;
}

const CONTEXTO_INICIAL: AntecedenteFamiliarContexto = {
  antecedentes_familiares: [],
  parentescos: [],
};

const FORMULARIO_INICIAL: AntecedenteFamiliarFormValue = {
  id_parentesco: null,
  id_cie10: null,
  edad_fam: '',
  ind_antc_siginf: false,
  comentario: '',
};

const EDAD_MAXIMA = 150;
const LONGITUD_MAXIMA_COMENTARIO = 500;

function construir_payload_antecedente_familiar(
  atencion_id: number,
  valores: AntecedenteFamiliarFormValue,
  antecedente_familiar_id: number | null,
): RegistrarAntecedenteFamiliarRequest {
  const edad_limpia = valores.edad_fam.trim();
  const payload: RegistrarAntecedenteFamiliarRequest = {
    atencion_id,
    id_cie10: valores.id_cie10 ?? 0,
    id_parentesco: valores.id_parentesco ?? 0,
    edad_fam: edad_limpia ? Number(edad_limpia) : null,
    ind_antc_siginf: valores.ind_antc_siginf ? 1 : 0,
    comentario: valores.comentario.trim() || null,
  };

  if (antecedente_familiar_id !== null) {
    payload.antecedente_familiar_id = antecedente_familiar_id;
  }

  return payload;
}

function mapear_antecedente_a_formulario(
  antecedente: AntecedenteFamiliar,
): AntecedenteFamiliarFormValue {
  return {
    id_parentesco: antecedente.id_parentesco,
    id_cie10: antecedente.id_cie10,
    edad_fam: antecedente.edad_fam !== null ? String(antecedente.edad_fam) : '',
    ind_antc_siginf: Number(antecedente.ind_antc_siginf) === 1,
    comentario: antecedente.comentario ?? '',
  };
}

@Component({
  selector: 'app-antecedentes-familiares',
  standalone: true,
  imports: [
    FormsModule,
    AlertDialogComponent,
    AutoCompleteComponent,
    ButtonComponent,
    InputTextComponent,
    LabelComponent,
    SelectComponent,
    TableComponent,
    TextAreaComponent,
  ],
  templateUrl: './antecedentes-familiares.component.html',
  styleUrl: './antecedentes-familiares.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AntecedentesFamiliaresComponent implements OnInit {
  private readonly antecedenteFamiliarService = inject(AntecedenteFamiliarService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly diagnosticoService = inject(DiagnosticoService);
  private readonly utilService = inject(UtilService);

  readonly atencionId = input.required<number>();
  readonly habilitado = input(false);

  private readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly mostrar_errores = signal(false);
  readonly antecedente_editando = signal<number | null>(null);
  readonly contexto = signal<AntecedenteFamiliarContexto>(CONTEXTO_INICIAL);
  readonly diagnostico_seleccionado = signal<DiagnosticoCatalogo | null>(null);

  readonly formulario_model = signal<AntecedenteFamiliarFormValue>({ ...FORMULARIO_INICIAL });

  readonly formulario = form(this.formulario_model, (schema) => {
    required(schema.id_parentesco, { message: 'Seleccione el parentesco.' });
    required(schema.id_cie10, { message: 'Seleccione el diagnóstico CIE-10.' });
    maxLength(schema.comentario, LONGITUD_MAXIMA_COMENTARIO, {
      message: 'El comentario no puede superar los 500 caracteres.',
    });
    validate(schema.edad_fam, ({ value }) => {
      const texto = value().trim();
      if (!texto) {
        return null;
      }

      const numero = Number(texto);
      if (!Number.isInteger(numero) || numero < 0 || numero > EDAD_MAXIMA) {
        return {
          kind: 'edad_fam',
          message: 'La edad debe ser un entero entre 0 y 150.',
        };
      }

      return null;
    });
  });

  readonly antecedentes = computed<AntecedenteFamiliarFila[]>(() =>
    this.contexto().antecedentes_familiares.map((item) => ({
      ...item,
      edad_texto: item.edad_fam !== null ? `${item.edad_fam} años` : '—',
      significativo_texto: Number(item.ind_antc_siginf) === 1 ? 'Sí' : 'No',
    })),
  );

  readonly columnas: TableColumn<AntecedenteFamiliarFila>[] = [
    { key: 'parentesco_nombre', label: 'Parentesco' },
    { key: 'cie10_codigo', label: 'CIE-10' },
    { key: 'cie10_nombre', label: 'Diagnóstico' },
    { key: 'edad_texto', label: 'Edad', align: 'center' },
    { key: 'significativo_texto', label: 'Significativo', align: 'center' },
    { key: 'comentario', label: 'Comentario' },
    { key: 'fecha_registro', label: 'Registro' },
  ];

  readonly acciones: TableRowAction<AntecedenteFamiliarFila>[] = [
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
    this.antecedenteFamiliarService
      .obtener_antecedentes_familiares(this.atencionId())
      .pipe(finalize(() => this.cargando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.contexto.set(data ?? CONTEXTO_INICIAL),
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudieron cargar los antecedentes familiares.',
          ),
      });
  }

  readonly buscar_diagnostico_datasource = (
    termino: string,
  ): Observable<readonly DiagnosticoCatalogo[]> => {
    return this.diagnosticoService
      .buscar_diagnosticos(termino)
      .pipe(map((res) => res.data ?? []));
  };

  mostrar_diagnostico = (diagnostico: DiagnosticoCatalogo): string =>
    `${diagnostico.codigo} - ${diagnostico.descripcion}`;

  seleccionar_diagnostico(diagnostico: DiagnosticoCatalogo): void {
    this.diagnostico_seleccionado.set(diagnostico);
    this.formulario_model.update((actual) => ({
      ...actual,
      id_cie10: diagnostico.cie10_id,
    }));
  }

  quitar_diagnostico_seleccionado(): void {
    this.diagnostico_seleccionado.set(null);
    this.formulario_model.update((actual) => ({
      ...actual,
      id_cie10: null,
    }));
  }

  actualizar_parentesco(valor: SelectValue): void {
    const id_parentesco =
      valor === null || valor === undefined || valor === '' ? null : Number(valor);
    this.formulario_model.update((actual) => ({
      ...actual,
      id_parentesco,
    }));
  }

  actualizar_texto(campo: 'edad_fam' | 'comentario', valor: string | number | null | undefined): void {
    this.formulario_model.update((actual) => ({
      ...actual,
      [campo]: valor !== null && valor !== undefined ? String(valor) : '',
    }));
  }

  actualizar_significativo(checked: boolean): void {
    this.formulario_model.update((actual) => ({
      ...actual,
      ind_antc_siginf: checked,
    }));
  }

  error_campo(campo: keyof AntecedenteFamiliarFormValue): string {
    if (!this.mostrar_errores()) {
      return '';
    }

    const fieldState = this.formulario[campo]();
    return fieldState.invalid() ? (fieldState.errors()[0]?.message ?? '') : '';
  }

  cancelar_edicion(): void {
    this.antecedente_editando.set(null);
    this.diagnostico_seleccionado.set(null);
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
    const payload = construir_payload_antecedente_familiar(
      this.atencionId(),
      this.formulario_model(),
      editando_id,
    );

    this.guardando.set(true);
    const peticion$ =
      editando_id !== null
        ? this.antecedenteFamiliarService.actualizar_antecedente_familiar(
            payload as RegistrarAntecedenteFamiliarRequest & { antecedente_familiar_id: number },
          )
        : this.antecedenteFamiliarService.guardar_antecedente_familiar(payload);

    peticion$.pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ data, message }) => {
        this.contexto.set(data ?? CONTEXTO_INICIAL);
        this.cancelar_edicion();
        this.utilService.mostrar_alerta(
          message ??
            (editando_id !== null
              ? 'Antecedente familiar actualizado correctamente.'
              : 'Antecedente familiar registrado correctamente.'),
          'success',
        );
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(
          error.message ?? 'No se pudo guardar el antecedente familiar.',
        ),
    });
  }

  manejar_accion(evento: TableActionEvent<AntecedenteFamiliarFila>): void {
    if (evento.action === 'editar') {
      this.editar(evento.row);
      return;
    }

    if (evento.action === 'eliminar') {
      void this.eliminar(evento.row);
    }
  }

  editar(antecedente: AntecedenteFamiliarFila): void {
    this.antecedente_editando.set(antecedente.antecedente_familiar_id);
    this.diagnostico_seleccionado.set({
      cie10_id: antecedente.id_cie10,
      codigo: antecedente.cie10_codigo,
      descripcion: antecedente.cie10_nombre,
    });
    this.formulario_model.set(mapear_antecedente_a_formulario(antecedente));
    this.mostrar_errores.set(false);
  }

  async eliminar(antecedente: AntecedenteFamiliarFila): Promise<void> {
    if (!this.habilitado() || this.guardando()) {
      return;
    }

    const confirmado = await this.alertaDialog().open({
      tipo: 'warning',
      titulo: '¿Eliminar antecedente familiar?',
      mensaje: `¿Está seguro de eliminar el antecedente de ${antecedente.parentesco_nombre} (${antecedente.cie10_codigo})?`,
      texto_confirmar: 'Sí, eliminar',
      texto_cancelar: 'Cancelar',
      mostrar_cancelar: true,
    });
    if (!confirmado) {
      return;
    }

    this.guardando.set(true);
    this.antecedenteFamiliarService
      .eliminar_antecedente_familiar(this.atencionId(), antecedente.antecedente_familiar_id)
      .pipe(finalize(() => this.guardando.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data, message }) => {
          this.contexto.set(data ?? CONTEXTO_INICIAL);
          if (this.antecedente_editando() === antecedente.antecedente_familiar_id) {
            this.cancelar_edicion();
          }
          this.utilService.mostrar_alerta(
            message ?? 'Antecedente familiar eliminado correctamente.',
            'success',
          );
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo eliminar el antecedente familiar.',
          ),
      });
  }
}
