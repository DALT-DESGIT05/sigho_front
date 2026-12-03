import { ChangeDetectionStrategy, Component,inject, signal,} from '@angular/core';
import { FormBuilder,ReactiveFormsModule,Validators,} from '@angular/forms';
import { CardGeneralComponent } from '../../../../../components/card-general/card-general.component';
import { FieldsetComponent } from '../../../../../components/fieldset/fieldset.component';
import { SelectComponent } from '../../../../../components/select/select.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

@Component({
  selector: 'app-reporte-iedce-consulta-externa-enfermera-page',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            CardGeneralComponent,
            FieldsetComponent,
            SelectComponent,
            InputDateComponent,
            ButtonComponent,
          ],
  templateUrl: './reporte-iedce-consulta-externa-enfermera-page.component.html',
  styleUrl: './reporte-iedce-consulta-externa-enfermera-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteIedceConsultaExternaEnfermeraPageComponent {

  private readonly fb = inject(FormBuilder);
  readonly generando = signal(false);
  readonly formulario = this.fb.group({
    actividad_medica: this.fb.control<number | null>( null,Validators.required),
    fecha_inicio: this.fb.control<string | null>(null,Validators.required),
    consultorio: this.fb.control<number | null>(null,Validators.required),
    medico: this.fb.control<number | null>(null,Validators.required ),
    programacion: this.fb.control<number | null>( null,Validators.required ),
  });

  // Datos temporales para pruebas visuales.

  readonly actividadesMedicas = signal([
    { id: 1, nombre: 'CONSULTA EXTERNA' },
  ]);

  readonly consultorios = signal([
    { id: 1, nombre: 'MEDICINA INTERNA' },
    { id: 2, nombre: 'CARDIOLOGÍA' },
    { id: 3, nombre: 'TRAUMATOLOGÍA' },
  ]);

  readonly medicos = signal([
    { id: 1, nombre: 'DR. MÉDICO DE EJEMPLO 01' },
    { id: 2, nombre: 'DRA. MÉDICO DE EJEMPLO 02' },
  ]);

  readonly programaciones = signal([
    { id: 1, nombre: 'MAÑANA - 08:00 A 13:00' },
    { id: 2, nombre: 'TARDE - 14:00 A 19:00' },
  ]);

  generar(): void {

    if (this.formulario.invalid || this.generando()) {
      this.formulario.markAllAsTouched();
      return;
    }

    const filtros = this.formulario.getRawValue();

    console.log('Generar Reporte IEDCE - Enfermera:', filtros);

    // Pendiente: integración con el servicio
    // de generación del PDF IEDCE.

  }
}
