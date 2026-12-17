import {  ChangeDetectionStrategy,  Component,  computed,  inject,  signal,  viewChild} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { FieldsetComponent } from '../../../../../components/fieldset/fieldset.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { ImageLazyComponent } from '../../../../../components/image-lazy/image-lazy.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { UtilService } from '../../../../../services/util.service';
import { PaletteColor } from '../../../../../interfaces/util.interface';

interface PacientePesoTalla {
  historia_clinica: string;
  apellidos_nombres: string;
  situacion: string;
  edad?: number;
}

@Component({
  selector: 'app-peso-talla',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            ModalComponent,
            ButtonComponent,
            FieldsetComponent,
            InputTextComponent,
            ImageLazyComponent,
            AlertDialogComponent
          ],
  templateUrl: './peso-talla.component.html',
  styleUrl: './peso-talla.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PesoTallaComponent {

  private readonly fb = inject(FormBuilder);
  private readonly util = inject(UtilService);

  private readonly modal = viewChild.required(ModalComponent);
  private readonly alerta = viewChild.required(AlertDialogComponent);

  readonly paciente = signal<PacientePesoTalla | null>(null);
  readonly guardando = signal(false);

  readonly formulario = this.fb.group({
    temperatura: this.fb.control<string | number | null>(null, Validators.min(0)),
    presion_sistolica: this.fb.control<string | number | null>(null, Validators.min(0)),
    presion_diastolica: this.fb.control<string | number | null>(null, Validators.min(0) ),
    frecuencia_cardiaca: this.fb.control<string | number | null>(null, Validators.min(0) ),
    frecuencia_respiratoria: this.fb.control<string | number | null>(null, Validators.min(0) ),
    peso: this.fb.control<string | number | null>(null, Validators.min(0)),
    talla: this.fb.control<string | number | null>( null, Validators.min(0) )
  });

  private readonly valores = toSignal(
    this.formulario.valueChanges,
    {
      initialValue: this.formulario.getRawValue()
    }
  );

  private readonly edad_valida = computed(() => {
    const edad = this.paciente()?.edad;
    return edad !== undefined && Number.isFinite(edad) && edad >= 0 ? edad : null;
  });

  readonly colorTemperatura = computed<PaletteColor>(() =>
    this.edad_valida() === null ? 'secondary' : this.util.temperature_status(
      this.valores().temperatura,
      this.edad_valida() ?? undefined
    )
  );

  readonly colorSistolica = computed<PaletteColor>(() =>
    this.edad_valida() === null ? 'secondary' : this.util.systolic_status(
      this.valores().presion_sistolica,
      this.edad_valida() ?? undefined
    )
  );

  readonly colorDiastolica = computed<PaletteColor>(() =>
    this.edad_valida() === null ? 'secondary' : this.util.diastolic_status(
      this.valores().presion_diastolica,
      this.edad_valida() ?? undefined
    )
  );

  readonly colorFrecuenciaCardiaca = computed<PaletteColor>(() =>
    this.edad_valida() === null ? 'secondary' : this.util.heart_rate_status(
      this.valores().frecuencia_cardiaca,
      this.edad_valida() ?? undefined
    )
  );

  readonly colorFrecuenciaRespiratoria = computed<PaletteColor>(() =>
    this.edad_valida() === null ? 'secondary' : this.util.respiratory_rate_status(
      this.valores().frecuencia_respiratoria,
      this.edad_valida() ?? undefined
    )
  );

  readonly imc = computed(() => {

    const peso = this.util.clear_number(this.valores().peso);
    const talla = this.util.clear_number(this.valores().talla);

    if (peso <= 0 || talla <= 0) {
      return null;
    }

    const resultado = this.util.calculate_imc(peso, talla);
    if (resultado === null) {
      return null;
    }
    const imc = Number(resultado);
    return Number.isFinite(imc) ? imc : null;
  });

  readonly colorImc = computed<PaletteColor>(() => {

    const edad = this.edad_valida();

    if (edad === null || edad < 18) {
      return 'secondary';
    }

    return this.util.imc_status(this.imc());
  });

  readonly descripcionImc = computed(() => {

    const edad = this.edad_valida();

    if (edad === null || edad < 18) {
      return '';
    }

    return this.util.imc_descripcion(this.imc());
  });

  readonly leyendaColores: {
    color: PaletteColor;
    texto: string;
  }[] = [
    { color: 'secondary', texto: 'Sin registro o sin clasificar' },
    { color: 'success', texto: 'Normal' },
    { color: 'warning', texto: 'Advertencia' },
    { color: 'danger', texto: 'Alerta' }
  ];

  abrir(paciente: PacientePesoTalla): void {

    console.log('Paciente recibido:', paciente);
    console.log('Edad del paciente:', paciente.edad);

    this.paciente.set(paciente);

    this.formulario.reset();

    this.modal().open();
  }
  cerrar(): void {
    this.modal().close();
  }

  async guardar(): Promise<void> {

    if (this.formulario.invalid || this.guardando()) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);

    try {

      const valores = this.formulario.getRawValue();

      const datos = {
        ...valores,
        imc: this.imc()
      };

      // Registro simulado. Pendiente integración con backend.
      console.log('Paciente:', this.paciente());
      console.log('Peso, talla y signos vitales:', datos);

      this.cerrar();

      await this.alerta().open({
        tipo: 'success',
        diseno: 'centrado',
        variante: 'estandar',
        encabezado: 'SIGHO · OPERACIÓN EXITOSA',
        titulo: 'Registro guardado',
        mensaje: 'Registro de prueba realizado correctamente.',
        imagen: 'icono_de_aceptacion'
      });

    } finally {
      this.guardando.set(false);
    }
  }
}

