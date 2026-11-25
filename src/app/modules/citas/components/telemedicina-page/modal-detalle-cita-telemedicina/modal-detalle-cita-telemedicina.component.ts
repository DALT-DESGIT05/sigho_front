import { Component, signal, viewChild } from '@angular/core';

import { ModalComponent } from '../../../../../components/modal/modal.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { IconLinkComponent } from '../../../../../components/icon-link/icon-link.component';
import { ImagenPipe } from '../../../../../pipes/imagen.pipe';

@Component({
  selector: 'app-modal-detalle-cita-telemedicina',
  standalone: true,
  imports:[
            ModalComponent,
            ButtonComponent,
            LabelComponent,
            IconLinkComponent,
            ImagenPipe
          ],
  templateUrl: './modal-detalle-cita-telemedicina.component.html',
  styleUrl: './modal-detalle-cita-telemedicina.component.scss',
})
export class ModalDetalleCitaTelemedicinaComponent {

  private readonly modal = viewChild.required(ModalComponent);

  readonly cita = signal<{ ipress: string; paciente: string; especialidad: string;medico: string;fecha: string;hora: string; link_meet: string;} | null>(null);

  abrir(cita: NonNullable<ReturnType<typeof this.cita>>): void {
    this.cita.set(cita);
    this.modal().open();
  }

  cerrar(): void {
    this.modal().close();
  }

  onCerrado(): void {
    this.cita.set(null);
  }
}
