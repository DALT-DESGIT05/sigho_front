import { Injectable, signal } from '@angular/core';
import { DocumentoVisor } from '../components/document-viewer/document-viewer.component';

/**
 * Comparte un único visor de documentos entre un componente anfitrión y sus hijos.
 * El anfitrión lo declara en `providers` y renderiza un solo `<app-document-viewer>`
 * enlazado a `documento()`; los hijos inyectan la misma instancia y llaman a `abrir()`.
 */
@Injectable()
export class DocumentoVisorService {
  private readonly documento_actual = signal<DocumentoVisor | null>(null);

  readonly documento = this.documento_actual.asReadonly();

  abrir(archivo: Blob, nombre_archivo: string): void {
    this.documento_actual.set({ archivo, nombre_archivo });
  }

  cerrar(): void {
    this.documento_actual.set(null);
  }
}
