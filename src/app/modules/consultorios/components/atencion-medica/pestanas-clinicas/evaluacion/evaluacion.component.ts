import {ChangeDetectionStrategy,Component,computed,inject,input,signal, viewChild} from '@angular/core';
import {FormBuilder,FormControl,ReactiveFormsModule,Validators} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { FieldsetComponent } from '../../../../../../components/fieldset/fieldset.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { RadioComponent } from '../../../../../../components/radio/radio.component';
import { CheckComponent } from '../../../../../../components/check/check.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../../components/label/label.component';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';
import { UtilService } from '../../../../../../services/util.service';
import { PaletteColor } from '../../../../../../interfaces/util.interface';

@Component({
  selector: 'app-evaluacion',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            FieldsetComponent,
            InputTextComponent,
            TextAreaComponent,
            RadioComponent,
            CheckComponent,
            ButtonComponent,
            LabelComponent,
            AlertDialogComponent
          ],
  templateUrl: './evaluacion.component.html',
  styleUrl: './evaluacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EvaluacionComponent {

  // DEPENDENCIAS

  private readonly fb = inject(FormBuilder);
  private readonly util = inject(UtilService);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  readonly edad = input<number | undefined>(undefined);
  readonly sexo = input<string>('');
  readonly guardando = signal(false);
  readonly modoExamenRegional =signal<'estructurado' | 'texto'>('estructurado');
  readonly formulario = this.fb.group({

    temperatura: this.fb.control<string | number | null>(null, Validators.min(0)),
    presion_sistolica: this.fb.control<string | number | null>(null, Validators.min(0)),
    presion_diastolica: this.fb.control<string | number | null>(null, Validators.min(0)),
    frecuencia_cardiaca: this.fb.control<string | number | null>(null, Validators.min(0)),
    frecuencia_respiratoria: this.fb.control<string | number | null>(null, Validators.min(0) ),
    saturacion: this.fb.control<string | number | null>(null, [Validators.min(0),Validators.max(100)]),
    glasgow: this.fb.control<string | number | null>(null, [Validators.min(3),Validators.max(15),Validators.pattern(/^\d+$/)]),
    peso: this.fb.control<string | number | null>(null, Validators.min(0)),
    talla: this.fb.control<string | number | null>(null, Validators.min(0)),
    perimetro_abdominal: this.fb.control<string | number | null>( null, Validators.min(0)),
    examen_clinico: this.fb.nonNullable.control(''),
    examen_regional_texto: this.fb.nonNullable.control('')

  });

  // VALORES REACTIVOS DEL FORMULARIO

  private readonly valores = toSignal(
    this.formulario.valueChanges,{initialValue: this.formulario.getRawValue()}
  );

  // COLORES DE SIGNOS VITALES

  readonly colorTemperatura = computed<PaletteColor>(() =>
    this.util.temperature_status(
      this.valores().temperatura,
      this.edad()
    )
  );

  readonly colorSistolica = computed<PaletteColor>(() =>
    this.util.systolic_status(
      this.valores().presion_sistolica,
      this.edad()
    )
  );

  readonly colorDiastolica = computed<PaletteColor>(() =>
    this.util.diastolic_status(
      this.valores().presion_diastolica,
      this.edad()
    )
  );

  readonly colorFrecuenciaCardiaca = computed<PaletteColor>(() =>
    this.util.heart_rate_status(
      this.valores().frecuencia_cardiaca,
      this.edad()
    )
  );

  readonly colorFrecuenciaRespiratoria = computed<PaletteColor>(() =>
    this.util.respiratory_rate_status(
      this.valores().frecuencia_respiratoria,
      this.edad()
    )
  );

  readonly colorSaturacion = computed<PaletteColor>(() => {

    const valor = this.valores().saturacion;
    const numero = this.util.clear_number(valor);

    if (numero < 0 || numero > 100) {
      return 'secondary';
    }

    return this.util.saturation_status(valor);

  });

  readonly colorGlasgow = computed<PaletteColor>(() => {

    const valor = this.valores().glasgow;
    const numero = this.util.clear_number(valor);

    if (!Number.isInteger(numero) || numero < 3 || numero > 15) {
      return 'secondary';
    }

    return this.util.glasgow_status(valor);

  });

  // PERÍMETRO ABDOMINAL

  readonly colorPerimetroAbdominal = computed<PaletteColor>(() => {

    const edad = this.edad();
    const sexo = this.util.to_upper(this.sexo());

    if ( edad === undefined ||edad < 18 || !['F', 'M', 'FEMENINO', 'MASCULINO'].includes(sexo)) {
      return 'secondary';
    }

    return this.util.abdominal_perimeter_status(
      this.valores().perimetro_abdominal, sexo
    );

  });

  // CÁLCULO DEL IMC

  readonly imc = computed(() => {

    const peso = this.util.clear_number(this.valores().peso);
    const talla = this.util.clear_number(this.valores().talla);

    if (peso <= 0 || talla <= 0) {
      return null;
    }

    const resultado = this.util.calculate_imc( peso,talla / 100);

    return resultado !== null && Number.isFinite(Number(resultado))? resultado: null;

  });

  readonly colorImc = computed<PaletteColor>(() => {

    const edad = this.edad();

    if (edad === undefined || edad < 18) {
      return 'secondary';
    }

    return this.util.imc_status(this.imc());

  });

  readonly descripcionImc = computed(() => {

    const edad = this.edad();

    if (edad === undefined || edad < 18) {
      return '';
    }

    return this.util.imc_descripcion(this.imc());

  });

  // LEYENDA DE COLORES

  readonly leyendaColores: {color: PaletteColor; texto: string;}[] = [
    { color: 'secondary', texto: 'Sin registro' },
    { color: 'success', texto: 'Normal' },
    { color: 'warning', texto: 'Advertencia' },
    { color: 'danger', texto: 'Alerta' }
  ];

  // ESTADOS DEL EXAMEN REGIONAL

  readonly estadosExamen = [

    {
      value: 'conservado',
      label: 'Conservado',
      label_corto: 'Conserv.',
      color: 'success'
    },
    {
      value: 'patologico',
      label: 'Patológico',
      label_corto: 'Patológ.',
      color: 'danger'
    },
    {
      value: 'no_evaluado',
      label: 'No evaluado',
      label_corto: 'No eval.',
      color: 'secondary'
    }

  ] as const;

  // EXÁMENES REGIONALES

  readonly examenesRegionales = [

    {
      id: 'cabeza_cuello',
      label: 'Cabeza y cuello',
      icon: 'fa-solid fa-head-side-virus',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'cavidad_oral',
      label: 'Cavidad oral',
      icon: 'fa-solid fa-tooth',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'aparato_respiratorio',
      label: 'Aparato respiratorio',
      icon: 'fa-solid fa-lungs',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'aparato_cardiovascular',
      label: 'Aparato cardiovascular',
      icon: 'fa-solid fa-heart-pulse',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'aparato_digestivo',
      label: 'Aparato digestivo',
      icon: 'fa-solid fa-staff-snake',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'abdomen',
      label: 'Abdomen',
      icon: 'fa-solid fa-person',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'aparato_genitourinario',
      label: 'Aparato genitourinario',
      icon: 'fa-solid fa-droplet',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'examen_prostata',
      label: 'Examen de próstata',
      icon: 'fa-solid fa-notes-medical',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'examen_pelvico',
      label: 'Examen pélvico',
      icon: 'fa-solid fa-notes-medical',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'aparato_locomotor',
      label: 'Aparato locomotor / Extremidades',
      icon: 'fa-solid fa-bone',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'examen_torax',
      label: 'Examen de tórax',
      icon: 'fa-solid fa-x-ray',
      control: new FormControl('', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    }

  ];

  // CAMBIAR MODO DEL EXAMEN REGIONAL

  seleccionarModo(modo: 'estructurado' | 'texto'): void {

    this.modoExamenRegional.set(modo);

  }

  // SELECCIONAR ESTADO INDIVIDUAL

  seleccionarEstado(control: FormControl<string>,estado: string): void {

    if (!this.estadosExamen.some(item => item.value === estado)) {
      return;
    }

    control.setValue(estado);

  }

  // SELECCIÓN GENERAL

  seleccionarTodosExamenes(estado: string): void {

    if (!this.estadosExamen.some(item => item.value === estado)) {
      return;
    }

    this.examenesRegionales.forEach(examen => {examen.control.setValue(estado);});

  }

  todosExamenesSeleccionados(estado: string): boolean {

    return this.examenesRegionales.every(examen => examen.control.value === estado);

  }

  seleccionGeneral(estado: string, checked: boolean): void {

    if (checked) {

      this.seleccionarTodosExamenes(estado);

    } else {

      this.examenesRegionales.forEach(examen => {

        if (examen.control.value === estado) {examen.control.setValue('');}

      });

    }

  }

  // CONSISTENCIA DE PRESIÓN ARTERIAL

  presionArterialValida(): boolean {

    const datos = this.formulario.getRawValue();
    const sistolica = this.util.clear_number(datos.presion_sistolica);
    const diastolica = this.util.clear_number(datos.presion_diastolica);

    if (!sistolica || !diastolica) {
      return true;
    }

    return sistolica > diastolica;

  }

  // VALIDACIÓN GENERAL

  puedeGuardar(): boolean {

    if (this.guardando()) {
      return false;
    }

    if (this.formulario.invalid) {
      return false;
    }

    if (!this.presionArterialValida()) {
      return false;
    }

    const datos = this.formulario.getRawValue();

    // Examen clínico obligatorio
    if (!datos.examen_clinico.trim()) {
      return false;
    }

    // Examen regional en texto libre
    if (this.modoExamenRegional() === 'texto') {
      return datos.examen_regional_texto.trim().length > 0;
    }

    // Examen regional estructurado
    return this.examenesRegionales.every(examen => {

      const estado = examen.control.value;

      if (!this.estadosExamen.some(item => item.value === estado)) {
        return false;
      }

      if (estado === 'patologico' || estado === 'no_evaluado') {
        return examen.observacion.value.trim().length > 0;
      }

      return true;

    });

  }

  // GUARDAR EVALUACIÓN

  async guardar(): Promise<void> {

    if (!this.puedeGuardar()) {

      this.formulario.markAllAsTouched();
      return;

    }

    this.guardando.set(true);

    try {

      const valores = this.formulario.getRawValue();
      const datos = {...valores,
        imc: this.imc(),
        modo_examen_regional: this.modoExamenRegional(),
        examen_regional_texto:this.modoExamenRegional() === 'texto'? valores.examen_regional_texto.trim() : '',
        examenes_regionales:this.modoExamenRegional() === 'estructurado' ? this.examenesRegionales.map(examen => (
              {

                id: examen.id,
                estado: examen.control.value,
                observacion: examen.control.value !== 'conservado'? examen.observacion.value.trim(): ''

              })):[]

      };

      // REGISTRO SIMULADO
      // PENDIENTE INTEGRACIÓN CON BACKEND

      console.log('Evaluación médica:', datos);

      await new Promise<void>( resolve => setTimeout(resolve, 600));
      await this.alerta().open({

        tipo: 'success',
        diseno: 'centrado',
        variante: 'estandar',
        encabezado: 'SIGHO · OPERACIÓN EXITOSA',
        titulo: 'Registro guardado',
        mensaje: 'Registro de evaluación de prueba realizado correctamente.',
        imagen: 'icono_de_aceptacion'

      });

    } catch (error) {

      console.error('Error al guardar evaluación:', error);

      await this.alerta().open({

        tipo: 'error',
        titulo: 'Error al guardar',
        mensaje: 'No se pudo guardar la evaluación médica.'

      });

    } finally {

      this.guardando.set(false);

    }

  }

}
