import { ChangeDetectionStrategy, Component, input, output, signal, viewChild } from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { AlergiaPaciente } from '../../../../../interfaces/emergencia/triaje.interface';
import { AntecedentesAlergiasComponent } from '../antecedentes-alergias/antecedentes-alergias.component';
import { AntecedentesFamiliaresComponent } from '../antecedentes-familiares/antecedentes-familiares.component';
import { AntecedentesHabitosComponent } from '../antecedentes-habitos/antecedentes-habitos.component';
import { AntecedentesSexualesComponent } from '../antecedentes-sexuales/antecedentes-sexuales.component';

export type AntecedenteTab = 'alergias' | 'familiares' | 'habitos' | 'sexuales';

@Component({
  selector: 'app-antecedentes',
  standalone: true,
  imports: [
    ModalComponent,
    AntecedentesAlergiasComponent,
    AntecedentesFamiliaresComponent,
    AntecedentesHabitosComponent,
    AntecedentesSexualesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './antecedentes.component.html',
  styleUrl: './antecedentes.component.scss',
})
export class AntecedentesComponent {
  readonly atencionId = input.required<number>();
  readonly habilitado = input(false);
  readonly alergiasChange = output<AlergiaPaciente[]>();

  private readonly modal = viewChild<ModalComponent>('modal');

  readonly modalAbierto = signal(false);
  readonly tabActivo = signal<AntecedenteTab>('alergias');

  abrir(tab: AntecedenteTab = 'alergias'): void {
    this.tabActivo.set(tab);
    this.modalAbierto.set(true);
    this.modal()?.open();
  }

  cambiarTab(tab: AntecedenteTab): void {
    this.tabActivo.set(tab);
  }

  cerrar(): void {
    this.modalAbierto.set(false);
  }
}
