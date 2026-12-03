import { ChangeDetectionStrategy, Component, computed,signal, viewChild,} from '@angular/core';
import { ModalComponent } from '../../../../../components/modal/modal.component';
import { TableComponent } from '../../../../../components/table/table.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { ImageLazyComponent } from '../../../../../components/image-lazy/image-lazy.component';
import { TableColumn,TableRowAction,TableActionEvent,} from '../../../../../interfaces/util.interface';

interface PacienteOrdenes {
  historia_clinica: string;
  apellidos_nombres: string;
}

interface OrdenPaciente {
  id: number;
  numero_orden: string;
  tipo_orden: string;
  especialidad: string;
  medico: string;
}

@Component({
  selector: 'app-ordenes-paciente',
  standalone: true,
  imports:[
            ModalComponent,
            TableComponent,
            ButtonComponent,
            ImageLazyComponent,
          ],
  templateUrl: './ordenes-paciente.component.html',
  styleUrl: './ordenes-paciente.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdenesPacienteComponent {

  private readonly modal = viewChild.required(ModalComponent);
  readonly paciente = signal<PacienteOrdenes | null>(null);
  readonly ordenes = signal<OrdenPaciente[]>([]);
  readonly cargando = signal(false);
  readonly totalOrdenes = computed(() => this.ordenes().length);

  // COLUMNAS DE LA TABLA

  readonly columnas: TableColumn<OrdenPaciente>[] = [
    {
      key: 'numero_orden',
      label: 'N° ORDEN',
      align: 'center',
      cssClass: 'text-nowrap',
      headerCssClass: 'text-nowrap',
    },
    {
      key: 'tipo_orden',
      label: 'TIPO ORDEN',
      align: 'start',
      headerCssClass: 'text-nowrap',
    },
    {
      key: 'especialidad',
      label: 'ESPECIALIDAD',
      align: 'start',
    },
    {
      key: 'medico',
      label: 'MÉDICO',
      align: 'start',
      cssClass: 'text-nowrap',
    },
  ];

  // ACCIONES

  readonly acciones: TableRowAction<OrdenPaciente>[] = [
    {
      id: 'imprimir',
      icon: 'fa-solid fa-print',
      title: 'Imprimir orden',
      color: 'primary',
      variant: 'outline',
      iconOnly: true,
    },
  ];

  // DATOS TEMPORALES

  private readonly ordenesMock: OrdenPaciente[] = [
    {
      id: 1,
      numero_orden: '08780',
      tipo_orden: 'RESONANCIA',
      especialidad: 'TRAUMATOLOGÍA',
      medico: 'Dr. MÉDICO DE EJEMPLO 01',
    },
    {
      id: 2,
      numero_orden: '08781',
      tipo_orden: 'RADIOGRAFÍA',
      especialidad: 'TRAUMATOLOGÍA',
      medico: 'Dr. MÉDICO DE EJEMPLO 01',
    },
    {
      id: 3,
      numero_orden: '08782',
      tipo_orden: 'LABORATORIO',
      especialidad: 'MEDICINA INTERNA',
      medico: 'Dra. MÉDICO DE EJEMPLO 02',
    },
  ];

  // ABRIR MODAL

  abrir(paciente: PacienteOrdenes): void {

    this.paciente.set(paciente);

    // Temporal: posteriormente se cargarán
    // las órdenes reales del paciente.

    this.ordenes.set([...this.ordenesMock]);

    this.modal().open();

  }

  // SELECCIONAR ACCIÓN

  seleccionarAccion(
    evento: TableActionEvent<OrdenPaciente>
  ): void {

    switch (evento.action) {

      case 'imprimir':
        this.imprimirOrden(evento.row);
        break;

    }

  }

  // IMPRIMIR ORDEN

  private imprimirOrden(orden: OrdenPaciente): void {

    // Pendiente de integración con backend.

    console.log('Imprimir orden:', orden);

  }

  // CERRAR MODAL

  cerrar(): void {
    this.modal().close();
  }

}
