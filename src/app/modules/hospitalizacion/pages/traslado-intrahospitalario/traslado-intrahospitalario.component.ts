import { ChangeDetectionStrategy, Component, computed, inject, output, signal, viewChild } from '@angular/core';
import Swal from 'sweetalert2/dist/sweetalert2.esm.all.js';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { InputTextComponent } from '../../../../components/input-text/input-text.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { SummaryCardGroup1Item } from '../../../../components/summary-card-group-1/summary-card-group-1.component';
import { HospitalizacionCamaDisponible, HospitalizacionPaciente, MoverPacienteHospitalizacionRequest } from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { HospitalizacionService } from '../../../../services/hospitalizacion/hospitalizacion.service';
import { MESSAGE_CONFIRMATION_DEFAULT } from '../../../../config/constants';
import { formatear_nombre_paciente } from '../../../emergencia/utils/nombre-paciente.util';
import { EmergencyPatientCardComponent } from '../../../emergencia/pages/atencion-medica-detalle/emergency-patient-card/emergency-patient-card.component';
import { DetalleAtencionPaciente, DetalleAtencionResponse } from '../../../../interfaces/emergencia/triaje.interface';
import { TriajeService } from '../../../../services/emergencia/triaje.service';

@Component({
  selector: 'app-traslado-intrahospitalario',
  imports: [CardGeneralComponent, ButtonComponent, EmergencyPatientCardComponent, InputTextComponent, ModalComponent, SelectComponent],
  templateUrl: './traslado-intrahospitalario.component.html',
  styleUrl: './traslado-intrahospitalario.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrasladoIntrahospitalarioComponent {
  private readonly modal = viewChild.required<ModalComponent>('modalTraslado');
  private readonly hospitalizacionService = inject(HospitalizacionService);
  private readonly triajeService = inject(TriajeService);
  readonly trasladoCompletado = output<{ paciente: HospitalizacionPaciente; cama: HospitalizacionCamaDisponible }>();

  readonly pacientes = signal<HospitalizacionPaciente[]>([]);
  readonly camas = signal<HospitalizacionCamaDisponible[]>([]);
  readonly especialidades = signal<SelectOption[]>([]);
  readonly pacienteSeleccionado = signal<HospitalizacionPaciente | null>(null);
  readonly datosPaciente = signal<DetalleAtencionPaciente | null>(null);
  readonly datosAtencion = signal<DetalleAtencionResponse | null>(null);

  readonly datosBasePaciente = computed<SummaryCardGroup1Item[]>(() => {
    const paciente = this.datosPaciente();

    if (!paciente) {
      return [];
    }

    return [
      {
        label: 'Edad / Sexo',
        icon: 'fa-solid fa-person',
        value: `${paciente.edad ?? 'No registrada'} años / ${paciente.sexo || 'No registrado'}`,
      },
      {
        label: 'DNI',
        icon: 'fa-solid fa-id-card',
        value: paciente.numero_documento || 'No registrado',
      },
      {
        label: 'Asegurador',
        icon: 'fa-solid fa-shield-halved',
        value: paciente.es_fap || paciente.tipo_persona_fap === 1 ? 'IAFAS - FOSFAP' : 'No registrado',
      },
    ];
  });
  readonly camaSeleccionada = signal<HospitalizacionCamaDisponible | null>(null);
  readonly tipoMovimiento = signal<MoverPacienteHospitalizacionRequest['tipo_mov_id']>(6);
  readonly filtroPaciente = signal('');
  readonly filtroCama = signal('');
  readonly filtroEspecialidad = signal('');
  readonly filtroPisoSector = signal('');
  readonly filtroTipoAmbiente = signal('');
  readonly filtroEstado = signal('');
  readonly cargando = signal(false);
  readonly moviendo = signal(false);
  readonly pacientesVisibles = computed(() => {
    const filtro = this.filtroPaciente().trim().toLocaleLowerCase();

    if (!filtro) {
      return this.pacientes();
    }

    return this.pacientes().filter((paciente) => [
      this.nombrePaciente(paciente),
      paciente.paciente_documento,
      paciente.cama_codigo,
      paciente.ambiente_nombre,
    ].some((valor) => valor?.toLocaleLowerCase().includes(filtro)));
  });
  readonly camasDestino = computed(() => {
    const paciente = this.pacienteSeleccionado();
    const filtro = this.filtroCama()?.trim().toLocaleLowerCase() ?? '';

    if (!this.filtrosDestinoSeleccionados()) {
      return [];
    }

    const camas_visibles = new Map<number, HospitalizacionCamaDisponible>();

    this.camas().filter((cama) => {
      const esDistinta = cama.cama_id !== this.camaActualId(paciente);
      const mismoAmbiente = this.tipoMovimiento() === 7 && paciente
        ? cama.ambiente_id === paciente.ambiente_id
        : true;
      const coincide = !filtro || [cama.cama_codigo, cama.ambiente_codigo, cama.ambiente_nombre, cama.tipo_cama_nombre]
        .some((valor) => valor?.toLocaleLowerCase().includes(filtro));

      return cama.cama_estado_codigo === 'DISP'
        && esDistinta
        && mismoAmbiente
        && (!this.filtroPisoSector() || this.valorPisoSector(cama) === this.filtroPisoSector())
        && (!this.filtroEspecialidad() || String(cama.upss_especialidad_id) === this.filtroEspecialidad())
        && (!this.filtroTipoAmbiente() || String(cama.tipo_ambiente_id) === this.filtroTipoAmbiente())
        && (!this.filtroEstado() || String(cama.cama_estado_id) === this.filtroEstado())
        && coincide;
    }).forEach((cama) => camas_visibles.set(cama.cama_id, cama));

    return Array.from(camas_visibles.values());
  });
  readonly filtrosDestinoSeleccionados = computed(() => Boolean(
    this.filtroEspecialidad()
    && this.filtroPisoSector()
    && this.filtroTipoAmbiente()
    && this.filtroEstado(),
  ));
  readonly camasFiltradasPorEspecialidad = computed(() => this.camas().filter((cama) =>
    !this.filtroEspecialidad() || String(cama.upss_especialidad_id) === this.filtroEspecialidad()));
  readonly camasFiltradasPorPiso = computed(() => this.camasFiltradasPorEspecialidad().filter((cama) =>
    !this.filtroPisoSector() || this.valorPisoSector(cama) === this.filtroPisoSector()));
  readonly camasFiltradasPorTipo = computed(() => this.camasFiltradasPorPiso().filter((cama) =>
    !this.filtroTipoAmbiente() || String(cama.tipo_ambiente_id) === this.filtroTipoAmbiente()));
  readonly pisosSectorOptions = computed<SelectOption[]>(() => Array.from(new Map(
    this.camasFiltradasPorEspecialidad().map((cama) => [this.valorPisoSector(cama), this.etiquetaPisoSector(cama)]),
  ).entries()).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label })));
  readonly tiposAmbienteOptions = computed<SelectOption[]>(() => this.opcionesCama('tipo_ambiente_id', 'tipo_ambiente_nombre', this.camasFiltradasPorPiso())
    .map((item) => ({ value: item.id, label: item.nombre })));
  readonly estadosOptions = computed<SelectOption[]>(() => this.opcionesCama('cama_estado_id', 'cama_estado_nombre', this.camasFiltradasPorTipo())
    .map((item) => ({ value: item.id, label: item.nombre })));

  abrir(paciente: HospitalizacionPaciente): void {
    this.pacienteSeleccionado.set(paciente);
    this.tipoMovimiento.set(6);
    this.camaSeleccionada.set(null);
    this.limpiarFiltrosCama();
    this.filtroEspecialidad.set(paciente.upss_especialidad_id === null ? '' : String(paciente.upss_especialidad_id));
    this.cargarEspecialidades(paciente);
    this.cargarDatosPaciente(paciente);
    this.cargarCamas();
    this.modal().open();
  }

  private cargarCamas(): void {
    const paciente = this.pacienteSeleccionado();
    if (!paciente) {
      return;
    }

    this.cargando.set(true);
    this.hospitalizacionService.listar_camas_disponibles(paciente.admision_piso_id, false, false).subscribe({
      next: (response) => {
        this.camas.set(response.data.camas);
        if (this.tipoMovimiento() === 7) {
          this.precargarFiltrosCamaActual(response.data.camas);
        }
      },
      complete: () => this.cargando.set(false),
      error: () => this.cargando.set(false),
    });
  }

  private cargarEspecialidades(paciente: HospitalizacionPaciente): void {
    this.hospitalizacionService.obtener_hospitalizacion(paciente.atencion_id, false).subscribe({
      next: (response) => this.especialidades.set((response.data.servicios_destino ?? []).map((servicio) => ({
        value: servicio.servicio_id,
        label: servicio.nombre,
      }))),
    });
  }

  seleccionarPaciente(paciente: HospitalizacionPaciente): void {
    this.pacienteSeleccionado.set(paciente);
    this.cargarDatosPaciente(paciente);
    this.camaSeleccionada.set(null);
    this.limpiarFiltrosCama();
    this.camas.set([]);
    this.cargarCamas();
  }

  private cargarDatosPaciente(paciente: HospitalizacionPaciente | null): void {
    this.datosPaciente.set(null);
    this.datosAtencion.set(null);

    if (!paciente) {
      return;
    }

    this.triajeService.obtener_datos_atencion_medica(paciente.atencion_id, false).subscribe({
      next: (response) => {
        this.datosPaciente.set(response.data.paciente);
        this.datosAtencion.set(response.data);
      },
    });
  }

  readonly datosCentroPaciente = computed(() => {
    const paciente = this.pacienteSeleccionado();
    const atencion = this.datosAtencion();

    return [
      { label: 'N° de ingreso', value: atencion?.codigo_episodio ?? null },
      { label: 'Ingreso', value: atencion?.fecha_hora_ingreso ?? null },
      { label: 'Servicio', value: paciente?.servicio_nombre ?? null },
    ];
  });

  readonly datosExtraPaciente = computed(() => {
    const paciente = this.pacienteSeleccionado();
    const atencion = this.datosAtencion();

    return [
      { label: 'Médico tratante', value: atencion?.medico_tratante?.nombre_completo ?? null },
      { label: 'Diagnóstico de ingreso', value: paciente?.diagnostico_nombre ?? null },
      { label: 'Tipo de ingreso', value: atencion?.motivo_ingreso ?? null },
    ];
  });

  seleccionarTipoMovimiento(tipo: MoverPacienteHospitalizacionRequest['tipo_mov_id']): void {
    this.tipoMovimiento.set(tipo);
    this.camaSeleccionada.set(null);

    if (tipo === 7) {
      if (this.camas().length === 0) {
        this.cargarCamas();
        return;
      }

      this.precargarFiltrosCamaActual(this.camas());
      return;
    }

    const paciente = this.pacienteSeleccionado();
    this.filtroEspecialidad.set(paciente?.upss_especialidad_id === null || paciente?.upss_especialidad_id === undefined
      ? ''
      : String(paciente.upss_especialidad_id));
    this.filtroPisoSector.set('');
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
  }

  private precargarFiltrosCamaActual(camas: HospitalizacionCamaDisponible[]): void {
    const paciente = this.pacienteSeleccionado();
    const cama_actual = camas.find((cama) => cama.cama_id === paciente?.cama_id);

    if (!cama_actual) {
      const paciente = this.pacienteSeleccionado();
      this.filtroEspecialidad.set(paciente?.upss_especialidad_id === null || paciente?.upss_especialidad_id === undefined
        ? ''
        : String(paciente.upss_especialidad_id));
      this.filtroPisoSector.set('');
      this.filtroTipoAmbiente.set('');
      this.filtroEstado.set('');
      return;
    }

    this.filtroEspecialidad.set(cama_actual.upss_especialidad_id === null ? '' : String(cama_actual.upss_especialidad_id));
    this.filtroPisoSector.set(this.valorPisoSector(cama_actual));
    this.filtroTipoAmbiente.set(String(cama_actual.tipo_ambiente_id));
    this.filtroEstado.set(String(camas.find((cama) => cama.cama_estado_codigo === 'DISP')?.cama_estado_id ?? ''));
  }

  actualizarPisoSector(value: string | number | null): void {
    this.filtroPisoSector.set(value === null ? '' : String(value));
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
    this.camaSeleccionada.set(null);
  }

  actualizarEspecialidad(value: string | number | null): void {
    this.filtroEspecialidad.set(value === null ? '' : String(value));
    this.filtroPisoSector.set('');
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
    this.camaSeleccionada.set(null);
  }

  actualizarTipoAmbiente(value: string | number | null): void {
    this.filtroTipoAmbiente.set(value === null ? '' : String(value));
    this.filtroEstado.set('');
    this.camaSeleccionada.set(null);
  }

  actualizarEstado(value: string | number | null): void {
    this.filtroEstado.set(value === null ? '' : String(value));
    this.camaSeleccionada.set(null);
  }

  limpiarFiltros(): void {
    this.filtroEspecialidad.set('');
    this.filtroPisoSector.set('');
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
    this.filtroCama.set('');
    this.camaSeleccionada.set(null);
  }

  private limpiarFiltrosCama(): void {
    this.filtroCama.set('');
    this.filtroPisoSector.set('');
    this.filtroTipoAmbiente.set('');
    this.filtroEstado.set('');
  }

  seleccionarCama(cama: HospitalizacionCamaDisponible): void {
    this.camaSeleccionada.set(cama);
  }

  async confirmarTraslado(): Promise<void> {
    const paciente = this.pacienteSeleccionado();
    const cama = this.camaSeleccionada();

    if (!paciente || !cama) {
      return;
    }

    const confirmacion = await Swal.fire({
      title: 'Confirmar traslado',
      text: MESSAGE_CONFIRMATION_DEFAULT,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Confirmar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    this.moviendo.set(true);
    this.hospitalizacionService.mover_paciente({
      admision_piso_id: this.admisionPisoId(paciente),
      tipo_mov_id: this.tipoMovimiento(),
      ambiente_destino_id: cama.ambiente_id,
      cama_destino_id: cama.cama_id,
    }).subscribe({
      next: () => {
        void Swal.fire({ title: 'Movimiento completado', text: 'El paciente fue trasladado correctamente.', icon: 'success' });
        const estado_ocupada = this.camas().find((item) => item.cama_estado_codigo === 'OCUP');
        const cama_actualizada = {
          ...cama,
          cama_estado_id: estado_ocupada?.cama_estado_id ?? cama.cama_estado_id,
          cama_estado_codigo: estado_ocupada?.cama_estado_codigo ?? cama.cama_estado_codigo,
          cama_estado_nombre: estado_ocupada?.cama_estado_nombre ?? cama.cama_estado_nombre,
        };
        this.actualizarEstadoCama(cama.cama_id, 'OCUP');
        this.actualizarEstadoCama(paciente.cama_id, 'LIMP');
        this.trasladoCompletado.emit({ paciente, cama: cama_actualizada });
        this.modal().close();
      },
      complete: () => this.moviendo.set(false),
      error: (error: { statusCode?: number; message?: string }) => {
        this.moviendo.set(false);

        if (error.statusCode === 409) {
          this.actualizarEstadoCama(cama.cama_id, 'OCUP');
          this.camaSeleccionada.set(null);
          void Swal.fire({
            title: 'Cama no disponible',
            text: error.message ?? 'La cama fue ocupada por otro usuario. Se actualizó la disponibilidad.',
            icon: 'warning',
          });
          return;
        }

        void Swal.fire({ title: 'No se pudo completar el traslado', text: error.message ?? 'Intente nuevamente.', icon: 'error' });
      },
    });
  }

  nombrePaciente(paciente: HospitalizacionPaciente): string {
    return formatear_nombre_paciente({
      apellido_paterno: paciente.paciente_apellido_paterno,
      apellido_materno: paciente.paciente_apellido_materno,
      nombres: paciente.paciente_nombres,
      grado_codigo: paciente.paciente_grado_codigo,
    });
  }

  private camaActualId(paciente: HospitalizacionPaciente | null): number | null {
    return paciente ? paciente.cama_id : null;
  }

  private valorPisoSector(cama: HospitalizacionCamaDisponible): string {
    return `${cama.piso_id ?? ''}-${cama.sector_id ?? ''}`;
  }

  private etiquetaPisoSector(cama: HospitalizacionCamaDisponible): string {
    return `${cama.piso_nombre || '-'} ${cama.sector_nombre || ''}`.trim();
  }

  private opcionesCama(
    id: 'tipo_ambiente_id' | 'cama_estado_id',
    nombre: 'tipo_ambiente_nombre' | 'cama_estado_nombre',
    camas: HospitalizacionCamaDisponible[] = this.camas(),
  ): Array<{ id: number | null; nombre: string }> {
    return Array.from(
      new Map(camas.map((cama) => [cama[id], { id: cama[id], nombre: cama[nombre] || String(cama[id]) }])).values(),
    ).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  private admisionPisoId(paciente: HospitalizacionPaciente): number {
    return paciente.admision_piso_id;
  }

  private actualizarEstadoCama(cama_id: number, codigo: string): void {
    const estado = this.camas().find((cama) => cama.cama_estado_codigo === codigo);
    this.camas.update((camas) => camas.map((cama) => cama.cama_id === cama_id
      ? {
          ...cama,
          cama_estado_id: estado?.cama_estado_id ?? cama.cama_estado_id,
          cama_estado_codigo: estado?.cama_estado_codigo ?? codigo,
          cama_estado_nombre: estado?.cama_estado_nombre ?? cama.cama_estado_nombre,
        }
      : cama));
  }

  cerrar(): void {
    this.pacienteSeleccionado.set(null);
    this.camaSeleccionada.set(null);
  }
}
