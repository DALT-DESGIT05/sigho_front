import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input
} from '@angular/core';

export type CardGeneralHeaderVariant =
  | 'default'
  | 'institucional';

@Component({
  selector: 'app-card-general',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-general.component.html',
  styleUrl: './card-general.component.scss',
})
export class CardGeneralComponent {

  readonly title = input('');
  readonly titulo = input('');

  readonly showHeader = input(true);
  readonly showFooter = input(false);

  readonly headerClass = input('');
  readonly bodyClass = input('');
  readonly footerClass = input('');

  readonly elevacion = input(false);

  // ==========================================
  // VARIANTES DEL ENCABEZADO
  // ==========================================

  readonly headerVariant =
    input<CardGeneralHeaderVariant>('default');

  readonly subtitulo = input('');
  readonly icono = input('');

  // ==========================================
  // PROPIEDADES COMPUTADAS
  // ==========================================

  readonly resolvedTitle = computed(
    () => this.titulo() || this.title()
  );

  readonly headerClasses = computed(() => [
    'card-header',
    'app-card-general__header',
    this.headerVariant() === 'institucional'
      ? 'app-card-general__header--institucional'
      : '',
    this.headerClass()
  ].filter(Boolean).join(' '));

}
