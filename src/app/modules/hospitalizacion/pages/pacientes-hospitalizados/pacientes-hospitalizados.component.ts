import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { ButtonComponent } from '../../../../components/button/button.component';
import { TableComponent } from '../../../../components/table/table.component';
import { InputTextComponent } from '../../../../components/input-text/input-text.component';
import { InputDateComponent } from '../../../../components/input-date/input-date.component';
import { HospitalizacionCamaDisponible, HospitalizacionPaciente } from '../../../../interfaces/hospitalizacion/hospitalizacion.interface';
import { TableColumn } from '../../../../interfaces/util.interface';
import { HospitalizacionService } from '../../../../services/hospitalizacion/hospitalizacion.service';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import { formatear_nombre_paciente } from '../../../emergencia/utils/nombre-paciente.util';
import { formatear_nombre_medico } from '../../../emergencia/utils/nombre-medico.util';
import { DropdownAction, DropdownActionsComponent } from '../../../../components/dropdown-actions/dropdown-actions.component';
import { TrasladoIntrahospitalarioComponent } from '../traslado-intrahospitalario/traslado-intrahospitalario.component';

@Component({
  selector: 'app-pacientes-hospitalizados',
  imports: [CardGeneralComponent, ButtonComponent, TableComponent, InputTextComponent, InputDateComponent, SelectComponent, DropdownActionsComponent, TrasladoIntrahospitalarioComponent],
  templateUrl: './pacientes-hospitalizados.component.html',
  styleUrl: './pacientes-hospitalizados.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PacientesHospitalizadosComponent {
  private readonly hospitalizacionService = inject(HospitalizacionService);
  readonly traslado = viewChild.required(TrasladoIntrahospitalarioComponent);

  readonly pacientes = signal<HospitalizacionPaciente[]>([]);
  readonly filtro = signal('');
  readonly filtroServicio = signal('');
  readonly filtroMedico = signal('');
  readonly filtroCondicion = signal('');
  readonly fechaDesde = signal('');
  readonly fechaHasta = signal('');
  readonly pagina = signal(1);
  readonly tamanioPagina = signal(10);
  readonly cargando = signal(false);
  readonly pacientesVisibles = computed(() => {
    const filtro = this.filtro().trim().toLocaleLowerCase();
    const servicio = this.filtroServicio();
    const medico = this.filtroMedico();
    const condicion = this.filtroCondicion();
    const fecha_desde = this.fechaDesde();
    const fecha_hasta = this.fechaHasta();

    return this.pacientes().filter((paciente) => [
      this.nombrePaciente(paciente),
      paciente.paciente_historia_clinica,
      paciente.paciente_documento,
    ].some((valor) => valor?.toLocaleLowerCase().includes(filtro))
      && (!servicio || paciente.servicio_nombre === servicio)
      && (!medico || this.nombreMedicoCrudo(paciente) === medico)
      && (!condicion || paciente.condicion_codigo === condicion)
      && (!fecha_desde || this.fechaDia(paciente.fecha_hora_ingreso) >= fecha_desde)
      && (!fecha_hasta || this.fechaDia(paciente.fecha_hora_ingreso) <= fecha_hasta));
  });
  readonly pacientesPagina = computed(() => {
    const inicio = (this.pagina() - 1) * this.tamanioPagina();
    return this.pacientesVisibles().slice(inicio, inicio + this.tamanioPagina());
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.pacientesVisibles().length / this.tamanioPagina())));
  readonly rangoFinal = computed(() => Math.min(this.pagina() * this.tamanioPagina(), this.pacientesVisibles().length));
  readonly serviciosOpciones = computed<SelectOption[]>(() => this.opcionesTexto('servicio_nombre'));
  readonly medicosOpciones = computed<SelectOption[]>(() => Array.from(new Map(
    this.pacientes().map((paciente) => [this.nombreMedicoCrudo(paciente), this.nombreMedico(paciente)]),
  )).filter(([value]) => Boolean(value)).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label })));
  readonly condicionesOpciones = computed<SelectOption[]>(() => Array.from(
    new Map(this.pacientes().map((paciente) => [paciente.condicion_codigo, paciente.condicion_nombre || '-'])),
  ).filter(([value]) => value).sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label })));
  readonly resumen = computed(() => ({
    total: this.pacientes().length,
    camasOcupadas: this.pacientes().filter((paciente) => paciente.cama_estado_codigo === 'OCUP').length,
    ambientes: new Set(this.pacientes().map((paciente) => paciente.ambiente_id)).size,
    ingresosHoy: this.pacientes().filter((paciente) => this.esHoy(paciente.fecha_hora_ingreso)).length,
    coincidencias: this.pacientesVisibles().length,
  }));
  readonly columnas: TableColumn<HospitalizacionPaciente>[] = [
    { key: 'paciente_nombres', label: 'Paciente' },
    { key: 'paciente_historia_clinica', label: 'Historia clínica' },
    { key: 'paciente_edad', label: 'Edad / Sexo', formatter: (_value, row) => `${row.paciente_edad ?? '-'} - ${row.paciente_sexo ?? '-'}` },
    { key: 'servicio_nombre', label: 'Especialidad' },
    { key: 'medico_nombres', label: 'Médico tratante', formatter: (_value, row) => this.nombreMedico(row) },
    { key: 'condicion_nombre', label: 'Condición' },
    { key: 'cama_codigo', label: 'HAB. Cama', formatter: (value, row) => `${row.piso_nombre || '-'} / ${row.sector_nombre || '-'} · ${value || '-'}` },
    { key: 'fecha_hora_ingreso', label: 'Ingreso', formatter: (value) => this.formatearFecha(value) },
    { key: 'dias_hospitalizacion', label: 'Días', formatter: (_value, row) => String(this.calcularDias(row.fecha_hora_ingreso) ?? '-') },
    { key: 'cama_estado_nombre', label: 'Estado', align: 'center', badge: { texto: (value) => String(value ?? '-'), clases: () => 'success', size: 'sm' } },
    { key: 'acciones', label: 'Acciones', align: 'center' },
  ];
  readonly accionesDropdown: DropdownAction[] = [
    { id: 'historia_clinica', label: 'Ver Historia Clínica', icon: 'fa-regular fa-file-lines', color: 'primary' },
    { id: 'evolucion', label: 'Registrar evolución', icon: 'fa-regular fa-pen-to-square', color: 'success' },
    { id: 'trasladar', label: 'Solicitar traslado', icon: 'fa-solid fa-right-left', color: 'primary' },
    { id: 'alta_medica', label: 'Programar alta médica', icon: 'fa-regular fa-circle-check', color: 'warning', separator: true },
  ];

  constructor() {
    this.cargarPacientes();
  }

  cargarPacientes(): void {
    this.cargando.set(true);
    this.hospitalizacionService.listar_pacientes_hospitalizados().subscribe({
      next: (response) => {
        this.pacientes.set(response.data.pacientes);
        this.pagina.set(1);
      },
      complete: () => this.cargando.set(false),
      error: () => this.cargando.set(false),
    });
  }

  actualizarFiltro(): void {
    this.pagina.set(1);
  }

  private opcionesTexto(campo: 'servicio_nombre'): SelectOption[] {
    return Array.from(new Set(this.pacientes().map((paciente) => paciente[campo]).filter(Boolean)))
      .sort((a, b) => a!.localeCompare(b!))
      .map((valor) => ({ value: valor!, label: valor! }));
  }

  private fechaDia(fecha: string | null): string {
    return fecha ? fecha.slice(0, 10) : '';
  }

  normalizarFechaFiltro(fecha: string | Date | number | null | undefined): string {
    return fecha == null || fecha === '' ? '' : String(fecha).slice(0, 10);
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas()) {
      return;
    }

    this.pagina.set(pagina);
  }

  esHoy(fecha: unknown): boolean {
    if (!fecha) {
      return false;
    }

    const fecha_ingreso = new Date(String(fecha));
    const hoy = new Date();

    return fecha_ingreso.toDateString() === hoy.toDateString();
  }

  seleccionarAccionDropdown(action: DropdownAction, paciente: HospitalizacionPaciente): void {
    if (action.id !== 'trasladar') {
      return;
    }

    this.traslado().abrir(paciente);
  }

  actualizarPacienteTrasladado(evento: { paciente: HospitalizacionPaciente; cama: HospitalizacionCamaDisponible }): void {
    this.pacientes.update((pacientes) => pacientes.map((paciente) => paciente.asignacion_cama_id === evento.paciente.asignacion_cama_id
      ? {
          ...paciente,
          cama_id: evento.cama.cama_id,
          cama_codigo: evento.cama.cama_codigo,
          cama_estado_codigo: evento.cama.cama_estado_codigo,
          cama_estado_nombre: evento.cama.cama_estado_nombre,
          ambiente_id: evento.cama.ambiente_id,
          ambiente_codigo: evento.cama.ambiente_codigo,
          ambiente_nombre: evento.cama.ambiente_nombre,
          piso_nombre: evento.cama.piso_nombre,
          sector_nombre: evento.cama.sector_nombre,
        }
      : paciente));
  }


  nombrePaciente(paciente: HospitalizacionPaciente): string {
    return formatear_nombre_paciente({
      apellido_paterno: paciente.paciente_apellido_paterno,
      apellido_materno: paciente.paciente_apellido_materno,
      nombres: paciente.paciente_nombres,
      grado_codigo: paciente.paciente_grado_codigo,
      grado: paciente.paciente_grado_nombre,
    });
  }

  nombreMedico(paciente: HospitalizacionPaciente): string {
    return formatear_nombre_medico({
      apellido_paterno: paciente.medico_apellido_paterno,
      apellido_materno: paciente.medico_apellido_materno,
      nombres: paciente.medico_nombres,
      sexo_codigo: paciente.medico_sexo,
    });
  }

  private nombreMedicoCrudo(paciente: HospitalizacionPaciente): string {
    return [paciente.medico_apellido_paterno, paciente.medico_apellido_materno, paciente.medico_nombres]
      .filter(Boolean)
      .join(' ');
  }

  formatearFecha(fecha: unknown): string {
    if (!fecha) {
      return '-';
    }

    return new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(String(fecha)));
  }

  fechaIngreso(fecha: unknown): string {
    if (!fecha) {
      return '-';
    }

    return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(String(fecha)));
  }

  horaIngreso(fecha: unknown): string {
    if (!fecha) {
      return '-';
    }

    return new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(String(fecha)));
  }

  calcularDias(fecha: unknown): number | null {
    if (!fecha) {
      return null;
    }

    const fechaIngreso = new Date(String(fecha));
    const hoy = new Date();
    fechaIngreso.setHours(0, 0, 0, 0);
    hoy.setHours(0, 0, 0, 0);

    return Math.max(0, Math.floor((hoy.getTime() - fechaIngreso.getTime()) / 86_400_000));
  }
}
