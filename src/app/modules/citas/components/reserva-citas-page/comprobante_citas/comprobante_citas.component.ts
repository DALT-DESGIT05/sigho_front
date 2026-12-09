import {ChangeDetectionStrategy,  Component,  computed,  inject,  input,  OnDestroy, output,} from '@angular/core';
import {DomSanitizer,} from '@angular/platform-browser';
import { DocumentoVisor, DocumentViewerComponent } from '../../../../../components/document-viewer/document-viewer.component';
import { ButtonComponent } from '../../../../../components/button/button.component';

@Component({
  selector: 'app-comprobante-citas',
  standalone: true,
  imports: [DocumentViewerComponent,ButtonComponent],
  templateUrl: './comprobante_citas.component.html',
  styleUrl: './comprobante_citas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComprobanteCitasComponent {
  readonly archivo = input<Blob | null>(null);
  readonly titulo = input('CITA MÉDICA');
  readonly mostrarNuevaReserva = input(true);
  readonly cerrar = output<void>();

  readonly nuevaReserva = output<void>();

  cerrarComprobante(): void {
    this.cerrar.emit();
  }

  iniciarNuevaReserva(): void {
    this.nuevaReserva.emit();
  }


  readonly documento = computed<DocumentoVisor | null>(() => {
    const archivo = this.archivo();

    if (!archivo) {
      return null;
    }

    return {
      archivo,
      nombre_archivo: 'CITA MÉDICA.pdf',
    };
  });
}
