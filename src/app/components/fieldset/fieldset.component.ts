import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
} from '@angular/core';
import { ComponentSize, PaletteColor } from '../../interfaces/util.interface';

@Component({
  selector: 'app-fieldset',
  standalone: true,
  templateUrl: './fieldset.component.html',
  styleUrl: './fieldset.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldsetComponent {
  readonly titulo = input('');
  readonly icono = input('');
  readonly color = input<PaletteColor>('secondary');
  readonly size = input<ComponentSize>('md');
  readonly variant = input<'outline' | 'soft'>('outline');
  readonly show_legend = input(true);
  readonly collapsible = input(false);
  readonly collapsed = model(false);
  readonly disabled = input(false);
  readonly body_class = input('');
  readonly clases = input('');
  readonly legend_class = input('');
  readonly legend_align = input<'start' | 'center' | 'end'>('start');

  // Without a visible toggle, content must remain reachable.
  readonly esta_contraido = computed(() => this.collapsible() && this.show_legend() && this.collapsed());
  readonly clases_contenedor = computed(() =>
    `app-fieldset app-fieldset--${this.color()} app-fieldset--${this.size()} app-fieldset--${this.variant()} app-fieldset--${this.legend_align()} ${this.clases()}`
  );

  alternar(): void {
    if (this.disabled() || !this.collapsible() || !this.show_legend()) {
      return;
    }

    this.collapsed.update((valor) => !valor);
  }
}
