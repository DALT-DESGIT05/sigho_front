import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormField, form } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Subject, debounceTime, finalize, filter, switchMap, timer } from 'rxjs';
import { ButtonComponent } from '../../../../components/button/button.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { InputTextComponent } from '../../../../components/input-text/input-text.component';
import { ImagenPipe } from '../../../../pipes/imagen.pipe';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { TableComponent } from '../../../../components/table/table.component';
import {
  FiltrosAtencionesTriaje,
  PacienteTriaje,
  AtencionTriaje,
  TriajeTicket,
} from '../../../../interfaces/emergencia/triaje.interface';
import {
  PaletteColor,
  TableActionEvent,
  TableColumn,
  TableRowAction,
} from '../../../../interfaces/util.interface';
import { CatalogoEmergenciaService } from '../../../../services/emergencia/catalogo-emergencia.service';
import { TriajeService } from '../../../../services/emergencia/triaje.service';
import { UtilService } from '../../../../services/util.service';
import { badge_estado_triaje } from '../../utils/estado-triaje.util';
import { formatear_nombre_paciente as formatear_nombre } from '../../utils/nombre-paciente.util';
import { formatear_nombre_medico } from '../../utils/nombre-medico.util';
import { etiqueta_sexo } from '../../utils/sexo.util';
import { RegistroTriajeComponent } from '../registro-triaje/registro-triaje.component';

const FILTROS_INICIALES: FiltrosAtencionesTriaje = {
  documento: '',
  numero_historia: '',
  motivo_consulta: '',
  estado: '',
  prioridad: '',
  personal: '',
  limite: 50,
};

