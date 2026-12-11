import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AccionSeleccionMultiple } from '../../interfaces/acciones-seleccion-multiple.interface';
import type { ComponentSize } from '../../interfaces/util.interface';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-acciones-seleccion-multiple',
  standalone: true,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './acciones-seleccion-multiple.component.html',
  styleUrl: './acciones-seleccion-multiple.component.scss',
})
export class AccionesSeleccionMultipleComponent {
  readonly cantidad = input(0);
  readonly texto_singular = input('seleccionado');
  readonly texto_plural = input('seleccionados');
  readonly mostrar_contador = input(true);
  readonly acciones = input.required<readonly AccionSeleccionMultiple[]>();
  readonly size = input<ComponentSize>('sm');
  readonly disabled = input(false);
  readonly procesando = input(false);
  readonly alineacion = input<'start' | 'center' | 'end'>('start');
  readonly ocultar_sin_seleccion = input(false);
  readonly accion = output<AccionSeleccionMultiple>();

  protected readonly acciones_visibles = computed(() => this.acciones().filter((accion) => accion.visible !== false));
  protected readonly mostrar_barra = computed(() => !this.ocultar_sin_seleccion() || this.cantidad() > 0);

  protected seleccionar_accion(accion: AccionSeleccionMultiple): void {
    if (this.disabled() || this.procesando() || accion.disabled || accion.loading || !this.acciones_visibles().includes(accion)) {
      return;
    }

    this.accion.emit(accion);
  }
}
