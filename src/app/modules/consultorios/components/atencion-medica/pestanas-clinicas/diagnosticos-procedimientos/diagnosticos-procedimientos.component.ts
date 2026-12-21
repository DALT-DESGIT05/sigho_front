import {ChangeDetectionStrategy,Component,signal} from '@angular/core';
import { CardGeneralComponent } from '../../../../../../components/card-general/card-general.component';
import { DiagnosticosComponent } from './diagnosticos/diagnosticos.component';
import { ProcedimientosComponent } from './procedimientos/procedimientos.component';

@Component({
  selector: 'app-diagnosticos-procedimientos',
  standalone: true,
  imports:[
            CardGeneralComponent,
            DiagnosticosComponent,
            ProcedimientosComponent
          ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './diagnosticos-procedimientos.component.html',
  styleUrl: './diagnosticos-procedimientos.component.scss'
})
export class DiagnosticosProcedimientosComponent {

  // ==========================================
  // SECCIÓN ACTIVA
  // ==========================================

  readonly seccionActiva = signal< 'diagnosticos' | 'procedimientos' >('diagnosticos');

  // ==========================================
  // CONTADORES
  // ==========================================

  readonly cantidadDiagnosticos = signal(0);
  readonly cantidadProcedimientos = signal(0);

  // ==========================================
  // SELECTORES
  // ==========================================

  readonly secciones = [
    {
      id: 'diagnosticos',
      titulo: 'Diagnósticos',
      descripcion: 'CIE-10 y clasificación',
      icono: 'fa-solid fa-clipboard-list',
      cantidad: this.cantidadDiagnosticos
    },
    {
      id: 'procedimientos',
      titulo: 'Procedimientos',
      descripcion: 'Procedimientos ambulatorios',
      icono: 'fa-solid fa-stethoscope',
      cantidad: this.cantidadProcedimientos
    }
  ] as const;

  // ==========================================
  // NAVEGACIÓN
  // ==========================================

  seleccionarSeccion(seccion: 'diagnosticos' | 'procedimientos' ): void {

    this.seccionActiva.set(seccion);

  }

}
