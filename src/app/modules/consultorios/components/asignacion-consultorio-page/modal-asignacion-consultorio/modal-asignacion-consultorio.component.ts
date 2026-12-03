import { Component, output, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { ModalComponent } from '../../../../../components/modal/modal.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

@Component({
  selector: 'app-modal-asignacion-consultorio',
  standalone: true,
  imports:[
            ReactiveFormsModule,
            ModalComponent,
            InputTextComponent,
            ButtonComponent
          ],
  templateUrl: './modal-asignacion-consultorio.component.html',
  styleUrl: './modal-asignacion-consultorio.component.scss'
})
export class ModalAsignacionConsultorioComponent {

  readonly modal = viewChild<ModalComponent>('modal');
  readonly programacionSeleccionada = signal<any>(null);
  readonly nombreConsultorio = signal('');
  readonly consultorioActualizado = output<any>();
  readonly numeroConsultorioControl = new FormControl('', { nonNullable: true, validators: [Validators.required,Validators.pattern(/^[1-9]\d*$/)] });

  abrir(programacion: any, consultorio: string): void {

    this.programacionSeleccionada.set(programacion);
    this.nombreConsultorio.set(consultorio);
    this.numeroConsultorioControl.reset( String(programacion.numero_consultorio ?? '') );
    this.modal()?.open();
  }

  cerrar(): void {
    this.modal()?.close();
  }

  guardar(): void {

    if (this.numeroConsultorioControl.invalid) {
      this.numeroConsultorioControl.markAsTouched();
      return;
    }

    const programacion = this.programacionSeleccionada();

    if (!programacion) return;

    this.consultorioActualizado.emit({
      id: programacion.id,
      numero_consultorio: Number(this.numeroConsultorioControl.value)
    });

    this.cerrar();
  }

}
