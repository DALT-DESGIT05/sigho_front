import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { PaginationComponent } from '../../../../components/pagination/pagination.component';
import { CitaService } from '../../../../services/citas/cita.service';
import { HistorialCita } from '../../../../interfaces/citas/cita.inteface';
import {Links,PaginationMeta} from '../../../../interfaces/response.interface';
import {TableColumn,TableRowAction,TableActionEvent} from '../../../../interfaces/util.interface';
import { ModalComprobanteCitaComponent } from '../../components/historial-citas-page/modal-comprobante-cita/modal-comprobante-cita.component';
import { UtilService } from '../../../../services/util.service';

@Component({
  selector: 'app-historial-citas-page',
  standalone: true,
  imports:[
            CardGeneralComponent,ModalComprobanteCitaComponent,
            TableComponent,
            PaginationComponent
          ],
  templateUrl: './historial_citas-page.component.html',
  styleUrl: './historial_citas-page.component.scss'
})
export class HistorialCitasPage implements OnInit {

  private readonly citaService = inject(CitaService);
  private readonly utilService = inject(UtilService);
  readonly citas = signal<HistorialCita[]>([]);
  readonly links = signal<Links[]>([]);
  readonly meta = signal<PaginationMeta | null>(null);
  readonly paginaActual = signal(1);
  readonly porPagina = signal(25);
  readonly cargando = signal(false);
  readonly errorConsulta = signal('');
  readonly procesandoPdf = signal(false);
  readonly citasTabla = computed(() => {const inicio = (this.paginaActual() - 1) * this.porPagina();return this.citas().map((cita, index) => ({ ...cita, numero: inicio + index + 1})); });
  private readonly modalComprobante =viewChild.required(ModalComprobanteCitaComponent);
  readonly accionesCitas: TableRowAction<ReturnType<typeof this.citasTabla>[number]>[] = [
    {
      id: 'imprimir',
      icon: 'fa-solid fa-print',
      color: 'primary',
      variant: 'outline',
      iconOnly: true,
      title: 'Imprimir cita',
      visible: row => row.situacion_id === 173,
      disabled: () => this.procesandoPdf()
    }
  ];


  ngOnInit(): void {
    void this.listarHistorial();
  }

  /** Consulta el historial de citas desde el backend. */
  async listarHistorial(pagina: number = 1): Promise<void> {

    if (this.cargando()) return;

    this.cargando.set(true);
    this.errorConsulta.set('');

    try {

      const { data } = await firstValueFrom(this.citaService.list_historial(pagina, this.porPagina(), true ) );
      this.citas.set(data.items);
      this.links.set(data.links);
      this.meta.set(data.meta);
      this.paginaActual.set(data.meta.current_page);
      this.porPagina.set(data.meta.per_page);

    } catch (error) {

      console.error('Error al consultar el historial:', error);

      this.errorConsulta.set( 'No se pudo consultar el historial de citas. Inténtelo nuevamente.');

    } finally {

      this.cargando.set(false);

    }
  }

  /** Cambia la página del historial. */
  cambiarPagina(url: string): void {

    if (this.cargando()) return;

    try {

      const pagina = Number( new URL(url).searchParams.get('page'));

      if (!Number.isInteger(pagina) || pagina < 1) return;
      if (pagina === this.paginaActual()) return;

      const ultimaPagina = this.meta()?.last_page;

      if (ultimaPagina !== undefined && pagina > ultimaPagina) return;

      void this.listarHistorial(pagina);

    } catch {

      this.errorConsulta.set('No se pudo obtener la página solicitada.');

    }
  }

  // Columnas de la tabla
  readonly columnasCitas: TableColumn<ReturnType<typeof this.citasTabla>[number] >[] = [
    {
      key: 'numero',
      label: 'N.º',
      align: 'center'
    },
    {
      key: 'fecha',
      label: 'FECHA',
      align: 'center',
      formatter: value => this.formatearFecha(value)
    },
    {
      key: 'ipress',
      label: 'IPRESS',
      align: 'center'
    },
    {
      key: 'paciente',
      label: 'PACIENTE',
      formatter: value => this.utilService.format_full_name(value)
    },
    {
      key: 'especialidad',
      label: 'ESPECIALIDAD'
    },
    {
      key: 'medico',
      label: 'MÉDICO',
      formatter: value => this.utilService.format_full_name(value)
    },
    {
      key: 'actividad',
      label: 'ACTIVIDAD'
    },
    {
      key: 'hora',
      label: 'HORA',
      align: 'center',
      icon: 'fa-regular fa-clock'
    },
    {
      key: 'situacion',
      label: 'SITUACIÓN',
      align: 'center',
      badge: {
        clases: (_value, row) =>
          this.colorSituacion(row.situacion_id),
        size: 'sm',
        width: '120px'
      }
    }
  ];

  /** Formatea la fecha recibida desde el backend. */
  private formatearFecha(value: unknown): string {

    if (!value) return '-';

    const [anio, mes, dia] = String(value).split('-');

    return `${dia}/${mes}/${anio}`;
  }

  /** Determina el color según el código de situación. */
  colorSituacion(situacion: number | null): string {

    switch (situacion) {

      case 173:
        return 'warning';

      case 174:
        return 'danger';

      default:
        return 'secondary';
    }
  }


  /** Gestiona las acciones de una cita. */
  onAccionCita(event: TableActionEvent<ReturnType<typeof this.citasTabla>[number]> ): void {

    if (event.action !== 'imprimir') return;

    void this.obtenerComprobanteCita(event.row.cita);

  }

  /** Obtiene el comprobante PDF de la cita seleccionada. */
  async obtenerComprobanteCita(cita: number): Promise<void> {

    if (this.procesandoPdf()) return;

    this.procesandoPdf.set(true);
    this.errorConsulta.set('');

    try {

      const archivo = await firstValueFrom(this.citaService.pdf_cita(cita, true));
      this.modalComprobante().abrir(archivo,true);

    } catch (error) {

      console.error('Error al obtener el comprobante:', error);

      this.errorConsulta.set( 'No se pudo obtener el comprobante de la cita.');

    } finally {

      this.procesandoPdf.set(false);

    }

  }


}
