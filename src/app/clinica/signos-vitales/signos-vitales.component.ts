import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CardGeneralComponent } from '../../components/card-general/card-general.component';
import { InputGroupComponent } from '../../components/input-group/input-group.component';
import { InputTextComponent } from '../../components/input-text/input-text.component';
import { LabelComponent } from '../../components/label/label.component';
import { ProgressBarsComponent } from '../../components/progress-bars/progress-bars.component';
import { PaletteColor } from '../../interfaces/util.interface';
import { AlertaClinicaSigno } from '../../modules/emergencia/pages/registro-triaje/domain/triaje-evaluador-clinico.service';
import { CampoSignoVital as CampoRangoSignoVital } from '../../modules/emergencia/utils/rango-signo-vital.util';

export type VitalSignControl = 'pa' | 'peso' | 'talla' | 'imc' | 'temperatura' | 'saturacion' | 'fc' | 'fr';

export interface CampoSignoVital {
  control: VitalSignControl;
  label: string;
  title: string;
  unit: string;
  colClass: string;
  type: 'text' | 'number';
  step?: number;
}

export interface ValoresSignosVitales {
  paSistolica: string;
  paDiastolica: string;
  peso: string;
  talla: string;
  imc: string;
  temperatura: string;
  saturacion: string;
  fc: string;
  fr: string;
  eva: string;
}

@Component({
  selector: 'app-signos-vitales',
  imports: [
    CardGeneralComponent,
    InputGroupComponent,
    InputTextComponent,
    LabelComponent,
    ProgressBarsComponent,
  ],
  templateUrl: './signos-vitales.component.html',
  styleUrl: './signos-vitales.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignosVitalesComponent {
  readonly valores = input.required<ValoresSignosVitales>();
  readonly campos = input.required<readonly CampoSignoVital[]>();
  readonly alertas = input<readonly AlertaClinicaSigno[]>([]);
  readonly errorGeneral = input<string>('');
  readonly clasificacionImc = input<string>('');
  readonly estadoEva = input<PaletteColor>('success');
  readonly descripcionEva = input<string>('');

  readonly rangoSublabel = input.required<(campo: CampoRangoSignoVital) => string>();
  readonly rangoPlaceholder = input.required<(campo: CampoRangoSignoVital) => string>();
  readonly estadoPresion = input.required<(tipo: 'sistolica' | 'diastolica') => PaletteColor>();
  readonly estadoSigno = input.required<(control: VitalSignControl) => PaletteColor>();
  readonly clasesBarra = input.required<(color: PaletteColor) => string>();

  readonly signoCambiado = output<{ campo: CampoRangoSignoVital; valor: string | number | null | undefined }>();
  readonly signoSalido = output<CampoRangoSignoVital>();
  readonly evaCambiado = output<Event>();
  readonly evaInputCambiado = output<Event>();
  readonly evaSalido = output<void>();
}
