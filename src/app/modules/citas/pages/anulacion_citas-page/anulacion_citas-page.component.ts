import {Component,computed,inject,OnInit, signal,viewChild} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { PaginationComponent } from '../../../../components/pagination/pagination.component';
import { CitaService } from '../../../../services/citas/cita.service';
import { HistorialCita } from '../../../../interfaces/citas/cita.inteface';
import {Links,PaginationMeta} from '../../../../interfaces/response.interface';
import {TableColumn,TableRowAction, TableActionEvent} from '../../../../interfaces/util.interface';
import { UtilService } from '../../../../services/util.service';

@Component({
  selector: 'app-anulacion-citas-page',
  standalone: true,
  imports:[
            CardGeneralComponent,
            TableComponent,
            AlertDialogComponent,
            PaginationComponent
          ],
  templateUrl: './anulacion_citas-page.component.html',
  styleUrl: './anulacion_citas-page.component.scss'
})
export class AnulacionCitasPage implements OnInit {

  private readonly citaService = inject(CitaService);
  private readonly utilService = inject(UtilService);
  readonly alertaAnulacion =viewChild.required<AlertDialogComponent>('alertaAnulacion');
  readonly citas = signal<HistorialCita[]>([]);
  readonly links = signal<Links[]>([]);
  readonly meta = signal<PaginationMeta | null>(null);
  readonly paginaActual = signal(1);
  readonly porPagina = signal(25);
  readonly cargando = signal(false);
  readonly anulandoCita = signal(false);
  readonly errorConsulta = signal('');
  readonly citasTabla = computed(() => {const inicio =(this.paginaActual() - 1) * this.porPagina(); return this.citas().map((cita, index) => ({ ...cita, numero: inicio + index + 1})); });

  ngOnInit(): void {
    void this.listarAnulables();
  }


  /** Consulta las citas disponibles para anular. */
  async listarAnulables(pagina: number = 1): Promise<void> {

    if (this.cargando()) return;

    this.cargando.set(true);
    this.errorConsulta.set('');

    try {

      let { data } = await firstValueFrom(
        this.citaService.list_anulables( pagina,this.porPagina(), true ));

      // Corrige la página cuando se elimina
      // el último registro de una página.
      if (pagina > data.meta.last_page) {

        const respuesta = await firstValueFrom(
          this.citaService.list_anulables(
            data.meta.last_page,this.porPagina(), true
          ) );

        data = respuesta.data;

      }

      this.citas.set(data.items);
      this.links.set(data.links);
      this.meta.set(data.meta);

      this.paginaActual.set(data.meta.current_page);
      this.porPagina.set(data.meta.per_page);

    } catch (error) {

      console.error(
        'Error al consultar las citas anulables:',
        error
      );

      this.errorConsulta.set(
        'No se pudo consultar las citas disponibles para anular.'
      );

    } finally {

      this.cargando.set(false);

    }

  }

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  /** Cambia la página del listado. */
  cambiarPagina(url: string): void {

    if (this.cargando() || this.anulandoCita()) return;

    try {

      const pagina = Number(new URL(url).searchParams.get('page'));

      if (!Number.isInteger(pagina) || pagina < 1) return;
      if (pagina === this.paginaActual()) return;

      const ultimaPagina = this.meta()?.last_page;

      if ( ultimaPagina !== undefined && pagina > ultimaPagina) return;

      void this.listarAnulables(pagina);

    } catch {

      this.errorConsulta.set( 'No se pudo obtener la página solicitada.');

    }

  }

  readonly columnasCitas: TableColumn<ReturnType<typeof this.citasTabla>[number]>[] = [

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
    }

  ];

  /** Formatea la fecha recibida desde el backend. */
  private formatearFecha(value: unknown): string {

    if (!value) return '-';

    const [anio, mes, dia] = String(value).split('-');

    return `${dia}/${mes}/${anio}`;

  }

  // ==========================================
  // ACCIONES DE LA TABLA
  // ==========================================

  readonly accionesCitas: TableRowAction<ReturnType<typeof this.citasTabla>[number]>[] = [

    {
      id: 'anular',
      action: 'delete',
      iconOnly: true,
      title: 'Anular cita',
      variant: 'outline',
      color: 'danger',
      visible: row => row.puede_anular,
      disabled: () =>
        this.anulandoCita() || this.cargando()
    }

  ];

  async onAccionCita(event: TableActionEvent< ReturnType<typeof this.citasTabla>[number] > ): Promise<void> {

    if (event.action !== 'anular' ||this.anulandoCita() ||this.cargando()) return;

    const cita = event.row;

    if (!cita.puede_anular) return;

    const alerta = this.alertaAnulacion();
    this.anulandoCita.set(true);

    try {

      // Confirmación de anulación
      const confirmado = await alerta.open({
        tipo: 'confirm',
        diseno: 'centrado',
        titulo: 'Anular cita',
        mensaje: `¿Está seguro de anular la cita de ${cita.especialidad ?? 'consulta médica'}, programada para el ${this.formatearFecha(cita.fecha)} a las ${cita.hora ?? '-'}?`,
        imagen: 'icono_de_no_aceptacion',
        texto_confirmar: 'Sí, anular',
        texto_cancelar: 'Cancelar',
        color_confirmar: 'danger',
        mostrar_cancelar: true,
        cerrar_fuera: false,
        cerrar_escape: false
      });

      if (!confirmado) return;

      const { message } = await firstValueFrom(this.citaService.anular_cita(cita.cita,true));
      this.citas.update(citas =>citas.filter(item => item.cita !== cita.cita) );
      await this.listarAnulables(this.paginaActual());

      // Confirmación de éxito
      await alerta.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Cita anulada',
        mensaje: message || 'La cita se anuló correctamente.',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_aceptacion'
      });

    } catch (error) {

      console.error('Error al anular la cita:', error);

      await alerta.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'Error de anulación',
        mensaje: 'No se pudo anular la cita. Inténtelo nuevamente.',
        imagen: 'icono_de_no_aceptacion',
        texto_confirmar: 'Aceptar',
        color_confirmar: 'danger',
        cerrar_fuera: false,
        cerrar_escape: false
      });

    } finally {

      this.anulandoCita.set(false);

    }

  }

}
