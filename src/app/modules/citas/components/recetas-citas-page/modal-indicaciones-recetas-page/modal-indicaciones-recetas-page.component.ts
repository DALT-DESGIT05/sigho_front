import { Component, signal, viewChild } from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { LabelComponent } from '../../../../../components/label/label.component';

@Component({
  selector: 'app-modal-indicaciones-recetas-page',
  standalone: true,
  imports:[
            ModalComponent,
            ButtonComponent,
            LabelComponent
          ],
  templateUrl: './modal-indicaciones-recetas-page.component.html',
  styleUrl: './modal-indicaciones-recetas-page.component.scss',
})
export class ModalIndicacionesRecetasPageComponent {

  private readonly modal = viewChild.required(ModalComponent);
  readonly recetaId = signal<number | null>(null);

  // ==========================================
  // MEDICAMENTOS - DATOS FICTICIOS
  // ==========================================

  readonly medicamentos = signal([
    {
      id: 1,
      medicamento: 'CELECOXIB 200 MG TAB',
      duracion: '7 días',
      forma: 'TAB',
      cantidad: 14,
      via_administracion: 'ORAL',
      frecuencia: 'CADA 12 HORAS',
      indicaciones: 'Luego de alimentos'
    },
    {
      id: 2,
      medicamento: 'MEDICAMENTO DE EJEMPLO',
      duracion: '5 días',
      forma: 'TAB',
      cantidad: 10,
      via_administracion: 'ORAL',
      frecuencia: 'CADA 12 HORAS',
      indicaciones: 'Indicación médica de ejemplo'
    }
  ]);

  // ==========================================
  // CONTROL DEL MODAL
  // ==========================================

  abrir(recetaId: number): void {
    this.recetaId.set(recetaId);
    this.modal().open();
  }

  cerrar(): void {
    this.modal().close();
  }

  onCerrado(): void {
    this.recetaId.set(null);
  }
}
