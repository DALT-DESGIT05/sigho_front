import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';

import { ButtonComponent } from '../../../../../../components/button/button.component';
import { EstadoClinicoComponent } from '../../../../../../components/estado-clinico/estado-clinico.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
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
  imports: [CommonModule, ButtonComponent, EstadoClinicoComponent, InputTextComponent, TextAreaComponent],
  templateUrl: './tab-enfermedad-v2.component.html',
  styleUrl: './tab-enfermedad-v2.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabEnfermedadV2Component {
  readonly habilitado = input(true);
  readonly cargando = input(false);
  readonly guardando = input(false);

  readonly mostrarSeleccionarTodos = input(true);
  readonly estadoOcultaDetalle = input('CONSERVADO');

  readonly sintomasCatalogo = input<readonly string[]>(SINTOMAS_PRINCIPALES_DEFAULT);
  readonly unidadesTiempo = input<readonly string[]>(UNIDADES_TIEMPO_DEFAULT);
  readonly estadosFunciones = input<readonly EstadoFuncionBiologicaV2[]>(ESTADOS_FUNCIONES_DEFAULT);
  readonly funcionesIniciales = input<readonly FuncionBiologicaItemV2[]>(FUNCIONES_BIOLOGICAS_DEFAULT);

  readonly guardar = output<EnfermedadActualV2Payload>();

  readonly motivo_consulta = signal('');
  readonly tiempo_valor = signal<number | null>(null);
  readonly tiempo_unidad = signal('Días');
  readonly sintomas_seleccionados = signal<string[]>([]);
  readonly detalle_adicional = signal('');
  readonly funciones = linkedSignal<FuncionBiologicaItemV2[]>(() =>
    this.funcionesIniciales().map((item) => ({ ...item })),
  );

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

  emitir_guardado(): void {
    if (!this.habilitado() || this.guardando()) return;
    this.guardar.emit({
      motivo_consulta: this.motivo_consulta().trim(),
      tiempo_enfermedad_valor: this.tiempo_valor(),
      tiempo_enfermedad_unidad: this.tiempo_unidad(),
      sintomas_principales: this.sintomas_seleccionados(),
      detalle_adicional: this.detalle_adicional().trim(),
      funciones_biologicas: this.funciones(),
    });
  }
}
