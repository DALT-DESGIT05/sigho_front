import { Component, signal, viewChild } from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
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
            ReactiveFormsModule,ButtonComponent,LabelComponent,AlertDialogComponent,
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

  readonly guardando = signal(false);
  readonly alerta = viewChild.required(AlertDialogComponent);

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
      control: new FormControl('', { nonNullable: true })
    },
    {
      label: 'Tos',
      control: new FormControl('', { nonNullable: true })
    },
    {
      label: 'Cefalea',
      control: new FormControl('', { nonNullable: true })
    },
    {
      label: 'Náuseas',
      control: new FormControl('', { nonNullable: true })
    },
    {
      label: 'Disnea',
      control: new FormControl('', { nonNullable: true })
    },
    {
      label: 'Otros',
      control: new FormControl('', { nonNullable: true })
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

  // ==========================================
  // SELECCIÓN GENERAL DE FUNCIONES BIOLÓGICAS
  // ==========================================

  seleccionarTodasFunciones(estado: string): void {
    this.funcionesBiologicas.forEach(funcion => {
      funcion.control.setValue(estado);
    });
  }

  todasFuncionesSeleccionadas(estado: string): boolean {
    return this.funcionesBiologicas.every(funcion =>
      funcion.control.value === estado
    );
  }

  seleccionGeneral(estado: string, checked: boolean): void {
    if (checked) {
      this.seleccionarTodasFunciones(estado);
    }
  }
  mostrarOtrosSintomas(): boolean {
    return this.sintomas.some(sintoma =>
      sintoma.label === 'Otros' && sintoma.control.value
    );
  }

  async guardar(): Promise<void> {

    if (!this.puedeGuardar() || this.guardando()) {
      return;
    }

    this.guardando.set(true);

    try {

      const datos = {sintomas: this.sintomas
          .filter(sintoma => sintoma.control.value)
          .map(sintoma => sintoma.label),

        funciones_biologicas: this.funcionesBiologicas.map(funcion => ({
          id: funcion.id,
          estado: funcion.control.value,
          observacion: funcion.control.value === 'conservado'? '': funcion.observacion.value
        }))
      };

      // TEMPORAL: SIMULACIÓN DE GUARDADO
      console.log('Enfermedad actual:', datos);

      await new Promise<void>(resolve => setTimeout(resolve, 600));
      await this.alerta().open({
        tipo: 'success',
        imagen:'icono_de_aceptacion',
        titulo: 'Registro exitoso',
        mensaje: 'La información de enfermedad actual se guardó correctamente.'
      });

    } catch (error) {

      console.error('Error al guardar:', error);

      await this.alerta().open({
        tipo: 'error',
        titulo: 'Error al guardar',
        imagen:'icono_de_no_aceptacion',
        mensaje: 'No se pudo guardar la información. Inténtelo nuevamente.'
      });

    } finally {

      this.guardando.set(false);

    }
  }

  puedeGuardar(): boolean {

    const datos = this.formulario.getRawValue();
    const tiempo = Number(datos.tiempo_enfermedad);
    const cuadroClinicoValido =datos.motivo_consulta.trim().length > 0 &&
      Number.isFinite(tiempo) &&tiempo > 0 &&
      Number.isInteger(tiempo) &&
      this.unidadesTiempo.some(  unidad => unidad.value === datos.unidad_tiempo );

    const sintomasValidos = this.sintomas.some(sintoma => sintoma.control.value);
    const otrosSintomasValidos =!this.mostrarOtrosSintomas() ||datos.otros_sintomas.trim().length > 0;
    const funcionesValidas = this.funcionesBiologicas.every(funcion => {

      const estado = funcion.control.value;

      if (estado === 'conservado') {
        return true;
      }

      if (estado === 'aumentado' || estado === 'disminuido') {
        return funcion.observacion.value.trim().length > 0;
      }

      return false;
    });

    return cuadroClinicoValido &&
          sintomasValidos &&
          otrosSintomasValidos &&
          funcionesValidas;
  }

}
