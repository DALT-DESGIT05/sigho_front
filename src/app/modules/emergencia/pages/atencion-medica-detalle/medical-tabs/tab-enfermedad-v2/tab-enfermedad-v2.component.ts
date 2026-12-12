import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, input, linkedSignal, output, signal } from '@angular/core';
import { EvaluacionMedicaData } from '../../../../../../interfaces/emergencia/triaje.interface';
import { PaletteColor } from '../../../../../../interfaces/util.interface';

import { ButtonComponent } from '../../../../../../components/button/button.component';
import { EstadoClinicoComponent } from '../../../../../../components/estado-clinico/estado-clinico.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { LabelComponent } from '../../../../../../components/label/label.component';
import { ProgressBarsComponent } from '../../../../../../components/progress-bars/progress-bars.component';
import {
  ESTADOS_FUNCIONES_DEFAULT,
  EnfermedadActualV2Payload,
  EstadoFuncionBiologicaV2,
  FUNCIONES_BIOLOGICAS_DEFAULT,
  FuncionBiologicaItemV2,
  SINTOMAS_PRINCIPALES_DEFAULT,
  UNIDADES_TIEMPO_DEFAULT,
} from './tab-enfermedad-v2.constants';

export type {
  EnfermedadActualV2Payload,
  EstadoFuncionBiologicaV2,
  FuncionBiologicaItemV2,
} from './tab-enfermedad-v2.constants';

