import { ImagenPipe } from '../../pipes/imagen.pipe';
import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-card',
  imports: [
    ImagenPipe,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss',
})
export class CardComponent {

  readonly imageSrc = input('');
  readonly altText = input('Descripción de la imagen');
  readonly title = input('');

  readonly routerLink = input<string | null>(null);
  readonly useClick = input(false);
  readonly clickEvent = output<void>();

  readonly variant = input<
    'default' |
    'modalidad' |
    'especialidad' |
    'navegacion' |
    'navegacion-vertical' |
    'dashboard'
  >('default');

  readonly compacto = input(false);

  readonly mostrarSeleccionar = input(false);
  readonly elevacion = input(false);

  readonly descripcion = input('');
  readonly seleccionado = input(false);

  // Etiqueta opcional para tarjetas de dashboard
  readonly etiqueta = input('');

  onCardClick(): void {
    if (this.useClick()) {
      this.clickEvent.emit();
    }
  }
}
