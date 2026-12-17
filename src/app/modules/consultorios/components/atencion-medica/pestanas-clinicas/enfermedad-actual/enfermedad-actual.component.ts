import { Component } from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import { FieldsetComponent } from '../../../../../../components/fieldset/fieldset.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { InputTextComponent } from '../../../../../../components/input-text/input-text.component';
import { CheckComponent } from '../../../../../../components/check/check.component';
import { RadioComponent } from '../../../../../../components/radio/radio.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../../components/label/label.component';

@Component({
  selector: 'app-enfermedad-actual',
  standalone: true,
  imports:[
            ReactiveFormsModule,ButtonComponent,LabelComponent,
            FieldsetComponent,
            TextAreaComponent,
            InputTextComponent,
            CheckComponent,
            RadioComponent
          ],
  styleUrl: './enfermedad-actual.component.scss',
  templateUrl: './enfermedad-actual.component.html',
})
export class EnfermedadActualComponent {

  // ==========================================
  // UNIDADES DE TIEMPO
  // ==========================================

  readonly unidadesTiempo = [
    { value: 'horas', label: 'Horas' },
    { value: 'dias', label: 'Días' },
    { value: 'semanas', label: 'Sem.' },
    { value: 'meses', label: 'Meses' },
    { value: 'anios', label: 'Años' }
  ];

  // ==========================================
  // SIGNOS Y SÍNTOMAS
  // ==========================================

  readonly sintomas = [
    {
      label: 'Fiebre',
      control: new FormControl(false, { nonNullable: true })
    },
    {
      label: 'Tos',
      control: new FormControl(false, { nonNullable: true })
    },
    {
      label: 'Cefalea',
      control: new FormControl(false, { nonNullable: true })
    },
    {
      label: 'Náuseas',
      control: new FormControl(false, { nonNullable: true })
    },
    {
      label: 'Disnea',
      control: new FormControl(false, { nonNullable: true })
    },
    {
      label: 'Otros',
      control: new FormControl(false, { nonNullable: true })
    }
  ];

  // ==========================================
  // FUNCIONES BIOLÓGICAS
  // ==========================================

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

  readonly funcionesBiologicas = [
    {
      id: 'apetito',
      label: 'Apetito',
      icon: 'fa-solid fa-utensils',
      control: new FormControl('conservado', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'sed',
      label: 'Sed',
      icon: 'fa-solid fa-glass-water',
      control: new FormControl('aumentado', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'sueno',
      label: 'Sueño',
      icon: 'fa-solid fa-moon',
      control: new FormControl('aumentado', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'orina',
      label: 'Orina',
      icon: 'fa-solid fa-droplet',
      control: new FormControl('disminuido', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'deposiciones',
      label: 'Deposiciones',
      icon: 'fa-solid fa-clipboard-list',
      control: new FormControl('aumentado', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    },
    {
      id: 'estado_animo',
      label: 'Estado de ánimo',
      icon: 'fa-regular fa-face-smile',
      control: new FormControl('conservado', { nonNullable: true }),
      observacion: new FormControl('', { nonNullable: true })
    }
  ];
  // ==========================================
  // FORMULARIO
  // ==========================================

  readonly formulario = new FormGroup({

    motivo_consulta: new FormControl('', {
      nonNullable: true
    }),

    tiempo_enfermedad: new FormControl('3', {
      nonNullable: true
    }),

    unidad_tiempo: new FormControl('dias', {
      nonNullable: true
    }),

    otros_sintomas: new FormControl('', {
      nonNullable: true
    }),

    detalle_adicional: new FormControl('', {
      nonNullable: true
    })

  });

  // ==========================================
  // ACCIONES
  // ==========================================

  seleccionarUnidad(unidad: string): void {
    this.formulario.controls.unidad_tiempo.setValue(unidad);
  }

  seleccionarFuncion(
    control: FormControl<string>,
    estado: string
  ): void {
    control.setValue(estado);
  }

  todoConservado(): void {
    this.funcionesBiologicas.forEach(funcion => {
      funcion.control.setValue('conservado');
    });
  }

  mostrarOtrosSintomas(): boolean {
    return this.sintomas.some(sintoma =>
      sintoma.label === 'Otros' && sintoma.control.value
    );
  }

  guardar(): void {

    const datos = {...this.formulario.getRawValue(),

      sintomas: this.sintomas.filter(sintoma => sintoma.control.value).map(sintoma => sintoma.label),
      funciones_biologicas: this.funcionesBiologicas.map(funcion => ({
        id: funcion.id,
        estado: funcion.control.value,
        observacion: funcion.control.value === 'conservado'? '': funcion.observacion.value
      }))
    };

    console.log('Enfermedad actual:', datos);
  }

}
