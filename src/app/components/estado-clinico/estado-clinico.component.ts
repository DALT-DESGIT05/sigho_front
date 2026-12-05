import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type EstadoClinicoColor = 'success' | 'warning' | 'danger' | 'primary' | 'secondary';

export interface EstadoClinicoOpcion {
  codigo: string;
  nombre: string;
  color?: EstadoClinicoColor;
}

@Component({
  selector: 'app-estado-clinico',
  standalone: true,
  templateUrl: './estado-clinico.component.html',
  styleUrl: './estado-clinico.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoClinicoComponent {
  readonly opciones = input.required<readonly EstadoClinicoOpcion[]>();
  readonly valor = input<string | null>(null);
  readonly disabled = input(false);
  readonly ariaLabel = input('Estado clínico');

  readonly valorChange = output<string>();

  seleccionar(codigo: string): void {
    if (this.disabled()) return;
    this.valorChange.emit(codigo);
  }
}
