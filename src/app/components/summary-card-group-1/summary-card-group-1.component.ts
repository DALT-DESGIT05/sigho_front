import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export interface SummaryCardGroup1Item {
  label: string;
  value: string | number | null | undefined;
  icon?: string;
  badgeClass?: string;
  valueClass?: string;
  inlineBadges?: {
    text: string;
    class: string;
  }[];
  actionIcon?: string;
  actionLabel?: string;
  onAction?: () => void;
}

@Component({
  selector: 'app-summary-card-group-1',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './summary-card-group-1.component.html',
  styleUrl: './summary-card-group-1.component.scss',
})
export class SummaryCardGroup1Component {
  readonly titulo = input('Datos encontrados');
  readonly fotoUrl = input<string | null>(null);
  readonly mostrarFoto = input(true);
  readonly mostrarContenedor = input(true);
  readonly itemsIzquierda = input<SummaryCardGroup1Item[]>([]);
  readonly itemsCentro = input<SummaryCardGroup1Item[]>([]);
  readonly itemsDerecha = input<SummaryCardGroup1Item[]>([]);
  readonly itemsExtra = input<SummaryCardGroup1Item[]>([]);
  readonly itemsCabeceraFilas = input<SummaryCardGroup1Item[][]>([]);
  readonly itemCabecera = input<SummaryCardGroup1Item | null>(null);
}
