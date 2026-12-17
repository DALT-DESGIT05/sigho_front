import {ChangeDetectionStrategy, Component,computed, effect, input,signal} from '@angular/core';
import {ImageLazyComponent,TipoImagenLazy} from '../image-lazy/image-lazy.component';

@Component({
  selector: 'app-patient-identity',
  standalone: true,
  imports: [ImageLazyComponent],
  templateUrl: './patient-identity.component.html',
  styleUrl: './patient-identity.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.app-patient-identity--vertical]': 'vertical()','[class.app-patient-identity--clinical]': "variant() === 'clinical'"
  }
})

export class PatientIdentityComponent {

  readonly identificador = input.required<string>();
  readonly nombre = input.required<string>();
  readonly historia = input<string | number | null>(null);
  readonly codigoAfiliado = input<string | null>(null);
  readonly parentesco = input<string | null>(null);
  readonly hcNsa = input<string | null>(null);
  readonly nsaLetra = input<string | null>(null);
  readonly estadoAfiliacion = input<string | null>(null);
  readonly esAfiliadoInput = input<boolean | null>(null);
  readonly mostrarAfiliacion = input(false);
  readonly situacion = input<string | null>(null);
  readonly codSitu = input<number | null>(null);
  readonly tipoImagen = input<TipoImagenLazy>('afiliado');
  readonly etiqueta = input('Paciente');
  readonly vertical = input(false);

  // NUEVA VARIANTE

  readonly variant = input<'default' | 'clinical'>('default');
  readonly condicionesEspeciales =input<string[] | string | null>(null);
  readonly fotoAlt = computed(() => `Foto de ${this.nombre()}`  );
  readonly fotoNoDisponible = signal(false);
  readonly listaCondicionesEspeciales = computed<string[]>(() => {

    const raw = this.condicionesEspeciales();

    if (!raw) return [];

    if (Array.isArray(raw)) {
      return raw.filter(Boolean);
    }

    return [raw].filter(Boolean);
  });

  readonly esAfiliado = computed(() => {

    const estado = this.estadoAfiliacion()?.toUpperCase()?.trim();

    if (estado === 'AFILIADO') return true;
    if (estado === 'NO AFILIADO' || estado === 'DESAFILIADO' ||estado === 'INACTIVO') {
      return false;
    }

    const esAfiliado = this.esAfiliadoInput();

    if (esAfiliado !== null) {
      return esAfiliado;
    }

    return Boolean(this.codigoAfiliado());
  });

  readonly textoAfiliacion = computed(() => {

    if (this.estadoAfiliacion()) {
      return this.estadoAfiliacion()!;
    }

    return this.esAfiliado()? 'AFILIADO': 'NO AFILIADO';
  });

  readonly etiquetaAfiliado = computed(() => {

    const paren = this.parentesco()?.toUpperCase()?.trim();
    const esTitular =!paren ||paren === 'TITULAR' || paren === 'T' ||paren === 'A';

    return esTitular? 'AFILIADO IAFAS - FOSFAP (TITULAR)': 'AFILIADO IAFAS - FOSFAP (DEPENDIENTE)';
  });

  constructor() {

    effect(() => {
      this.identificador();
      this.tipoImagen();
      this.fotoNoDisponible.set(false);
    });
  }

  marcarFotoNoDisponible(): void {
    this.fotoNoDisponible.set(true);
  }
}
