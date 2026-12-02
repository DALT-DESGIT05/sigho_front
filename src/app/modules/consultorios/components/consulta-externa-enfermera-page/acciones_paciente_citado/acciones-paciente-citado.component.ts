import {  ChangeDetectionStrategy, Component, computed, input, output, viewChild} from '@angular/core';
import {  DropdownActionsComponent, DropdownAction} from '../../../../../components/dropdown-actions/dropdown-actions.component';
import { ActualizacionIedceComponent } from '../actualizacion-iedce/actualizacion-iedce.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';
import { OrdenesPacienteComponent } from '../ordenes-paciente/ordenes-paciente.component';
import { DocumentViewerComponent } from '../../../../../components/document-viewer/document-viewer.component';
import { PesoTallaComponent } from '../peso-talla/peso-talla.component';

@Component({
  selector: 'app-acciones-paciente-citado',
  standalone: true,
  imports:[
            DropdownActionsComponent,
            PesoTallaComponent,
            OrdenesPacienteComponent,
            DocumentViewerComponent,
            ActualizacionIedceComponent,
            AlertDialogComponent
          ],
  templateUrl: './acciones-paciente-citado.component.html',
  styleUrl: './acciones-paciente-citado.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccionesPacienteCitadoComponent {

  // INPUTS

  readonly paciente = input.required<{  historia_clinica: string; apellidos_nombres: string;situacion: string;edad?: number;}>();
  readonly perfil = input<'enfermera' | 'medico'>('enfermera');
  readonly modalidad = input<'presencial' | 'teleconsulta'>('presencial');
  readonly disabled = input(false);
  readonly action = output<DropdownAction>();
  // REFERENCIAS

  private readonly modalIedce = viewChild(ActualizacionIedceComponent);
  private readonly alerta = viewChild.required(AlertDialogComponent);
  private readonly modalOrdenes = viewChild.required(OrdenesPacienteComponent);
  private readonly visorDocumento = viewChild.required(DocumentViewerComponent);
  private readonly modalPesoTalla = viewChild(PesoTallaComponent);
  // ACCIONES PRESENCIALES - ENFERMERÍA

  private readonly accionesEnfermeria: DropdownAction[] = [
    {
      id: 'peso_talla',
      label: 'Peso y Talla',
      icon: 'fa-solid fa-weight-scale',
      color: 'primary'
    },
    {
      id: 'asistio',
      label: 'Asistió',
      icon: 'fa-solid fa-person',
      color: 'primary'
    },
    {
      id: 'iedce',
      label: 'Act. IEDCE',
      icon: 'fa-solid fa-file-pen',
      color: 'primary'
    }
  ];

  // ACCIONES PRESENCIALES - MÉDICO

  private readonly accionesMedico: DropdownAction[] = [
    {
      id: 'hce',
      label: 'HCE - CE',
      icon: 'fa-solid fa-notes-medical',
      color: 'primary'
    }
  ];

  // ACCIONES REUTILIZADAS

  private readonly accionOrdenes: DropdownAction = {
    id: 'ordenes',
    label: 'Órdenes',
    icon: 'fa-solid fa-file-pdf',
    color: 'primary'
  };

  private readonly accionFais: DropdownAction = {
    id: 'fais',
    label: 'FAIS',
    icon: 'fa-solid fa-file-lines',
    color: 'primary'
  };

  // ACCIONES COMUNES - CONSULTA PRESENCIAL

  private readonly accionesComunes: DropdownAction[] = [
    {
      id: 'llamar',
      label: 'Llamar Paciente',
      icon: 'fa-solid fa-bullhorn',
      color: 'primary'
    },
    this.accionOrdenes,
    this.accionFais
  ];

  // ACCIONES TELECONSULTA - ENFERMERÍA

  private readonly accionesTeleconsultaEnfermeria: DropdownAction[] = [
    {
      id: 'historia',
      label: 'Historia',
      icon: 'fa-solid fa-notes-medical',
      color: 'primary'
    },
    this.accionOrdenes,
    {
      id: 'receta',
      label: 'Imprimir receta',
      icon: 'fa-solid fa-print',
      color: 'primary'
    },
    this.accionFais
  ];

  // ACCIONES TELECONSULTA - MÉDICO

  private readonly accionesTeleconsultaMedico: DropdownAction[] = [
    this.accionOrdenes,
    {
      id: 'receta',
      label: 'Receta',
      icon: 'fa-solid fa-file-prescription',
      color: 'primary'
    },
    {
      id: 'laboratorio',
      label: 'Laboratorio',
      icon: 'fa-solid fa-flask-vial',
      color: 'primary'
    },
    {
      id: 'hoja_atencion',
      label: 'Hoja de Atención',
      icon: 'fa-solid fa-file-medical',
      color: 'primary'
    },
    {
      id: 'subir_hoja_atencion',
      label: 'Subir hoja de atención',
      icon: 'fa-solid fa-file-arrow-up',
      color: 'primary'
    }
  ];

  // ACCIONES SEGÚN PERFIL Y MODALIDAD

  readonly acciones = computed<DropdownAction[]>(() => {

    const esEnfermera = this.perfil() === 'enfermera';
    const esTeleconsulta = this.modalidad() === 'teleconsulta';

    // TELECONSULTA

    if (esTeleconsulta) {

      return esEnfermera? this.accionesTeleconsultaEnfermeria: this.accionesTeleconsultaMedico;
    }

    // CONSULTA PRESENCIAL

    const esReservada =this.paciente().situacion.trim().toUpperCase() === 'RESERVADA';
    const accionesPerfil = esEnfermera ? this.accionesEnfermeria.filter(accion => accion.id !== 'peso_talla' || esReservada ) : this.accionesMedico;

    return [...accionesPerfil,  ...this.accionesComunes ];

  });

  // SELECCIONAR ACCIÓN

  seleccionarAccion(accion: DropdownAction): void {

    // VALIDAR QUE LA ACCIÓN ESTÉ DISPONIBLE
    // PARA EL PERFIL Y MODALIDAD ACTUALES.

    if (this.disabled() ||!this.acciones().some(item => item.id === accion.id) ) {
      return;
    }

    switch (accion.id) {

      case 'iedce':

        this.modalIedce()?.abrir(this.paciente());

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

      case 'peso_talla':

        if (this.modalidad() === 'presencial' && this.perfil() === 'enfermera' && this.paciente().situacion.trim().toUpperCase() === 'RESERVADA' ) {

          this.modalPesoTalla()?.abrir(this.paciente());

        }

        break;

      case 'historia':
        this.abrir_historia();
        break;

      case 'receta':
        this.abrir_receta();
        break;

      case 'laboratorio':
        this.abrir_laboratorio();
        break;

      case 'hoja_atencion':
        this.abrir_hoja_atencion();
        break;

      case 'subir_hoja_atencion':
        this.subir_hoja_atencion();
        break;

      default:

        this.action.emit(accion);

        break;

    }

  }

  private abrir_historia(): void {
    // TODO: abrir el componente de historia cuando se cree, usando this.paciente().
  }

  private abrir_receta(): void {
    // TODO: integrar el componente de receta e impresión cuando se cree.
  }

  private abrir_laboratorio(): void {
    // TODO: abrir el componente de laboratorio cuando se cree.
  }

  private abrir_hoja_atencion(): void {
    // TODO: abrir el componente de hoja de atención cuando se cree.
  }

  private subir_hoja_atencion(): void {
    // TODO: abrir el componente de carga de hoja de atención cuando se cree.
  }

  // CONFIRMAR LLAMADA DEL PACIENTE

  private async confirmarLlamada(
    accion: DropdownAction
  ): Promise<void> {

    // LAS LLAMADAS SOLO SE PERMITEN
    // EN CONSULTA PRESENCIAL.

    if (this.modalidad() !== 'presencial') {
      return;
    }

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
      cerrar_fuera: false

    });

    if (!confirmado) {
      return;
    }

    // EMITIR ACCIÓN AL PADRE

    this.action.emit(accion);

    // ALERTA TEMPORAL DE ÉXITO
    // SIMULACIÓN HASTA INTEGRAR EL BACKEND.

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
      cerrar_escape: false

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
        nombre_archivo: `FAIS_${this.paciente().historia_clinica}.pdf`

      });

    } catch (error) {

      console.error('Error al generar FAIS:', error);

    }

  }

}
