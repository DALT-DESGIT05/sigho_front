import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { TableComponent } from '../../../../components/table/table.component';
import { HospitalizacionService } from '../../../../services/hospitalizacion/hospitalizacion.service';
import {
  HospitalizacionAdmisionPiso,
  HospitalizacionCamaDisponible,
  OrdenHospitalizacion,
} from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { CheckComponent } from '../../../../components/check/check.component';
import { DocumentViewerComponent, DocumentoVisor } from '../../../../components/document-viewer/document-viewer.component';
import { TableActionEvent, TableColumn, TableRowAction } from '../../../../interfaces/util.interface';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { UtilService } from '../../../../services/util.service';
import { DetalleAtencionPaciente, DetalleAtencionResponse } from '../../../../interfaces/emergencia/triaje.interface';
import { EmergencyPatientCardComponent } from '../../../emergencia/pages/atencion-medica-detalle/emergency-patient-card/emergency-patient-card.component';
import { TriajeService } from '../../../../services/emergencia/triaje.service';
import { SummaryCardGroup1Component, SummaryCardGroup1Item } from '../../../../components/summary-card-group-1/summary-card-group-1.component';
import { PacienteService } from '../../../../services/pacientes/paciente.service';
import { PacienteBusqueda } from '../../../../interfaces/pacientes/paciente.interface';

