import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ContadorRegistros } from '../../interfaces/contador-registros.interface';
import type { ComponentSize } from '../../interfaces/util.interface';
import { StatusCircleComponent } from '../status-circle/status-circle.component';

@Component({
  selector: 'app-contador-registros',
  standalone: true,
  imports: [StatusCircleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contador-registros.component.html',
  styleUrl: './contador-registros.component.scss',
})
export class ContadorRegistrosComponent {
  readonly contadores = input.required<readonly ContadorRegistros[]>();
  readonly size = input<ComponentSize>('sm');
  readonly separacion = input('1rem');

  readonly contadores_visibles = computed(() =>
    this.contadores().filter((contador) => contador.visible !== false),
  );
}