@Component({
  selector: 'app-tab-enfermedad-v2',
  standalone: true,
  imports: [CommonModule, ButtonComponent, EstadoClinicoComponent, InputTextComponent, TextAreaComponent, LabelComponent, ProgressBarsComponent],
  templateUrl: './tab-enfermedad-v2.component.html',
  styleUrl: './tab-enfermedad-v2.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabEnfermedadV2Component {
  readonly habilitado = input(true);
  readonly cargando = input(false);
  readonly guardando = input(false);
  readonly mostrar_guardar = input(true);

  readonly mostrarSeleccionarTodos = input(true);
  readonly estadoOcultaDetalle = input('CONSERVADO');
  readonly formulario = input<EvaluacionMedicaData | null>(null);

  readonly sintomasCatalogo = input<readonly string[]>(SINTOMAS_PRINCIPALES_DEFAULT);
  readonly unidadesTiempo = input<readonly string[]>(UNIDADES_TIEMPO_DEFAULT);
  readonly estadosFunciones = input<readonly EstadoFuncionBiologicaV2[]>(ESTADOS_FUNCIONES_DEFAULT);
  readonly funcionesIniciales = input<readonly FuncionBiologicaItemV2[]>(FUNCIONES_BIOLOGICAS_DEFAULT);
  readonly mostrar_eva = input(false);
  readonly eva_dolor = input(0);
  readonly eva_color = input<PaletteColor>('primary');
  readonly eva_descripcion = input('Sin dolor (0)');
  readonly eva_progress_classes = input('');

  readonly guardar = output<EnfermedadActualV2Payload>();
  readonly evaChange = output<number>();

  reiniciar_formulario(): void {
    this.motivo_consulta.set('');
    this.tiempo_valor.set(null);
    this.tiempo_unidad.set('Días');
    this.sintomas_seleccionados.set([]);
    this.otros_sintomas.set('');
    this.mostrar_otros.set(false);
    this.detalle_adicional.set('');
    this.funciones.set(FUNCIONES_BIOLOGICAS_DEFAULT.map((item) => ({ ...item })));
  }

  readonly motivo_consulta = signal('');
  readonly tiempo_valor = signal<number | null>(null);
  readonly tiempo_unidad = signal('Días');
  readonly sintomas_seleccionados = signal<string[]>([]);
  readonly otros_sintomas = signal('');
  readonly mostrar_otros = signal(false);
  readonly detalle_adicional = signal('');
  readonly funciones = linkedSignal<FuncionBiologicaItemV2[]>(() =>
    this.funcionesIniciales().map((item) => ({ ...item })),
  );

  constructor() {
    effect(() => {
      const form = this.formulario();
      if (!form) return;
      this.motivo_consulta.set(form.motivo_consulta?.trim() ?? '');

      const tiempo = form.tiempo_enfermedad?.trim() ?? '';
      const tiempo_match = tiempo.match(/^(\d+)\s+(.+)$/);
      this.tiempo_valor.set(tiempo_match ? Number(tiempo_match[1]) : null);
      if (tiempo_match) {
        this.tiempo_unidad.set(tiempo_match[2].trim());
      }

      const anamnesis = form.anamnesis?.trim() ?? '';
      const sintomas_guardados = anamnesis
        .replace(/^Síntomas:\s*/i, '')
        .split(' | ')[0]
        .trim()
        .split('\n')
        .filter((linea) => !/^EVA:\s*\d+\/10$/i.test(linea.trim()))
        .join(', ');
      const sintomas = sintomas_guardados.split(',').map((s) => s.trim()).filter(Boolean);
      const catalogo = this.sintomasCatalogo();
      const catalogo_normalizado = new Map(
        catalogo.map((sintoma) => [this.normalizar_texto(sintoma), sintoma]),
      );
      const conocidos = sintomas
        .map((sintoma) => catalogo_normalizado.get(this.normalizar_texto(sintoma)))
        .filter((sintoma): sintoma is string => Boolean(sintoma));
      const otros = sintomas.filter(
        (sintoma) => !catalogo_normalizado.has(this.normalizar_texto(sintoma)),
      );
      this.sintomas_seleccionados.set([...new Set(conocidos)]);
      this.otros_sintomas.set(otros.join(', '));
      this.mostrar_otros.set(otros.length > 0);
      this.detalle_adicional.set(form.relato?.trim() ?? '');
    });
  }

  private normalizar_texto(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();
  }

  readonly todo_conservado = computed(() => {
    const lista = this.funciones();
    const oculta = this.estadoOcultaDetalle();
    return lista.length > 0 && lista.every((f) => f.estado === oculta);
  });

  toggle_sintoma(sintoma: string): void {
    if (!this.habilitado()) return;
    this.sintomas_seleccionados.update((lista) =>
      lista.includes(sintoma) ? lista.filter((s) => s !== sintoma) : [...lista, sintoma],
    );
  }

  toggle_otros(): void {
    if (!this.habilitado()) return;
    this.mostrar_otros.update((visible) => !visible);
  }

  esta_sintoma_seleccionado(sintoma: string): boolean {
    return this.sintomas_seleccionados().includes(sintoma);
  }

  seleccionar_todo_conservado(): void {
    if (!this.habilitado()) return;
    const oculta = this.estadoOcultaDetalle();
    this.funciones.update((lista) =>
      lista.map((item) => ({
        ...item,
        estado: oculta,
        observacion: '',
      })),
    );
  }

  cambiar_estado_funcion(id: string, codigoEstado: string): void {
    if (!this.habilitado()) return;
    const oculta = this.estadoOcultaDetalle();
    this.funciones.update((lista) =>
      lista.map((item) =>
        item.id === id
          ? {
              ...item,
              estado: codigoEstado,
              observacion: codigoEstado === oculta ? '' : item.observacion,
            }
          : item,
      ),
    );
  }

  cambiar_observacion_funcion(id: string, observacion: string): void {
    this.funciones.update((lista) =>
      lista.map((item) => (item.id === id ? { ...item, observacion } : item)),
    );
  }

  mostrar_detalle(estado: string): boolean {
    return estado !== this.estadoOcultaDetalle();
  }

  obtener_payload(): EnfermedadActualV2Payload {
    return {
      motivo_consulta: this.motivo_consulta().trim(),
      tiempo_enfermedad_valor: this.tiempo_valor(),
      tiempo_enfermedad_unidad: this.tiempo_unidad(),
      sintomas_principales: [
        ...this.sintomas_seleccionados(),
        ...(this.otros_sintomas().trim() ? [this.otros_sintomas().trim()] : []),
      ],
      detalle_adicional: this.detalle_adicional().trim(),
      funciones_biologicas: this.funciones(),
    };
  }

  emitir_guardado(): void {
    if (!this.habilitado() || this.guardando()) return;
    this.guardar.emit(this.obtener_payload());
  }
}
