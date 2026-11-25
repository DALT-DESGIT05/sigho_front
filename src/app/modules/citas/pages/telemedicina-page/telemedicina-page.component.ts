import { Component, signal, viewChild } from '@angular/core';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { ModalTerminosCondicionesTelemedicinaComponent } from '../../components/telemedicina-page/modal-terminos-condiciones-telemedicina/modal-terminos-condiciones-telemedicina.component';
import { TableControlChange,TableActionEvent } from '../../../../interfaces/util.interface';
import { ModalDetalleCitaTelemedicinaComponent } from '../../components/telemedicina-page/modal-detalle-cita-telemedicina/modal-detalle-cita-telemedicina.component';

@Component({
  selector: 'app-telemedicina-page',
  standalone: true,
  imports:[
            CardGeneralComponent,TableComponent,  ModalTerminosCondicionesTelemedicinaComponent,ModalDetalleCitaTelemedicinaComponent
          ],
  templateUrl: './telemedicina-page.component.html',
  styleUrl: './telemedicina-page.component.scss'
})
export class TelemedicinaPage {

  private readonly modalTerminos = viewChild.required(ModalTerminosCondicionesTelemedicinaComponent);
  private readonly citaSeleccionada = signal<number | null>(null);
  private readonly modalDetalleCita = viewChild.required(ModalDetalleCitaTelemedicinaComponent);

  // Datos ficticios para pruebas visuales
  readonly citas = signal([
    {
      id: 1,
      numero: 1,
      ipress: 'HOSPI',
      fecha: '25/11/2026',
      hora: '15:00',
      especialidad: 'GASTROENTEROLOGÍA',
      medico: 'Dr. RODRÍGUEZ ULLOA Carlos',
      paciente: 'PÉREZ GARCÍA Juan',
      pago: 'Coberturado',
      acepta_terminos: false,
      link_meet: ''
    },

  ]);

  // Columnas de la tabla
  readonly columnasCitas = [
    {
      key: 'numero',
      label: 'N.º',
      align: 'center' as const
    },
    {
      key: 'ipress',
      label: 'IPRESS',
      align: 'center' as const
    },
    {
      key: 'fecha',
      label: 'FECHA CITA',
      align: 'center' as const
    },
    {
      key: 'hora',
      label: 'HORA',
      align: 'center' as const
    },
    {
      key: 'especialidad',
      label: 'ESPECIALIDAD',
      align: 'center' as const
    },
    {
      key: 'medico',
      label: 'MÉDICO',
      align: 'center' as const
    },
    {
      key: 'paciente',
      label: 'PACIENTE',
      align: 'center' as const
    },
    {
      key: 'pago',
      label: 'PAGO',
      align: 'center' as const,
      badge: {
        clases: (value: unknown) =>
          this.colorPago(String(value)),
        size: 'sm' as const,
        width: '120px'
      }
    },
    {
      key: 'acepta_terminos',
      label: 'TÉRMINOS Y CONDICIONES',
      align: 'center' as const,
      check: {
        value: (value: unknown) => value === true,
        label: 'Acepto los términos y condiciones',
        disabled: (
          value: unknown,
          row: { acepta_terminos: boolean }
        ) => row.acepta_terminos,
        size: 'sm' as const,
        font_size: 'inherit',
        bold: true,
        hover: true
      }
    }
  ];

  // Acciones de la tabla
  readonly accionesCitas = [
    {
      id: 'ver_cita',
      label: 'Ver cita',
      icon: 'fa-solid fa-video',
      color: 'danger' as const,
      variant: 'solid' as const,
      title: 'Ver detalle de cita virtual',
      visible: (row: { acepta_terminos: boolean }) =>
        row.acepta_terminos
    }
  ];

  // Colores del estado de pago
  colorPago(pago: string): string {
    switch (pago) {
      case 'Coberturado':
        return 'warning';

      case 'Pagado':
        return 'success';

      default:
        return 'secondary';
    }
  }

  // Acción temporal para visualizar la cita
  onAccionCita(event: TableActionEvent<ReturnType<typeof this.citas>[number]> ): void {

    if (event.action !== 'ver_cita') return;
    if (!event.row.acepta_terminos) return;
    this.modalDetalleCita().abrir(event.row);
  }

  onControlChange(event: TableControlChange<ReturnType<typeof this.citas>[number]>): void {

    if ( event.type !== 'check' || event.column.key !== 'acepta_terminos' ||event.value !== true ) {
      return;
    }

    this.citaSeleccionada.set(event.row.id);
    this.modalTerminos().abrir();
  }

  aceptarTerminos(): void {

    const id = this.citaSeleccionada();

    if (id === null) return;

    this.citas.update(citas => citas.map(cita => cita.id === id? { ...cita, acepta_terminos: true }: cita ));
  }

  cerrarTerminos(): void {
    this.citaSeleccionada.set(null);
  }
}
