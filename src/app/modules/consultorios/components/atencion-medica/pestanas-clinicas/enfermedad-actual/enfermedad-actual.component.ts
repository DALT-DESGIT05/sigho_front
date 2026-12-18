import { Component, signal, viewChild } from '@angular/core';
import { AbstractControl,FormArray,FormControl,FormGroup,ReactiveFormsModule,ValidationErrors, Validators} from '@angular/forms';
import { FieldsetComponent } from '../../../../../../components/fieldset/fieldset.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { CheckComponent } from '../../../../../../components/check/check.component';
import { RadioComponent } from '../../../../../../components/radio/radio.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../../components/label/label.component';
import { AlertDialogComponent } from '../../../../../../components/alert-dialog/alert-dialog.component';

@Component({
  selector: 'app-enfermedad-actual',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            ButtonComponent,
            LabelComponent,
            AlertDialogComponent,
            FieldsetComponent,
            TextAreaComponent,
            InputTextComponent,
            CheckComponent,
            RadioComponent
          ],
  styleUrl: './enfermedad-actual.component.scss',
  templateUrl: './enfermedad-actual.component.html'
})
export class EnfermedadActualComponent {

  readonly guardando = signal(false);
  readonly alerta = viewChild.required(AlertDialogComponent);
  readonly unidadesTiempo = [
    { value: 'horas', label: 'Horas' },
    { value: 'dias', label: 'Días' },
    { value: 'semanas', label: 'Sem.' },
    { value: 'meses', label: 'Meses' },
    { value: 'anios', label: 'Años' }
  ];

  readonly catalogoSintomas = [
    { label: 'Fiebre' },
    { label: 'Tos' },
    { label: 'Cefalea' },
    { label: 'Náuseas' },
    { label: 'Disnea' },
    { label: 'Otros' }
  ];

  readonly estadosFuncion = [
    {
      value: 'conservado',
      label: 'Conservado',
      label_corto: 'Conserv.',
      color: 'success'
    },
    {
      value: 'aumentado',
      label: 'Aumentado',
      label_corto: 'Aument.',
      color: 'warning'
    },
    {
      value: 'disminuido',
      label: 'Disminuido',
      label_corto: 'Dismin.',
      color: 'danger'
    }
  ] as const;

  readonly catalogoFunciones = [
    {
      id: 'apetito',
      label: 'Apetito',
      icon: 'fa-solid fa-utensils',
      estado: 'conservado'
    },
    {
      id: 'sed',
      label: 'Sed',
      icon: 'fa-solid fa-glass-water',
      estado: 'aumentado'
    },
    {
      id: 'sueno',
      label: 'Sueño',
      icon: 'fa-solid fa-moon',
      estado: 'aumentado'
    },
    {
      id: 'orina',
      label: 'Orina',
      icon: 'fa-solid fa-droplet',
      estado: 'disminuido'
    },
    {
      id: 'deposiciones',
      label: 'Deposiciones',
      icon: 'fa-solid fa-clipboard-list',
      estado: 'aumentado'
    },
    {
      id: 'estado_animo',
      label: 'Estado de ánimo',
      icon: 'fa-regular fa-face-smile',
      estado: 'conservado'
    }
  ];


