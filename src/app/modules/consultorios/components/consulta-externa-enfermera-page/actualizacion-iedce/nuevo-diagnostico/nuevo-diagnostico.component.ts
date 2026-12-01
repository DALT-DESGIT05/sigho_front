import { ChangeDetectionStrategy, Component,inject, output,  signal,viewChild,} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators,} from '@angular/forms';
import { of } from 'rxjs';
import { ModalComponent } from '../../../../../../components/modal/modal.component';
import { AutoCompleteComponent } from '../../../../../../components/auto-complete/auto-complete.component';
import { SelectComponent } from '../../../../../../components/select/select.component';
import { TextAreaComponent } from '../../../../../../components/text-area/text-area.component';
import { ButtonComponent } from '../../../../../../components/button/button.component';

interface DiagnosticoCie10 {
  codigo: string;
  descripcion: string;
}

export interface NuevoDiagnostico {
  cie10: string;
  descripcion: string;
  condicion: string;
  observacion: string;
}

@Component({
  selector: 'app-nuevo-diagnostico',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            ModalComponent,
            AutoCompleteComponent,
            SelectComponent,
            TextAreaComponent,
            ButtonComponent,
          ],
  templateUrl: './nuevo-diagnostico.component.html',
  styleUrl: './nuevo-diagnostico.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NuevoDiagnosticoComponent {

  private readonly fb = inject(FormBuilder);
  private readonly modal = viewChild.required(ModalComponent);
  readonly diagnosticoAgregado = output<NuevoDiagnostico>();

  // FORMULARIO

  readonly formulario = this.fb.group({

    diagnostico: this.fb.control<DiagnosticoCie10 | null>(null,Validators.required),
    condicion: this.fb.control<string | null>(null, Validators.required),
    observacion: this.fb.nonNullable.control(''),

  });

  // TIPOS DE DIAGNÓSTICO - TEMPORAL

  readonly tiposDiagnostico = signal([
    { id: 'PRESUNTIVO', nombre: 'PRESUNTIVO' },
    { id: 'DEFINITIVO', nombre: 'DEFINITIVO' },
    { id: 'REPETITIVO', nombre: 'REPETITIVO' },
  ]);

  // DIAGNÓSTICOS CIE-10 - TEMPORAL

  private readonly diagnosticosCie10 = signal<DiagnosticoCie10[]>([
    {
      codigo: 'M22.4',
      descripcion: 'CONDROMALACIA DE LA RÓTULA',
    },
    {
      codigo: 'M17.9',
      descripcion: 'GONARTROSIS, NO ESPECIFICADA',
    },
    {
      codigo: 'M54.5',
      descripcion: 'LUMBAGO NO ESPECIFICADO',
    },
    {
      codigo: 'I10',
      descripcion: 'HIPERTENSIÓN ESENCIAL (PRIMARIA)',
    },
    {
      codigo: 'J00',
      descripcion: 'RINOFARINGITIS AGUDA',
    },
    {
      codigo: 'J06.9',
      descripcion: 'INFECCIÓN AGUDA DE LAS VÍAS RESPIRATORIAS SUPERIORES, NO ESPECIFICADA',
    },
    {
      codigo: 'E11.9',
      descripcion: 'DIABETES MELLITUS TIPO 2 SIN COMPLICACIONES',
    },
    {
      codigo: 'K29.7',
      descripcion: 'GASTRITIS, NO ESPECIFICADA',
    },
  ]);

  // BÚSQUEDA DE DIAGNÓSTICOS

  readonly buscarDiagnosticos = (termino: string) => {

    const texto = this.normalizarTexto(termino);
    const resultados = this.diagnosticosCie10().filter(item =>

      this.normalizarTexto( `${item.codigo} ${item.descripcion}`).includes(texto)

    );

    return of(resultados);

  };

  // FORMATO DEL AUTOCOMPLETE

  readonly mostrarDiagnostico = ( diagnostico: DiagnosticoCie10): string => {

    return `${diagnostico.codigo} - ${diagnostico.descripcion}`;

  };

  private normalizarTexto(texto: string): string {

    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  }

  // ABRIR MODAL

  abrir(): void {

    this.formulario.reset();
    this.modal().open();

  }

  // GUARDAR DIAGNÓSTICO

  guardar(): void {

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const datos = this.formulario.getRawValue();

    if (!datos.diagnostico || !datos.condicion) {
      return;
    }

    this.diagnosticoAgregado.emit({

      cie10: datos.diagnostico.codigo,
      descripcion: datos.diagnostico.descripcion,
      condicion: datos.condicion,
      observacion: datos.observacion.trim(),

    });

    this.cerrar();

  }

  // CERRAR MODAL

  cerrar(): void {

    this.modal().close();

  }

}
