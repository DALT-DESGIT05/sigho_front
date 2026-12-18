import { Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { ButtonVariant, OutlineHover } from '../../interfaces/util.interface';

export interface PatientSummaryData {
  paciente?: string | null;
  nombres?: string | null;
  edad?: string | number | null;
  sexo?: string | null;
  grupo_sanquineo?: string | null;
  grupo_sanguineo?: string | null;
  nombre_titular?: string | null;
  titular?: string | null;
  es_titular?: boolean | null;
  parentesco?: string | null;
  telefono?: string | null;
  celular?: string | null;
  email?: string | null;
  dni?: string | number | null;
  estado?: string | null;
  forma_pago?: string | null;
  historia?: string | number | null;
  situacion?: string | null;
  condicion_especial?: string | null;
  foto?: string | null;
  tipo_asegurado?: string | null;
  plan?: string | null;
  upss_atencion?: string | null;
  unidad?: string | null;

}

@Component({
  selector: 'app-patient-summary',
  imports: [ButtonComponent],
  templateUrl: './patient-summary.component.html',
  styleUrl: './patient-summary.component.scss',
})
export class PatientSummaryComponent {

  readonly patient = input.required<PatientSummaryData>();

  // VARIANTE DE DISEÑO
  readonly variant = input<'compact' | 'cards'>('compact');
  readonly compactLayout = input(false);

  // CONTROLES DE VISUALIZACIÓN
  readonly showDemographics = input(true);
  readonly showPhoto = input(true);
  readonly showLabel = input(true);
  readonly showDivider = input(true);
  readonly showAge = input(true);
  readonly showSex = input(true);
  readonly showBloodGroup = input(true);
  readonly showPhone = input(false);
  readonly showEmail = input(false);
  readonly showDni = input(false);
  readonly showStatus = input(false);
  readonly showPaymentMethod = input(false);
  readonly showSituation = input(true);
  readonly showSpecialCondition = input(true);
  readonly showInsuranceType = input(false);
  readonly showUnidad = input(false);
  readonly showPlan = input(false);
  readonly showUpss = input(false);
  readonly showDetailsButton = input(false);
  readonly showResponsible = input(true);
  readonly detailsButtonVariant = input<ButtonVariant>('solid');
  readonly detailsButtonOutlineHover = input<OutlineHover>('fill');

  // PERMISOS DE ACTUALIZACIÓN
  readonly allowPhoneUpdate = input(false);
  readonly allowEmailUpdate = input(false);
  readonly elevacion = input(false);

  // EVENTOS
  readonly phoneUpdate = output<void>();
  readonly emailUpdate = output<void>();
  readonly detailsClick = output<void>();

  // DATOS DEL PACIENTE
  readonly patientName = computed(() =>
    this.value(this.patient().paciente || this.patient().nombres)
  );

  readonly bloodGroup = computed(() =>
    this.value(
      this.patient().grupo_sanquineo ||
      this.patient().grupo_sanguineo,
      'No registrado'
    )
  );

  readonly age = computed(() => {
    const age = this.value(this.patient().edad);

    return age === 'No registrado' || /a(?:\u00f1|n)os/i.test(age)
      ? age
      : `${age} años`;
  });

  readonly responsibleName = computed(() =>
    this.value(
      this.patient().nombre_titular || this.patient().titular,
      'No registrado'
    )
  );

  // CONDICIÓN DE TITULAR
  readonly isHolder = computed(() =>
      this.patient().es_titular === true
    );

    // DESCRIPCIÓN DEL PARENTESCO
  readonly relationship = computed(() => {
    if (this.isHolder()) {
      return 'TITULAR';
    }

    return this.patient().parentesco?.trim().toUpperCase() || null;
  });


  readonly relationshipColor = computed(() =>
    this.isHolder() ? 'info' : 'warning'
  );


  readonly phone = computed(() =>
    this.value(
      this.patient().telefono || this.patient().celular,
      'No registrado'
    )
  );

  // COLOR DE SITUACIÓN DEL AFILIADO
  readonly situationColor = computed(() => {
    const situacion = this.patient().situacion?.trim().toUpperCase();

    switch (situacion) {
      case 'EN RETIRO':
      case 'INACTIVO':
        return 'danger';

      case 'EN ACTIVIDAD':
      case 'ACTIVO':
        return 'success';

      default:
        return 'secondary';
    }
  });

  // COLOR DE CONDICIÓN ESPECIAL
  readonly specialConditionColor = computed(() => {
    const condicion = this.patient().condicion_especial?.trim().toUpperCase();

    switch (condicion) {
      case 'DISCAPACITADO':
        return 'warning';

      case 'DEFENSOR DE LA PATRIA':
        return 'success';

      default:
        return 'secondary';
    }
  });

  // COLOR DEL ESTADO
  readonly statusColor = computed(() => {
    const estado = this.patient().estado?.trim().toUpperCase();

    switch (estado) {
      case 'ACTIVO':
        return 'success';

      case 'INACTIVO':
        return 'danger';

      default:
        return 'secondary';
    }
  });

  value(value: unknown, fallback = 'No registrado'): string {
    const normalized = String(value ?? '').trim();
    return normalized || fallback;
  }
}