@Component({
  selector: 'app-bandeja-hospitalizacion',
  imports: [CardGeneralComponent, ButtonComponent, AlertDialogComponent, EmergencyPatientCardComponent, SummaryCardGroup1Component, TableComponent, ModalComponent, SelectComponent, CheckComponent, DocumentViewerComponent],
  templateUrl: './bandeja-hospitalizacion.component.html',
  styleUrl: './bandeja-hospitalizacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BandejaHospitalizacionComponent {
  private readonly hospitalizacionService = inject(HospitalizacionService);
  private readonly pacienteService = inject(PacienteService);
  private readonly triajeService = inject(TriajeService);
  readonly detalleAtencionReal = signal<DetalleAtencionResponse | null>(null);
  private readonly utilService = inject(UtilService);
  readonly modalAsignacion = viewChild.required<ModalComponent>('modalAsignacion');
  readonly modalConsentimiento = viewChild.required<ModalComponent>('modalConsentimiento');
  readonly documentoVisor = signal<DocumentoVisor | null>(null);
  readonly tipoConsentimiento = signal<'HOSPITALIZACION' | 'QUIRURGICO' | 'PROCEDIMIENTO' | 'ANESTESIA' | 'TRANSFUSION'>('HOSPITALIZACION');
  readonly otorganteConsentimiento = signal<string>('El propio paciente');
  readonly tiposConsentimientoOptions: { value: 'HOSPITALIZACION' | 'QUIRURGICO' | 'PROCEDIMIENTO' | 'ANESTESIA' | 'TRANSFUSION'; label: string }[] = [
    { value: 'HOSPITALIZACION', label: 'Consentimiento de Hospitalización' },
    { value: 'QUIRURGICO', label: 'Consentimiento Quirúrgico' },
    { value: 'PROCEDIMIENTO', label: 'Consentimiento de Procedimiento' },
    { value: 'ANESTESIA', label: 'Consentimiento de Anestesia' },
    { value: 'TRANSFUSION', label: 'Consentimiento de Transfusión' },
  ];
  readonly otorganteOptions: SelectOption[] = [
    { value: 'El propio paciente', label: 'El propio paciente' },
    { value: 'Familiar / Representante legal', label: 'Familiar / Representante legal' },
  ];
  readonly alertaDialog = viewChild.required<AlertDialogComponent>('alertaDialog');
  readonly orden_hospitalizacion = input<OrdenHospitalizacion | null>(null);
  readonly mostrar_listado = input(true);
  readonly asignacionCompletada = output<void>();

  readonly admisiones = signal<HospitalizacionAdmisionPiso[]>([]);
  readonly camas = signal<HospitalizacionCamaDisponible[]>([]);
  readonly admisionSeleccionada = signal<HospitalizacionAdmisionPiso | null>(null);
  readonly pacienteDetalle = signal<PacienteBusqueda | null>(null);
  readonly camaSeleccionada = signal<HospitalizacionCamaDisponible | null>(null);
  readonly filtroCama = signal('');
  readonly filtroPisoSector = signal('');
  readonly filtroTipoAmbiente = signal('');
  readonly filtroEstado = signal('');
  readonly cargandoAdmisiones = signal(false);
  readonly cargandoCamas = signal(false);
  readonly asignando = signal(false);
  readonly pacienteSeleccionado = computed<DetalleAtencionPaciente | null>(() => {
    const admision = this.admisionSeleccionada();
    const detalle = this.pacienteDetalle();
    if (!admision) {
      return null;
    }

    return {
      paciente_id: admision.paciente_id,
      tipo_documento_id: detalle?.tipo_documento_id ?? null,
      tipo_documento: detalle?.tipo_documento ?? 'DNI',
      numero_documento: detalle?.numero_documento ?? admision.paciente_documento,
      numero_historia: null,
      nombre_completo: detalle
        ? [detalle.apellido_paterno, detalle.apellido_materno, detalle.nombres].filter(Boolean).join(' ')
        : this.nombrePaciente(admision),
      sexo_codigo: null,
      sexo: detalle?.sexo ?? null,
      edad: detalle?.edad ?? null,
      grado_id: detalle?.grado_id ?? null,
      grado: detalle?.grado ?? null,
      grado_codigo: detalle?.grado_codigo ?? null,
      codigo_afiliado: detalle?.codigo_afiliado ?? null,
      nsa: detalle?.nsa ?? null,
      celular: detalle?.celular ?? null,
      correo_electronico: detalle?.correo_electronico ?? null,
      situacion: detalle?.situacion ?? admision.admision_estado_nombre,
      parentesco: detalle?.parentesco ?? null,
      es_nn: false,
      es_fap: detalle?.es_afiliado,
    };
  });
  readonly pacienteResumenCabecera = computed<SummaryCardGroup1Item>(() => ({
    label: '',
    value: `Paciente: ${this.pacienteSeleccionado()?.nombre_completo || 'No registrado'}`,
    valueClass: 'summary-card-1__patient-name',
    inlineBadges: [
      ...(this.pacienteSeleccionado()?.nsa ? [{ text: `HC: ${this.pacienteSeleccionado()!.nsa}`, class: 'badge-nsa' }] : []),
      ...(this.pacienteSeleccionado()?.situacion ? [{ text: this.pacienteSeleccionado()!.situacion!, class: 'badge-situacion' }] : []),
    ],
  }));
  readonly pacienteResumenIzquierda = computed<SummaryCardGroup1Item[]>(() => {
    const paciente = this.pacienteSeleccionado();

    return [{
      label: 'DNI',
      icon: 'fa-solid fa-id-card',
      value: `${paciente?.numero_documento || 'No registrado'} · Edad: ${paciente?.edad === null || paciente?.edad === undefined ? 'No registrada' : `${paciente.edad} años`}${paciente?.sexo ? ` - ${paciente.sexo}` : ''}`,
    }];
  });
  readonly camasVisibles = computed(() => {
    const filtro = this.filtroCama().trim().toLocaleLowerCase();

    return this.camas().filter((cama) => {
      const coincideTexto = !filtro || [
        cama.cama_codigo,
        cama.ambiente_codigo,
        cama.ambiente_nombre,
        cama.tipo_cama_nombre,
      ].some((valor) => valor?.toLocaleLowerCase().includes(filtro));

      return coincideTexto
        && (!this.filtroPisoSector() || this.valorPisoSector(cama) === this.filtroPisoSector())
        && (!this.filtroTipoAmbiente() || String(cama.tipo_ambiente_id) === this.filtroTipoAmbiente())
        && (!this.filtroEstado() || String(cama.cama_estado_id) === this.filtroEstado());
    });
  });
  readonly pisosSectorOptions = computed<SelectOption[]>(() => Array.from(new Map(
    this.camas().map((cama) => [this.valorPisoSector(cama), this.etiquetaPisoSector(cama)]),
  ).entries()).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label })));
  readonly tiposAmbienteOptions = computed<SelectOption[]>(() => this.opcionesCama('tipo_ambiente_id', 'tipo_ambiente_nombre')
    .map((item) => ({ value: item.id, label: item.nombre })));
  readonly estadosOptions = computed<SelectOption[]>(() => this.opcionesCama('cama_estado_id', 'cama_estado_nombre')
    .map((item) => ({ value: item.id, label: item.nombre })));
  readonly especialidadOptions = computed<SelectOption[]>(() => {
    const especialidad = this.admisionSeleccionada()?.especialidad_nombre;
    return especialidad ? [{ value: especialidad, label: especialidad }] : [];
  });
  private opcionesCama(
    id: 'tipo_ambiente_id' | 'cama_estado_id',
    nombre: 'tipo_ambiente_nombre' | 'cama_estado_nombre',
  ): Array<{ id: number | null; nombre: string }> {
    return Array.from(
      new Map(this.camas().map((cama) => [cama[id], { id: cama[id], nombre: cama[nombre] || String(cama[id]) }])).values(),
    ).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  readonly columns: TableColumn<HospitalizacionAdmisionPiso>[] = [
    { key: 'paciente_documento', label: 'Documento' },
    { key: 'paciente_nombres', label: 'Paciente', formatter: (_value, row) => this.nombrePaciente(row) },
    { key: 'diagnostico_nombre', label: 'Diagnóstico' },
    { key: 'especialidad_nombre', label: 'Especialidad' },
    { key: 'tipo_estancia_nombre', label: 'Estancia' },
    { key: 'fecha_hora_hosp', label: 'Fecha', formatter: (value) => this.formatearFecha(value) },
    {
      key: 'admision_estado_nombre',
      label: 'Estado',
      align: 'center',
      badge: { texto: (value) => String(value ?? '-'), clases: () => 'info', size: 'sm' },
    },
  ];

  readonly actions: TableRowAction<HospitalizacionAdmisionPiso>[] = [{
    id: 'asignar_cama',
    label: 'Asignar cama',
    icon: 'fa-solid fa-arrow-right',
    color: 'primary',
    iconOnly: true,
    title: 'Asignar cama',
    visible: (row) => row.admision_estado_id === 66 && row.hospitalizacion_id === null,
    disabled: (row) => row.estancia_estado_id !== 159,
  }, {
    id: 'anular',
    label: 'Anular admisión',
    icon: 'fa-solid fa-ban',
    color: 'danger',
    iconOnly: true,
    title: 'Anular admisión',
    visible: (row) => row.admision_estado_id === 66 && row.hospitalizacion_id === null,
  }];

  constructor() {
    if (!this.orden_hospitalizacion()) {
      this.cargarDatos();
    }
  }

  abrir_para_orden(orden: OrdenHospitalizacion): void {
    this.emitir_y_abrir_camas(orden);
  }

  private emitir_y_abrir_camas(orden: OrdenHospitalizacion): void {
    this.hospitalizacionService.emitir_hospitalizacion(orden.atencion_id).subscribe({
      next: () => this.abrir_para_orden_emitida(orden),
      error: (error: { message?: string }) => {
        this.utilService.mostrar_error(
          error.message ?? 'No se pudo generar la admisión de piso para la orden.',
        );
      },
    });
  }

  private abrir_para_orden_emitida(orden: OrdenHospitalizacion): void {
    this.hospitalizacionService.listar_admisiones_piso().subscribe({
      next: (response) => {
        const admision = response.data.admisiones.find((item) =>
          Number(item.orden_medica_id) === Number(orden.orden_hospitalizacion_id)
          || Number(item.atencion_id) === Number(orden.atencion_id),
        );
        if (!admision) {
          void this.alertaDialog().open({
            tipo: 'warning',
            titulo: 'Atención',
            mensaje: 'La orden fue emitida, pero no se pudo recuperar su admisión de piso.',
          });
          return;
        }

        this.prepararAsignacion(admision);
      },
    });
  }

  cargarDatos(): void {
    this.admisiones.set([]);
    this.cargandoAdmisiones.set(false);
    this.cargandoCamas.set(true);
  }

  seleccionarAdmision(evento: TableActionEvent<HospitalizacionAdmisionPiso>): void {
    if (evento.action === 'anular') {
      void this.anularAdmision(evento.row);
      return;
    }

    if (evento.action !== 'asignar_cama') {
      return;
    }

    this.prepararAsignacion(evento.row);
  }

  private prepararAsignacion(admision: HospitalizacionAdmisionPiso): void {
    this.admisionSeleccionada.set(admision);
    this.pacienteDetalle.set(null);
    this.cargarDetallePaciente(admision);
    this.camaSeleccionada.set(null);
    this.filtroPisoSector.set('');
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
    this.cargandoCamas.set(true);
    this.hospitalizacionService.listar_camas_disponibles(admision.admision_piso_id).subscribe({
      next: (response) => this.camas.set(response.data.camas),
      complete: () => this.cargandoCamas.set(false),
      error: () => this.cargandoCamas.set(false),
    });
    this.modalAsignacion().open();
  }

  private cargarDetallePaciente(admision: HospitalizacionAdmisionPiso): void {
    this.detalleAtencionReal.set(null);
    this.triajeService.obtener_datos_atencion_medica(admision.atencion_id, false).subscribe({
      next: (res) => this.detalleAtencionReal.set(res.data),
    });
    this.pacienteDetalle.set({
      paciente_id: admision.paciente_id,
      numero_documento: admision.paciente_documento ?? '',
      nombres: admision.paciente_nombres ?? '',
      apellido_paterno: admision.paciente_apellido_paterno ?? '',
      apellido_materno: admision.paciente_apellido_materno ?? '',
      edad: admision.paciente_edad ?? null,
      sexo: admision.paciente_sexo ?? null,
      grado: null,
      grado_codigo: null,
    } as any);
  }

  private async anularAdmision(admision: HospitalizacionAdmisionPiso): Promise<void> {
    const confirmacion = await this.alertaDialog().open({
      tipo: 'confirm',
      titulo: '¿Anular admisión?',
      mensaje: `Se anulará la admisión de ${this.nombrePaciente(admision)}.`,
      texto_confirmar: 'Anular',
      texto_cancelar: 'Cancelar',
      color_confirmar: 'danger',
    });

    if (!confirmacion) {
      return;
    }

    this.hospitalizacionService.anular_admision(admision.admision_piso_id).subscribe({
      next: () => {
        void this.alertaDialog().open({
          tipo: 'success',
          titulo: 'Admisión anulada',
          mensaje: 'Admisión anulada correctamente.',
        });
        this.cargarDatos();
      },
    });
  }

  seleccionarCama(cama: HospitalizacionCamaDisponible): void {
    this.camaSeleccionada.set(cama);
  }

  asignarCama(): void {
    const admision = this.admisionSeleccionada();
    const cama = this.camaSeleccionada();

    if (!admision || !cama) {
      return;
    }

    this.asignando.set(true);
    this.hospitalizacionService.asignar_cama({
      admision_piso_id: admision.admision_piso_id,
      cama_id: cama.cama_id,
    }).subscribe({
      next: () => {
        void this.alertaDialog().open({
          tipo: 'success',
          titulo: 'Cama asignada',
          mensaje: 'La cama fue asignada correctamente.',
        });
        this.asignacionCompletada.emit();
        this.marcarCamaOcupada(cama.cama_id);
        this.admisiones.update((admisiones) => admisiones.filter(
          (item) => item.admision_piso_id !== admision.admision_piso_id,
        ));
        this.cerrarAsignacion();
      },
      complete: () => this.asignando.set(false),
      error: (error: { statusCode?: number; message?: string }) => {
        this.asignando.set(false);

        if (error.statusCode === 409) {
          this.marcarCamaOcupada(cama.cama_id);
          this.camaSeleccionada.set(null);
          this.utilService.mostrar_alerta(
            error.message ?? 'La cama fue asignada por otro usuario. Se actualizó la disponibilidad.',
            'warning',
          );
          return;
        }

        this.utilService.mostrar_error(error.message);
      },
    });
  }

  private marcarCamaOcupada(cama_id: number): void {
    const estado_ocupada = this.camas().find((cama) => cama.cama_estado_codigo === 'OCUP');
    this.camas.update((camas) => camas.map((cama) => cama.cama_id === cama_id
      ? {
          ...cama,
          cama_estado_id: estado_ocupada?.cama_estado_id ?? cama.cama_estado_id,
          cama_estado_codigo: estado_ocupada?.cama_estado_codigo ?? cama.cama_estado_codigo,
          cama_estado_nombre: estado_ocupada?.cama_estado_nombre ?? cama.cama_estado_nombre,
        }
      : cama));
  }

  cerrarAsignacion(): void {
    this.modalAsignacion().close();
    this.admisionSeleccionada.set(null);
    this.pacienteDetalle.set(null);
    this.camaSeleccionada.set(null);
  }

  nombrePaciente(admision: HospitalizacionAdmisionPiso): string {
    return [admision.paciente_apellido_paterno, admision.paciente_apellido_materno, admision.paciente_nombres]
      .filter(Boolean)
      .join(' ');
  }

  nombrePacienteCama(cama: HospitalizacionCamaDisponible): string {
    return [cama.paciente_apellido_paterno, cama.paciente_apellido_materno, cama.paciente_nombres]
      .filter(Boolean)
      .join(' ');
  }

  valorPisoSector(cama: HospitalizacionCamaDisponible): string {
    return `${cama.piso_id ?? ''}-${cama.sector_id ?? ''}`;
  }

  etiquetaPisoSector(cama: HospitalizacionCamaDisponible): string {
    return `${cama.piso_nombre || '-'} ${cama.sector_nombre || ''}`.trim();
  }


  formatearFecha(fecha: unknown): string {
    if (!fecha) {
      return '-';
    }

    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(String(fecha)));
  }

  imprimirBrazalete(): void {
    const admision = this.admisionSeleccionada();
    if (!admision) return;

    this.hospitalizacionService
      .descargar_brazalete_pdf(admision.admision_piso_id)
      .subscribe({
        next: (blob: Blob) => {
          this.documentoVisor.set({
            archivo: blob,
            nombre_archivo: `brazalete_${admision.admision_piso_id}.pdf`,
          });
        },
        error: (error: { message?: string }) => {
          this.utilService.mostrar_error(error.message ?? 'No se pudo generar el brazalete en PDF.');
        },
      });
  }

  abrirConsentimiento(): void {
    this.modalConsentimiento().open();
  }

  cerrarConsentimiento(): void {
    this.modalConsentimiento().close();
  }

  imprimirConsentimiento(): void {
    const admision = this.admisionSeleccionada();
    if (!admision) return;

    this.hospitalizacionService
      .descargar_consentimiento_pdf(
        admision.admision_piso_id,
        this.tipoConsentimiento(),
        this.otorganteConsentimiento(),
      )
      .subscribe({
        next: (blob: Blob) => {
          this.documentoVisor.set({
            archivo: blob,
            nombre_archivo: `consentimiento_${admision.admision_piso_id}.pdf`,
          });
        },
        error: (error: { message?: string }) => {
          this.utilService.mostrar_error(error.message ?? 'No se pudo generar el consentimiento informado en PDF.');
        },
      });
  }
}