@Component({
  selector: 'app-pacientes-triaje',
  imports: [
    FormField,
    ButtonComponent,
    CardGeneralComponent,
    InputTextComponent,
    ModalComponent,
    AlertDialogComponent,
    ImagenPipe,
    RegistroTriajeComponent,
    SelectComponent,
    TableComponent,
  ],
  templateUrl: './pacientes-triaje.component.html',
  styleUrl: './pacientes-triaje.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PacientesTriajeComponent {
  private readonly router = inject(Router);
  private readonly triajeService = inject(TriajeService);
  private readonly catalogoEmergenciaService = inject(CatalogoEmergenciaService);
  private readonly utilService = inject(UtilService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly modal_triaje = viewChild<ModalComponent>('modal_triaje');
  private readonly modal_ticket = viewChild<ModalComponent>('modal_ticket');
  private readonly dialogoAlerta = viewChild.required<AlertDialogComponent>('dialogoAlerta');
  private readonly registro_triaje = viewChild<RegistroTriajeComponent>('registro_triaje');
  private readonly ticket_impresion = viewChild<ElementRef<HTMLElement>>('ticket_impresion');
  readonly colorPrioridad = signal<Record<string, PaletteColor>>({});

  readonly filtros = signal({ ...FILTROS_INICIALES });
  readonly filtros_form = form(this.filtros);
  private filtros_inicializados = false;
  private readonly filtroTrigger$ = new Subject<void>();
  private readonly auto_filtro = effect(() => {
    this.filtros();
    if (!this.filtros_inicializados) {
      this.filtros_inicializados = true;
      return;
    }
    this.filtroTrigger$.next();
  });
  readonly listado = signal<AtencionTriaje[]>([]);
  readonly paginaActual = signal(1);
  readonly cargando = signal(false);
  readonly buscando = signal(false);
  readonly prioridadOptions = signal<SelectOption[]>([]);
  readonly personalOptions = signal<SelectOption[]>([]);
  readonly mostrar_modal_triaje = signal(false);
  readonly mostrar_modal_ticket = signal(false);
  readonly atencion_en_triaje = signal<AtencionTriaje | null>(null);
  readonly ticket_triaje = signal<TriajeTicket | null>(null);
  readonly paciente_ticket = signal('');
  readonly cargando_ticket_atencion_id = signal<number | null>(null);
  readonly registro_triaje_guardando = computed(() => this.registro_triaje()?.guardando() ?? false);
  readonly puede_buscar = computed(() => {
    const filtros = this.filtros();
    return Boolean(
      filtros.estado?.trim() ||
      filtros.prioridad?.trim() ||
      filtros.documento?.trim() ||
      filtros.personal?.trim() ||
      filtros.numero_historia?.trim() ||
      filtros.motivo_consulta?.trim(),
    );
  });

  readonly estadoOptions = signal<SelectOption[]>([
    { value: '', label: 'Todos' },
  ]);

  readonly columns: TableColumn<AtencionTriaje>[] = [
    { key: 'codigo_episodio', label: 'Registro' },
    { key: 'fecha_hora_ingreso', label: 'Fecha y Hora' },
    {
      key: 'paciente.nombre_completo',
      label: 'Paciente',
      formatter: (_value, row) => this.formatear_dato_paciente(row.paciente),
    },
    { key: 'paciente.edad', label: 'Edad', align: 'center' },
    { key: 'motivo_ingreso', label: 'Motivo de Ingreso' },
    { key: 'destino', label: 'Área / Especialidad' },
    {
      key: 'prioridad',
      label: 'Prioridad',
      align: 'center',
      badge: {
        texto: (_value, row) => row.prioridad ?? '-',
        clases: (_value, row) => this.priority_badge(row.prioridad),
        size: 'sm',
      },
    },
    {
      key: 'medico',
      label: 'Médico',
      formatter: (_value, row) => formatear_nombre_medico(row.medico) || 'Por Asignar',
    },
    {
      key: 'estado_nombre',
      label: 'Estado',
      align: 'center',
      badge: {
        texto: (value, row) =>
          badge_estado_triaje(
            row.estado_codigo,
            value == null ? row.estado_nombre : String(value),
          ).texto,
        clases: (value, row) =>
          badge_estado_triaje(
            row.estado_codigo,
            value == null ? row.estado_nombre : String(value),
          ).clases,
        title: (value, row) =>
          badge_estado_triaje(
            row.estado_codigo,
            value == null ? row.estado_nombre : String(value),
          ).title,
        size: 'sm',
      },
    },
  ];

  readonly actions: TableRowAction<AtencionTriaje>[] = [
    {
      id: 'triar',
      label: 'Triar',
      title: 'Triar',
      icon: 'fa-solid fa-stethoscope',
      color: 'primary',
      iconOnly: true,
      visible: (seguimiento) =>
        seguimiento.estado_seguimiento === 'PENDIENTE_TRIAJE' ||
        seguimiento.estado_codigo === 'PTRI' ||
        seguimiento.estado_codigo === 'ETRI' ||
        seguimiento.estado_codigo === 'REEV',
    },
    {
      id: 'ver_ticket',
      label: 'Ver ticket',
      title: 'Ver ticket',
      icon: 'fa-solid fa-ticket',
      color: 'primary',
      iconOnly: true,
      visible: (seguimiento) =>
        seguimiento.estado_seguimiento === 'TRIADO' ||
        seguimiento.estado_codigo === 'TRI',
      disabled: (seguimiento) => this.cargando_ticket_atencion_id() === seguimiento.atencion_id,
    },
    {
      id: 'anular',
      label: 'Anular',
      title: 'Anular triaje',
      icon: 'fa-solid fa-trash',
      color: 'danger',
      iconOnly: true,
      visible: (seguimiento) =>
        seguimiento.estado_codigo !== 'ANU' && seguimiento.estado_codigo !== 'SIAT_10',
    },
  ];

  constructor() {
    this.filtroTrigger$
      .pipe(
        debounceTime(300),
        switchMap(() =>
          this.triajeService.listar_atenciones(
            {
              filtros: this.filtros(),
              page: this.paginaActual(),
              per_page: 25,
            },
            false,
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: ({ data }) => {
           this.actualizar_listado(data);
        },
      });
    this.catalogoEmergenciaService.obtenerCatalogos(['niveles_triaje', 'estados_triaje']).subscribe({
      next: ({ data }) => {
        const niveles = data.niveles_triaje ?? [];
        this.prioridadOptions.set([
          { value: '', label: 'Todas' },
          ...niveles.map((nivel) => ({
            value: nivel.value,
            label: `${nivel.value} - ${nivel.label}`,
          })),
        ]);
        this.colorPrioridad.set(Object.fromEntries(
          niveles.map((nivel) => [
            nivel.value,
            this.utilService.color_alerta(nivel.color) ?? 'secondary',
          ]),
        ));
        if (data.estados_triaje && data.estados_triaje.length > 0) {
          this.estadoOptions.set([
            { value: '', label: 'Todos' },
            ...data.estados_triaje.map((estado) => ({
              value: estado.codigo,
              label: estado.label,
            })),
          ]);
        }
      },
      error: (error: { message?: string }) =>
        this.utilService.mostrar_error(
          error.message ?? 'No se pudieron cargar los catálogos de triaje.',
        ),
    });
    this.iniciar_actualizacion_automatica();
  }

  private iniciar_actualizacion_automatica(): void {
    if (this.listado().length === 0) {
      this.cargando.set(true);
    }

    timer(0, 10000)
      .pipe(
        filter(() => !document.hidden && !this.buscando() && !this.mostrar_modal_triaje() && !this.mostrar_modal_ticket()),
        switchMap(() => this.triajeService.listar_atenciones({
          filtros: this.filtros(),
          page: this.paginaActual(),
          per_page: 25,
        }, false)),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: ({ data }) => {
          this.cargando.set(false);
           this.actualizar_listado(data);
           this.actualizar_opciones_personal(data);
          this.cdr.markForCheck();
        },
        error: () => {
          this.cargando.set(false);
        },
      });
  }

  private actualizar_listado(registros_recibidos: AtencionTriaje[] | undefined): void {
    const registros = Array.isArray(registros_recibidos) ? registros_recibidos : [];
    const actuales = this.listado();

    if (actuales.length !== registros.length) {
      this.listado.set(registros);
      return;
    }

    const mapaActuales = new Map(actuales.map((item) => [item.atencion_id, item]));
    let huboCambios = false;

    const actualizados = registros.map((nuevo) => {
      const anterior = mapaActuales.get(nuevo.atencion_id);
      if (!anterior) {
        huboCambios = true;
        return nuevo;
      }

      const cambioEstado =
        anterior.estado_nombre !== nuevo.estado_nombre ||
        anterior.estado_seguimiento !== nuevo.estado_seguimiento ||
        anterior.estado_codigo !== nuevo.estado_codigo;
      const cambioMedico =
        anterior.medico !== nuevo.medico ||
        anterior.programacion_personal_id !== nuevo.programacion_personal_id ||
        anterior.fecha_hora_llamada_med !== nuevo.fecha_hora_llamada_med;
      const cambioPrioridad =
        anterior.prioridad !== nuevo.prioridad ||
        anterior.prioridad_nombre !== nuevo.prioridad_nombre;
      const cambioDestino = anterior.destino !== nuevo.destino || anterior.area !== nuevo.area;

      if (cambioEstado || cambioMedico || cambioPrioridad || cambioDestino) {
        huboCambios = true;
        return nuevo;
      }

      return anterior;
    });

    if (huboCambios) {
      this.listado.set(actualizados);
    }
  }

  nueva_admision(): void {
    void this.router.navigate(['/emergencia/admision']);
  }

  ejecutar_accion(event: TableActionEvent<AtencionTriaje>): void {
    if (
      event.action === 'triar' &&
      (event.row.estado_seguimiento === 'PENDIENTE_TRIAJE' ||
        event.row.estado_codigo === 'PTRI' ||
        event.row.estado_codigo === 'ETRI' ||
        event.row.estado_codigo === 'REEV')
    ) {
      this.abrir_modal_triaje(event.row);
      return;
    }

    if (
      event.action === 'ver_ticket' &&
      (event.row.estado_seguimiento === 'TRIADO' || event.row.estado_codigo === 'TRI')
    ) {
      this.abrir_ticket(event.row);
      return;
    }

    if (event.action === 'anular') {
      this.anular_triaje(event.row);
    }
  }

  async anular_triaje(atencion: AtencionTriaje): Promise<void> {
    const confirmado = await this.dialogoAlerta().open({
      tipo: 'warning',
      titulo: 'Anular triaje',
      mensaje: '¿Está seguro de anular el proceso de triaje de esta atención?',
      mostrar_cancelar: true,
      texto_confirmar: 'Sí, anular',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
    });
    if (!confirmado) {
      return;
    }

    this.triajeService.anular(atencion.atencion_id).subscribe({
      next: () => {
        void this.dialogoAlerta().open({
          tipo: 'success',
          titulo: 'Triaje anulado',
          mensaje: 'Triaje anulado correctamente.',
          imagen: 'icono_de_aceptacion',
          texto_confirmar: 'Aceptar',
          color_confirmar: 'primary',
        });
        const filtroEstado = this.filtros().estado?.trim();
        this.listado.update((rows) =>
          filtroEstado && filtroEstado !== 'ANU' && filtroEstado !== 'SIAT_10'
            ? rows.filter((item) => item.atencion_id !== atencion.atencion_id)
            : rows.map((item) =>
                item.atencion_id === atencion.atencion_id
                  ? { ...item, estado_codigo: 'ANU', estado_nombre: 'Anulado' }
                  : item,
              ),
        );
      },
      error: (error: { message?: string }) => {
        void this.dialogoAlerta().open({
          tipo: 'error',
          titulo: 'Error al anular',
          mensaje: error.message ?? 'No se pudo anular el triaje.',
          texto_confirmar: 'Entendido',
          color_confirmar: 'danger',
        });
      },
    });
  }

  formatear_nombre_paciente(paciente: PacienteTriaje | null | undefined): string {
    return formatear_nombre(paciente);
  }

  formatear_dato_paciente(paciente: PacienteTriaje | null | undefined): string {
    return this.formatear_nombre_paciente(paciente);
  }

  titulo_modal_triaje(atencion: AtencionTriaje): string {
    const paciente = atencion.paciente;
    const nombre = this.formatear_nombre_paciente(paciente);
    const partesInfo: string[] = [];

    if (paciente?.edad !== null && paciente?.edad !== undefined) {
      partesInfo.push(`${paciente.edad} ${paciente.edad === 1 ? 'año' : 'años'}`);
    }

    const sexo = etiqueta_sexo(paciente?.sexo, paciente?.sexo_codigo);
    if (sexo) {
      partesInfo.push(sexo);
    }

    const info = partesInfo.length > 0 ? ` - ${partesInfo.join(' ')}` : '';
    return `Registro de Triaje - ${nombre}${info}`;
  }

  abrir_modal_triaje(atencion: AtencionTriaje): void {
    this.atencion_en_triaje.set(atencion);
    this.mostrar_modal_triaje.set(true);
    setTimeout(() => this.modal_triaje()?.open());
  }

  cerrar_modal_triaje(): void {
    this.mostrar_modal_triaje.set(false);
    this.atencion_en_triaje.set(null);

    if (this.ticket_triaje()) {
      this.mostrar_modal_ticket.set(true);
      setTimeout(() => this.modal_ticket()?.open());
    }
  }

  completar_triaje(ticket: TriajeTicket): void {
    this.ticket_triaje.set(ticket);
    const atencion = this.atencion_en_triaje();
    this.paciente_ticket.set(
      atencion ? this.formatear_nombre_paciente(atencion.paciente) : '',
    );
    this.modal_triaje()?.close();

    if (atencion) {
      this.listado.update((lista) =>
        lista.map((item) =>
          item.atencion_id === atencion.atencion_id
            ? {
                ...item,
                estado_seguimiento: 'TRIADO',
                estado_codigo: 'TRI',
                estado_nombre: 'Triado',
                prioridad: ticket.prioridad_codigo ?? item.prioridad,
                prioridad_nombre: ticket.prioridad_nombre ?? item.prioridad_nombre,
              }
            : item,
        ),
      );
    }

    this.consultar_silencioso();
  }

  abrir_ticket(atencion: AtencionTriaje): void {
    if (this.cargando_ticket_atencion_id() !== null) {
      return;
    }

    const atencion_id = atencion.atencion_id;
    this.cargando_ticket_atencion_id.set(atencion_id);
    this.triajeService
      .obtener_ticket(atencion_id, true)
      .pipe(finalize(() => this.cargando_ticket_atencion_id.set(null)))
      .subscribe({
        next: ({ data }) => {
          this.ticket_triaje.set(data);
          this.paciente_ticket.set(this.formatear_nombre_paciente(atencion.paciente));
          this.mostrar_modal_ticket.set(true);
          setTimeout(() => this.modal_ticket()?.open());
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo consultar el ticket de triaje.',
          ),
      });
  }

  cerrar_modal_ticket(): void {
    this.mostrar_modal_ticket.set(false);
    this.ticket_triaje.set(null);
    this.paciente_ticket.set('');
  }

  prioridad_ticket(codigo: string | null | undefined, nombre?: string | null): string {
    if (!codigo) return '-';
    const codigoRomano = codigo.trim().toUpperCase();
    const mapaSignificados: Record<string, string> = {
      I: 'Resucitación',
      II: 'Emergencia',
      III: 'Urgencia',
      IV: 'Urgencia Menor',
      V: 'No Urgente',
      '1': 'Resucitación',
      '2': 'Emergencia',
      '3': 'Urgencia',
      '4': 'Urgencia Menor',
      '5': 'No Urgente',
    };
    const romanoNormalizado =
      codigoRomano === '1'
        ? 'I'
        : codigoRomano === '2'
          ? 'II'
          : codigoRomano === '3'
            ? 'III'
            : codigoRomano === '4'
              ? 'IV'
              : codigoRomano === '5'
                ? 'V'
                : codigoRomano;

    const significado = nombre || mapaSignificados[codigoRomano] || '';
    return significado ? `${romanoNormalizado} - ${significado}` : romanoNormalizado;
  }

  valor_ticket(codigo: string, componente: string | null = null): string {
    const detalle = this.ticket_triaje()?.signos_vitales.find(
      (signo) => signo.parametro_codigo === codigo && signo.componente_codigo === componente,
    );

    return detalle?.valor ?? '-';
  }

  fecha_ticket(fecha_hora: string): string {
    return fecha_hora.split(' ')[0] ?? fecha_hora;
  }

  hora_ticket(fecha_hora: string): string {
    return fecha_hora.split(' ')[1] ?? '';
  }

  imprimir_ticket(): void {
    const ticket = this.ticket_impresion()?.nativeElement;
    if (!ticket) {
      return;
    }

    const ventana = window.open('', '_blank', 'height=850,width=700');
    if (!ventana) {
      this.utilService.mostrar_alerta(
        'Permita las ventanas emergentes para imprimir el ticket.',
        'warning',
      );
      return;
    }

    const estilos = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((elemento) => elemento.outerHTML)
      .join('');
    let impresion_iniciada = false;
    const imprimir = (): void => {
      if (impresion_iniciada) {
        return;
      }
      impresion_iniciada = true;
      ventana.focus();
      ventana.print();
    };
    ventana.addEventListener('load', imprimir, { once: true });
    ventana.document.write(
      `<!doctype html><html><head><base href="${document.baseURI}"><title>Ticket de triaje</title>${estilos}<style>@page{size:A5 portrait;margin:10mm}body{margin:0;padding:1rem}.triage-ticket{max-width:none!important}</style></head><body>${ticket.outerHTML}</body></html>`,
    );
    ventana.document.close();
    if (ventana.document.readyState === 'complete') {
      ventana.setTimeout(imprimir);
    }
  }

  private consultar_silencioso(): void {
    this.triajeService
      .listar_atenciones({ filtros: this.filtros(), page: this.paginaActual(), per_page: 25 }, false)
      .subscribe({
        next: ({ data }) => {
           this.actualizar_listado(data);
           this.actualizar_opciones_personal(data);
          this.cdr.markForCheck();
        },
        error: () => {},
      });
  }

  al_cambiar_pagina(url: string | null): void {
    if (!url) return;
    const match = /[?&]page=(\d+)/.exec(url);
    const nuevaPagina = match ? Number(match[1]) : 1;
    this.paginaActual.set(nuevaPagina);
    this.consultar();
  }

  consultar(event?: Event): void {
    event?.preventDefault();
    if (this.cargando() || this.buscando()) return;
    if (event && !this.puede_buscar()) return;

    const esAccionUsuario = Boolean(event);
    if (esAccionUsuario) {
      this.buscando.set(true);
    }
    this.cargando.set(true);

    this.triajeService
      .listar_atenciones({ filtros: this.filtros(), page: this.paginaActual(), per_page: 25 }, esAccionUsuario)
      .pipe(
        finalize(() => {
          this.cargando.set(false);
          if (esAccionUsuario) {
            this.buscando.set(false);
          }
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: ({ data }) => {
           this.actualizar_listado(data);
           this.actualizar_opciones_personal(data);
          this.cdr.markForCheck();
        },
        error: (error: { message?: string }) =>
          this.utilService.mostrar_error(
            error.message ?? 'No se pudo consultar el listado de atenciones de Emergencia.',
          ),
      });
  }

  limpiar_consulta(): void {
    if (this.cargando()) return;

    this.filtros.set({ ...FILTROS_INICIALES });
    this.filtros_form().reset({ ...FILTROS_INICIALES });
    this.consultar();
  }

  private priority_badge(priority: string | null): string {
    const color = priority
      ? (this.colorPrioridad()[priority] ?? 'secondary')
      : 'secondary';

    return `${color} priority-badge-solid`;
  }

  private actualizar_opciones_personal(listado: AtencionTriaje[]): void {
    const mapaPersonales = new Map<string, string>();

    for (const seguimiento of listado) {
      const raw = seguimiento.medico?.trim();
      if (raw) {
        const formateado = formatear_nombre_medico(raw);
        if (formateado && !mapaPersonales.has(raw)) {
          mapaPersonales.set(raw, formateado);
        }
      }
    }

    const opciones: SelectOption[] = [
      { value: '', label: 'Todos' },
      ...Array.from(mapaPersonales.entries())
        .sort((a, b) => a[1].localeCompare(b[1], 'es'))
        .map(([raw, formateado]) => ({
          value: raw,
          label: formateado,
        })),
    ];

    this.personalOptions.set(opciones);
  }
}
