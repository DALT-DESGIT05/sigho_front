import {ChangeDetectionStrategy, Component, computed, signal, viewChild} from '@angular/core';
import {ModalComponent} from '../../../../../components/modal/modal.component';
import { DocumentoVisor,DocumentViewerComponent} from '../../../../../components/document-viewer/document-viewer.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

@Component({
  selector: 'app-modal-comprobante-cita',
  standalone: true,
  imports:[
            ModalComponent,ButtonComponent,
            DocumentViewerComponent
          ],
  templateUrl: './modal-comprobante-cita.component.html',
  styleUrl: './modal-comprobante-cita.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalComprobanteCitaComponent {

  private readonly modal = viewChild.required<ModalComponent>('modal');
  private readonly archivo = signal<Blob | null>(null);
  readonly documento = computed<DocumentoVisor | null>(() => {

    const archivo = this.archivo();

    if (!archivo) return null;

    return { archivo,nombre_archivo: 'CITA MÉDICA.pdf'};

  });

  /** Abre el modal con el comprobante recibido. */
  /** Abre el modal y opcionalmente descarga el comprobante. */
  abrir(archivo: Blob, descargarAutomaticamente = false): void {

    this.archivo.set(archivo);
    this.modal().open();

    if (descargarAutomaticamente) {
      this.descargarArchivo(archivo);
    }

  }

  /** Descarga el comprobante PDF. */
  private descargarArchivo(archivo: Blob): void {

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = 'CITA MÉDICA.pdf';

    document.body.appendChild(enlace);

    enlace.click();
    enlace.remove();

    setTimeout(() => {URL.revokeObjectURL(url);}, 1000);

  }

  /** Cierra el modal. */
  cerrar(): void {

    this.modal().close();

  }

  /** Limpia el documento después del cierre. */
  limpiar(): void {

    this.archivo.set(null);

  }

}
