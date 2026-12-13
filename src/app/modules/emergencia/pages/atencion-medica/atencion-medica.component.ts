import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { filter, finalize, switchMap, timer } from 'rxjs';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { TableComponent } from '../../../../components/table/table.component';
import { Paginado } from '../../../../interfaces/response.interface';
import {
  FiltrosAtencionesTriaje,
  AtencionTriaje,
} from '../../../../interfaces/emergencia/triaje.interface';
import {
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../interfaces/util.interface';
import { CatalogoEmergenciaService } from '../../../../services/emergencia/catalogo-emergencia.service';
import { TriajeService } from '../../../../services/emergencia/triaje.service';
import { UtilService } from '../../../../services/util.service';
import { badge_estado_atencion } from '../../utils/estado-atencion.util';
import { formatear_nombre_paciente } from '../../utils/nombre-paciente.util';

export function formatear_area_especialidad(area: string | null | undefined): string {
  if (!area) return '-';
  const normalizado = area.trim();
  if (
    normalizado.toLowerCase().includes('tópico') ||
    normalizado.toLowerCase().includes('topico')
  ) {
    return 'Tópico';
  }
  return normalizado;
}

const COLA_MEDICA_FILTROS: FiltrosAtencionesTriaje = {
  documento: '',
  numero_historia: '',
  motivo_consulta: '',
  estado: 'ATENCION_MEDICA',
  prioridad: '',
  personal: '',
  limite: 50,
};

@Component({
  selector: 'app-atencion-medica',
  imports: [CardGeneralComponent, TableComponent],
  templateUrl: './atencion-medica.component.html',
  styleUrl: './atencion-medica.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtencionMedicaComponent {
  private readonly router = inject(Router);
  private readonly triajeService = inject(TriajeService);
  private readonly catalogoEmergenciaService = inject(CatalogoEmergenciaService);
  private readonly utilService = inject(UtilService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly colorPrioridad = new Map<string, string>();

  readonly atenciones = signal<AtencionTriaje[]>([]);
  readonly pagina = signal<Paginado<AtencionTriaje> | null>(null);
  readonly pagina_actual = signal(1);
  readonly cargando = signal(false);
  readonly iniciando_atencion_id = signal<number | null>(null);

  readonly columns: TableColumn<AtencionTriaje>[] = [
    { key: 'codigo_episodio', label: 'Registro' },
    { key: 'fecha_hora_ingreso', label: 'Fecha y Hora' },
    {
      key: 'paciente.nombre_completo',
      label: 'Paciente',
      formatter: (_value, row) => formatear_nombre_paciente(row.paciente),
    },
    { key: 'paciente.edad', label: 'Edad', align: 'center' },
    { key: 'motivo_consulta', label: 'Motivo de Consulta' },
    {
      key: 'area',
      label: 'Área/Especialidad',
      formatter: (_value, row) => formatear_area_especialidad(row.area || row.destino),
    },
    {
      key: 'prioridad',
      label: 'Prioridad',
      align: 'center',
      badge: {
        clases: (_value, row) => this.priority_badge(row.prioridad),
        size: 'sm',
      },
    },
    {
      key: 'estado_nombre',
      label: 'Estado',
      align: 'center',
      badge: {
        texto: (_value, row) =>
          badge_estado_atencion(row.estado_codigo, row.estado_nombre, {
            estado_seguimiento: row.estado_seguimiento,
            fecha_hora_llamada_med: row.fecha_hora_llamada_med,
          }).texto,
        clases: (_value, row) =>
          badge_estado_atencion(row.estado_codigo, row.estado_nombre, {
            estado_seguimiento: row.estado_seguimiento,
            fecha_hora_llamada_med: row.fecha_hora_llamada_med,
          }).clases,
        title: (_value, row) =>
          badge_estado_atencion(row.estado_codigo, row.estado_nombre, {
            estado_seguimiento: row.estado_seguimiento,
            fecha_hora_llamada_med: row.fecha_hora_llamada_med,
          }).title,
        size: 'sm',
      },
    },
  ];

  readonly actions: TableRowAction<AtencionTriaje>[] = [
    {
      id: 'atender',
      label: 'Atender',
      title: 'Iniciar atención médica',
      icon: 'fa-solid fa-bullhorn',
      color: 'primary',
      variant: 'solid',
      iconOnly: true,
      visible: (row) => !row.fecha_hora_llamada_med,
    },
    {
      id: 'continuar',
      label: 'Continuar',
      title: 'Continuar atención médica',
      icon: 'fa-solid fa-arrow-right',
      color: 'primary',
      variant: 'solid',
      iconOnly: true,
      visible: (row) => !!row.fecha_hora_llamada_med,
    },
  ];

  constructor() {
    this.catalogoEmergenciaService.obtenerCatalogos(['niveles_triaje']).subscribe({
      next: ({ data }) => {
        data.niveles_triaje.forEach((nivel) =>
          this.colorPrioridad.set(
            nivel.value,
            this.utilService.color_alerta(nivel.color) ?? 'secondary',
          ),
        );
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(
          error.message ?? 'No se pudieron cargar las prioridades de triaje.',
        ),
    });
    this.iniciar_cola_en_tiempo_real();
  }

  private iniciar_cola_en_tiempo_real(): void {
    if (this.atenciones().length === 0) {
      this.cargando.set(true);
    }

    timer(0, 10000)
      .pipe(
        filter(() => !document.hidden),
        switchMap(() => this.triajeService.cola_medica_paginada({
          filtros: COLA_MEDICA_FILTROS,
          page: this.pagina_actual(),
          per_page: 25,
        })),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: ({ data }) => {
          this.cargando.set(false);
          const nuevas = Array.isArray(data) ? data : data?.data ?? [];
          if (!Array.isArray(data)) {
            this.pagina.set(data);
          }
          this.actualizar_atenciones(nuevas);
          this.cdr.markForCheck();
        },
        error: () => {
          this.cargando.set(false);
        },
      });
  }

  private actualizar_atenciones(nuevas: AtencionTriaje[]): void {
    const actuales = this.atenciones();

    if (actuales.length !== nuevas.length) {
      this.atenciones.set(nuevas);
      return;
    }

    const mapaActuales = new Map(actuales.map((item) => [item.atencion_id, item]));
    let huboCambios = false;

    const actualizadas = nuevas.map((nueva) => {
      const anterior = mapaActuales.get(nueva.atencion_id);
      if (!anterior) {
        huboCambios = true;
        return nueva;
      }

      const cambioEstado =
        anterior.estado_nombre !== nueva.estado_nombre ||
        anterior.estado_codigo !== nueva.estado_codigo;
      const cambioMedico =
        anterior.medico !== nueva.medico ||
        anterior.fecha_hora_llamada_med !== nueva.fecha_hora_llamada_med;
      const cambioPrioridad = anterior.prioridad !== nueva.prioridad;
      const cambioArea = anterior.area !== nueva.area;

      if (cambioEstado || cambioMedico || cambioPrioridad || cambioArea) {
        huboCambios = true;
        return nueva;
      }

      return anterior;
    });

    if (huboCambios) {
      this.atenciones.set(actualizadas);
    }
  }

  ejecutar_accion(event: TableActionEvent<AtencionTriaje>): void {
    if (event.action === 'continuar') {
      void this.router.navigate(['/emergencia/atencion-medica', event.row.atencion_id]);
      return;
    }

    if (event.action !== 'atender') return;

    if (this.iniciando_atencion_id() !== null) return;

    const atencion_id = event.row.atencion_id;
    this.iniciando_atencion_id.set(atencion_id);
    this.triajeService
      .iniciar_atencion(atencion_id, true)
      .pipe(finalize(() => this.iniciando_atencion_id.set(null)))
      .subscribe({
        next: ({ data }) => {
          this.atenciones.update((atenciones) =>
            atenciones.map((atencion) =>
              atencion.atencion_id === atencion_id
                ? {
                    ...atencion,
                    estado_codigo: data.estado_codigo,
                    estado_nombre: data.estado_nombre,
                    fecha_hora_llamada_med: data.fecha_hora_llamada_med,
                  }
                : atencion,
            ),
          );

          void this.router.navigate(['/emergencia/atencion-medica', atencion_id]);
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo iniciar la atención médica.',
          ),
      });
  }

  cargar_cola_medica(): void {
    if (this.cargando()) return;

    this.cargando.set(true);
    this.triajeService
      .cola_medica_paginada({ filtros: COLA_MEDICA_FILTROS, page: this.pagina_actual(), per_page: 25 })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => {
          const nuevas = Array.isArray(data) ? data : data?.data ?? [];
          if (!Array.isArray(data)) {
            this.pagina.set(data);
          }
          this.atenciones.set(nuevas);
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo consultar la cola de Atención Médica.',
          ),
      });
  }

  al_cambiar_pagina(url: string | null): void {
    if (!url) {
      return;
    }

    const pagina = Number(new URL(url).searchParams.get('page'));
    if (!Number.isInteger(pagina) || pagina < 1 || pagina === this.pagina_actual()) {
      return;
    }

    this.pagina_actual.set(pagina);
    this.cargar_cola_medica();
  }

  private priority_badge(priority: string | null): string {
    const color = priority
      ? (this.colorPrioridad.get(priority) ?? 'secondary')
      : 'secondary';

    return `${color} priority-badge-solid`;
  }

}