  readonly formulario = new FormGroup({

    motivo_consulta: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required,this.validarTextoRequerido]
    }),

    tiempo_enfermedad: new FormControl('3', {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1),this.validarEnteroPositivo ]
    }),

    unidad_tiempo: new FormControl('dias', {
      nonNullable: true,
      validators: [ Validators.required,
        control => this.validarUnidadTiempo(control)
      ]
    }),

    otros_sintomas: new FormControl('', {
      nonNullable: true
    }),

    detalle_adicional: new FormControl('', {
      nonNullable: true
    }),

    // FORMARRAY DE SÍNTOMAS

    sintomas: new FormArray(

      this.catalogoSintomas.map(sintoma =>

        new FormGroup({

          label: new FormControl(sintoma.label, { nonNullable: true }),
          seleccionado: new FormControl(false, { nonNullable: true})

        })

      ),

      {
        validators: [this.validarSintomas ]
      }

    ),

    // FORMARRAY DE FUNCIONES BIOLÓGICAS

    funciones_biologicas: new FormArray(

      this.catalogoFunciones.map(funcion =>

        new FormGroup({

          id: new FormControl(funcion.id, { nonNullable: true}),
          estado: new FormControl(funcion.estado, {
            nonNullable: true,
            validators: [Validators.required,
              control => this.validarEstadoFuncion(control)
            ]
          }),

          observacion: new FormControl('', { nonNullable: true})},
          {
          validators: [this.validarObservacionFuncion]
        })

      )

    )

  },
  {
    validators: [ this.validarOtrosSintomas]
  });

  // ==========================================
  // ACCESO A LOS FORMARRAY
  // ==========================================

  get sintomasArray() {
    return this.formulario.controls.sintomas;
  }

  get funcionesBiologicasArray() {
    return this.formulario.controls.funciones_biologicas;
  }

  // ==========================================
  // ADAPTADORES PARA EL HTML ACTUAL
  // ==========================================

  readonly sintomas = this.sintomasArray.controls.map(grupo => ({
    label: grupo.controls.label.value,
    control: grupo.controls.seleccionado
  }));

  readonly funcionesBiologicas =
    this.funcionesBiologicasArray.controls.map((grupo, index) => ({

      id: grupo.controls.id.value,
      label: this.catalogoFunciones[index].label,
      icon: this.catalogoFunciones[index].icon,
      control: grupo.controls.estado,
      observacion: grupo.controls.observacion

    }));

  // ==========================================
  // VALIDADORES PERSONALIZADOS
  // ==========================================

  private validarTextoRequerido(control: AbstractControl): ValidationErrors | null {

    const valor = String(control.value ?? '').trim();
    return valor.length > 0 ? null: { textoRequerido: true };

  }

  private validarEnteroPositivo(control: AbstractControl ): ValidationErrors | null {

    const valor = Number(control.value);
    return Number.isFinite(valor) &&
           Number.isInteger(valor) &&valor > 0? null: { enteroPositivo: true };

  }

  private validarUnidadTiempo(control: AbstractControl ): ValidationErrors | null {

    const valido = this.unidadesTiempo.some(unidad => unidad.value === control.value);
    return valido? null: { unidadTiempoInvalida: true };

  }

  private validarEstadoFuncion(control: AbstractControl): ValidationErrors | null {

    const valido = this.estadosFuncion.some(estado => estado.value === control.value);
    return valido ? null: { estadoFuncionInvalido: true };

  }

  // AL MENOS UN SÍNTOMA SELECCIONADO

  private validarSintomas(control: AbstractControl ): ValidationErrors | null {

    if (!(control instanceof FormArray)) {
      return null;
    }

    const seleccionado = control.controls.some(grupo => grupo.get('seleccionado')?.value === true);
    return seleccionado? null: { sintomasRequeridos: true };

  }

  // OTROS SÍNTOMAS: OBSERVACIÓN OBLIGATORIA

  private validarOtrosSintomas( control: AbstractControl): ValidationErrors | null {

    const sintomas = control.get('sintomas');

    if (!(sintomas instanceof FormArray)) {
      return null;
    }

    const otrosSeleccionado = sintomas.controls.some( grupo =>
        grupo.get('label')?.value === 'Otros' &&
        grupo.get('seleccionado')?.value === true
    );

    if (!otrosSeleccionado) {
      return null;
    }

    const descripcion = String(control.get('otros_sintomas')?.value ?? '' ).trim();
    return descripcion.length > 0? null: { otrosSintomasRequeridos: true };

  }

  // OBSERVACIÓN DE FUNCIONES BIOLÓGICAS

  private validarObservacionFuncion(control: AbstractControl): ValidationErrors | null {

    const estado = control.get('estado')?.value;

    if (estado !== 'aumentado' &&
        estado !== 'disminuido') {
      return null;
    }

    const observacion = String( control.get('observacion')?.value ?? '' ).trim();

    return observacion.length > 0? null : { observacionRequerida: true };

  }

  // ==========================================
  // ACCIONES
  // ==========================================

  seleccionarUnidad(unidad: string): void {

    if (!this.unidadesTiempo.some(item => item.value === unidad)) {
      return;
    }

    const control = this.formulario.controls.unidad_tiempo;

    control.setValue(unidad);
    control.markAsDirty();
    control.markAsTouched();

  }

  seleccionarFuncion(control: FormControl<string>,estado: string): void {

    if (!this.estadosFuncion.some(item => item.value === estado )) {
      return;
    }

    control.setValue(estado);
    control.markAsDirty();
    control.markAsTouched();

  }

  // ==========================================
  // SELECCIÓN GENERAL DE FUNCIONES BIOLÓGICAS
  // ==========================================

  seleccionarTodasFunciones(estado: string): void {

    if (!this.estadosFuncion.some(item => item.value === estado )) {
      return;
    }

    this.funcionesBiologicasArray.controls.forEach(grupo => {

      grupo.controls.estado.setValue(estado);
      grupo.controls.estado.markAsDirty();
      grupo.controls.estado.markAsTouched();

    });

  }

  todasFuncionesSeleccionadas(estado: string): boolean {

    return this.funcionesBiologicasArray.controls.every(
      grupo => grupo.controls.estado.value === estado
    );

  }

  seleccionGeneral(estado: string,checked: boolean): void {

    if (checked) {
      this.seleccionarTodasFunciones(estado);
    }

  }

  mostrarOtrosSintomas(): boolean {

    return this.sintomasArray.controls.some(
      grupo =>
        grupo.controls.label.value === 'Otros' &&
        grupo.controls.seleccionado.value
    );

  }

  puedeGuardar(): boolean {
    return this.formulario.valid &&
          !this.guardando();
  }

  async guardar(): Promise<void> {

    if (!this.puedeGuardar()) { this.formulario.markAllAsTouched();

      return;

    }

    this.guardando.set(true);

    try {

      const valores = this.formulario.getRawValue();
      const datos = {

        motivo_consulta: valores.motivo_consulta.trim(),
        tiempo_enfermedad: Number( valores.tiempo_enfermedad),
        unidad_tiempo: valores.unidad_tiempo,
        otros_sintomas: this.mostrarOtrosSintomas()? valores.otros_sintomas.trim()  : '',
        detalle_adicional: valores.detalle_adicional.trim(),
        sintomas: valores.sintomas .filter(sintoma => sintoma.seleccionado) .map(sintoma => sintoma.label),
        funciones_biologicas: valores.funciones_biologicas.map(funcion => ({
            id: funcion.id,
            estado: funcion.estado,
            observacion: funcion.estado === 'conservado'? '' :
            funcion.observacion.trim()

          }))

      };

      // TEMPORAL: SIMULACIÓN DE GUARDADO

      console.log('Enfermedad actual:', datos);

      await new Promise<void>( resolve => setTimeout(resolve, 600));
      await this.alerta().open({

        tipo: 'success',
        imagen: 'icono_de_aceptacion',
        titulo: 'Registro exitoso',
        mensaje: 'La información de enfermedad actual se guardó correctamente.'

      });

    } catch (error) {

      console.error('Error al guardar:', error);

      await this.alerta().open({

        tipo: 'error',
        titulo: 'Error al guardar',
        imagen: 'icono_de_no_aceptacion',
        mensaje: 'No se pudo guardar la información. Inténtelo nuevamente.'

      });

    } finally {

      this.guardando.set(false);

    }

  }

}
