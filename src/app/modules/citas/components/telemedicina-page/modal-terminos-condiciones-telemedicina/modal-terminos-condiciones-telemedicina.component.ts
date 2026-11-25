import { Component, output, viewChild } from '@angular/core';

import { ModalComponent } from '../../../../../components/modal/modal.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { ImagenPipe } from '../../../../../pipes/imagen.pipe';
import { LabelComponent } from '../../../../../components/label/label.component';

@Component({
  selector: 'app-modal-terminos-condiciones-telemedicina',
  standalone: true,
  imports:[
            ModalComponent,ButtonComponent, ImagenPipe,LabelComponent
          ],
  templateUrl: './modal-terminos-condiciones-telemedicina.component.html',
  styleUrl: './modal-terminos-condiciones-telemedicina.component.scss',
})
export class ModalTerminosCondicionesTelemedicinaComponent {

  private readonly modal = viewChild.required(ModalComponent);

  readonly aceptado = output<void>();
  readonly cerrado = output<void>();

  abrir(): void {
    this.modal().open();
  }

  cerrar(): void {
    this.modal().close();
  }

  aceptar(): void {
    this.aceptado.emit();
    this.cerrar();
  }

  onCerrado(): void {
    this.cerrado.emit();
  }
}
