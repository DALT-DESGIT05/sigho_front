import { Component, signal, viewChild } from '@angular/core';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';



@Component({
  selector: 'app-anulacion-citas-page',
  standalone: true,
  imports:[
            CardGeneralComponent,TableComponent,AlertDialogComponent
          ],
  templateUrl: './anulacion_citas-page.component.html',
  styleUrl: './anulacion_citas-page.component.scss'
})
export class AnulacionCitasPage {

  readonly alertaAnulacion = viewChild<AlertDialogComponent>('alertaAnulacion');
  readonly anulandoCita = signal(false);

  // Datos temporales para pruebas visuales
  readonly citas = signal<CitaAnulacion[]>([
    {
      id: 1,
      numero: 1,
      ipress: 'HOSPI',
      actividad_medica: 'CONSULTA MÉDICA',
      especialidad: 'GASTROENTEROLOGÍA',
      paciente: 'PÉREZ GARCÍA MARÍA',
      fecha: '21/12/2026',
      hora: '10:00',
      medico: 'DR. RAMÍREZ TORRES JUAN',
      turno: 'MAÑANA'
    }
  ]);

  // Columnas de la tabla
  readonly columnasCitas = [
    { key: 'numero', label: 'N.º', align: 'center' as const },
    { key: 'ipress', label: 'IPRESS', align: 'center' as const },
    { key: 'actividad_medica', label: 'ACTIVIDAD MÉDICA', align: 'center' as const },
    { key: 'especialidad', label: 'ESPECIALIDAD', align: 'center' as const },
    { key: 'paciente', label: 'PACIENTE', align: 'center' as const },
    { key: 'fecha', label: 'FECHA', align: 'center' as const },
    { key: 'hora', label: 'HORA', align: 'center' as const },
    { key: 'medico', label: 'MÉDICO', align: 'center' as const },
    { key: 'turno', label: 'TURNO', align: 'center' as const }
  ];

  // Acciones de la tabla
  readonly accionesCitas = [
    {
      id: 'anular',
      action: 'delete' as const,
      iconOnly: true,
      title: 'Anular cita',
      variant: 'outline' as const
    }
  ];

  // Evento de acción
 async onAccionCita(event: { action: string; row: CitaAnulacion; }): Promise<void> {

    if (event.action !== 'anular' || this.anulandoCita()) {
      return;
    }

    const cita = event.row;
    const alerta = this.alertaAnulacion();

    if (!alerta) return;

    this.anulandoCita.set(true);

    try {

      const confirmado = await alerta.open({
        tipo: 'confirm',
        diseno: 'centrado',
        titulo: 'Anular cita',
        mensaje: `¿Está seguro de anular la cita de ${cita.especialidad}, programada para el ${cita.fecha} a las ${cita.hora}?`,
        imagen: 'icono_de_no_aceptacion',
        texto_confirmar: 'Sí, anular',
        texto_cancelar: 'Cancelar',
        color_confirmar: 'danger',
        mostrar_cancelar: true,
        cerrar_fuera: false,
        cerrar_escape: false
      });

      if (!confirmado) return;

      // Anulación temporal hasta integrar el backend
      this.citas.update(citas =>
        citas
          .filter(item => item.id !== cita.id)
          .map((item, index) => ({
            ...item,
            numero: index + 1
          }))
      );

      await alerta.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Cita anulada',
        mensaje: 'La cita se anuló correctamente.',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_aceptacion'
      });

    } finally {
      this.anulandoCita.set(false);
    }
  }

}
