import { ChangeDetectionStrategy,Component,computed,input,output, viewChild,} from '@angular/core';
import { DropdownActionsComponent, DropdownAction,} from '../../../../../components/dropdown-actions/dropdown-actions.component';
import { ActualizacionIedceComponent } from '../actualizacion-iedce/actualizacion-iedce.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { OrdenesPacienteComponent } from '../ordenes-paciente/ordenes-paciente.component';
import { DocumentViewerComponent } from '../../../../../components/document-viewer/document-viewer.component';

@Component({
  selector: 'app-acciones-paciente-citado',
  standalone: true,
  imports:[
            DropdownActionsComponent,
            OrdenesPacienteComponent,
            DocumentViewerComponent,
            ActualizacionIedceComponent,
            AlertDialogComponent,
          ],
  templateUrl: './acciones-paciente-citado.component.html',
  styleUrl: './acciones-paciente-citado.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccionesPacienteCitadoComponent {

  readonly paciente = input.required<{historia_clinica: string;apellidos_nombres: string; situacion: string;}>();
  readonly perfil = input<'enfermera' | 'medico'>('enfermera');
  readonly disabled = input(false);
  readonly action = output<DropdownAction>();
  private readonly modalIedce = viewChild.required(ActualizacionIedceComponent);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  private readonly modalOrdenes = viewChild.required(OrdenesPacienteComponent);
  private readonly visorDocumento = viewChild.required(DocumentViewerComponent);

  // ACCIONES EXCLUSIVAS DE ENFERMERÍA

  private readonly accionesEnfermeria: DropdownAction[] = [
    {
      id: 'asistio',
      label: 'Asistió',
      icon: 'fa-solid fa-person',
      color: 'primary',
    },
    {
      id: 'iedce',
      label: 'Act. IEDCE',
      icon: 'fa-solid fa-file-pen',
      color: 'primary',
    },
  ];

  // ACCIONES EXCLUSIVAS DEL MÉDICO

  private readonly accionesMedico: DropdownAction[] = [
    {
      id: 'hce',
      label: 'HCE - CE',
      icon: 'fa-solid fa-notes-medical',
      color: 'primary',
    },
  ];

  // ACCIONES COMUNES

  private readonly accionesComunes: DropdownAction[] = [
    {
      id: 'llamar',
      label: 'Llamar Paciente',
      icon: 'fa-solid fa-bullhorn',
      color: 'primary',
    },
    {
      id: 'ordenes',
      label: 'Órdenes',
      icon: 'fa-solid fa-file-pdf',
      color: 'primary',
    },
    {
      id: 'fais',
      label: 'FAIS',
      icon: 'fa-solid fa-file-lines',
      color: 'primary',
    },
  ];

  // ACCIONES SEGÚN EL PERFIL

  readonly acciones = computed<DropdownAction[]>(() => [ ...(this.perfil() === 'medico' ? this.accionesMedico : this.accionesEnfermeria),...this.accionesComunes,]);

  // SELECCIONAR ACCIÓN

  seleccionarAccion(accion: DropdownAction): void {

    switch (accion.id) {

      case 'iedce':
        this.modalIedce().abrir(this.paciente());
        break;

      case 'llamar':
        void this.confirmarLlamada(accion);
        break;

      case 'ordenes':
        this.modalOrdenes().abrir(this.paciente());
        break;

      case 'fais':
        void this.generarFais();
        break;

      default:
        this.action.emit(accion);
        break;

    }

  }

  // CONFIRMAR LLAMADA DEL PACIENTE

  private async confirmarLlamada(accion: DropdownAction): Promise<void> {

    const paciente = this.paciente();
    const confirmado = await this.alerta().open({

      tipo: 'confirm',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · CONFIRMACIÓN DEL SISTEMA',
      titulo: 'Llamar paciente',
      mensaje: `¿Está seguro de realizar la llamada al paciente ${paciente.apellidos_nombres}?`,
      imagen: 'megafono',
      texto_confirmar: 'Sí, llamar',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
      color_cancelar: 'primary',
      variante_confirmar: 'solid',
      variante_cancelar: 'outline',
      mostrar_cancelar: true,
      cerrar_fuera: false,

    });

    if (!confirmado) {
      return;
    }

    // EMITIR ACCIÓN AL PADRE

    this.action.emit(accion);

    // ALERTA TEMPORAL DE ÉXITO
    // Simulación hasta integrar el backend.

    await this.alerta().open({

      tipo: 'success',
      diseno: 'centrado',
      variante: 'estandar',
      encabezado: 'SIGHO · OPERACIÓN EXITOSA',
      imagen: 'icono_de_aceptacion',
      titulo: 'Llamada realizada',
      mensaje: 'La llamada al paciente se realizó correctamente.',
      duracion: 2000,
      mostrar_confirmar: false,
      mostrar_cancelar: false,
      mostrar_progreso: true,
      cerrar_fuera: false,
      cerrar_escape: false,

    });

  }

  // GENERAR DOCUMENTO FAIS

  private async generarFais(): Promise<void> {

    try {

      const respuesta = await fetch('documentos/fais-prueba.pdf');

      if (!respuesta.ok) {
        throw new Error('No se pudo obtener el documento FAIS.');
      }

      const archivo = await respuesta.blob();

      if (archivo.type !== 'application/pdf') {
        throw new Error('El archivo obtenido no es un PDF.');
      }

      await this.visorDocumento().mostrar({
        archivo,
        nombre_archivo: `FAIS_${this.paciente().historia_clinica}.pdf`,
      });

    } catch (error) {

      console.error('Error al generar FAIS:', error);

    }

  }

}
