import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonComponent } from '../../../../components/button/button.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { LabelComponent } from '../../../../components/label/label.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { SelectComponent, SelectOption } from '../../../../components/select/select.component';
import {
  EspecialidadGuardiaCatalogo,
  GuardarCeldaGuardiaRequest,
  GuardarCeldaGuardiaResponse,
  RolGuardiaDia,
  RolGuardiaMatriz,
  RolGuardiaPersonal,
  RolGuardiaTurnoCelda,
  TurnoGuardiaCatalogo,
} from '../../../../interfaces/emergencia/rol-guardia.interface';
import { RolGuardiaService } from '../../../../services/emergencia/rol-guardia.service';
import { UtilService } from '../../../../services/util.service';

const MESES: { value: number; label: string }[] = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

@Component({
  selector: 'app-rol-guardias',
  standalone: true,
  imports: [
    CommonModule,
    CardGeneralComponent,
    SelectComponent,
    ButtonComponent,
    ModalComponent,
    LabelComponent,
  ],
  templateUrl: './rol-guardias.component.html',
  styleUrl: './rol-guardias.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolGuardiasComponent implements OnInit {
  private readonly rolGuardiaService = inject(RolGuardiaService);
  private readonly utilService = inject(UtilService);
  private readonly destroyRef = inject(DestroyRef);

  readonly modalEdicion = viewChild<ModalComponent>('modalEdicion');

  readonly fechaActual = new Date();
  /** Fecha local en formato YYYY-MM-DD: los días anteriores no se pueden editar. */
  readonly hoy = [
    this.fechaActual.getFullYear(),
    String(this.fechaActual.getMonth() + 1).padStart(2, '0'),
    String(this.fechaActual.getDate()).padStart(2, '0'),
  ].join('-');
  readonly mesSeleccionado = signal<number>(this.fechaActual.getMonth() + 1);
  readonly anioSeleccionado = signal<number>(this.fechaActual.getFullYear());
  readonly especialidadSeleccionada = signal<number | null>(null);
  readonly tipoPersonalSeleccionado = signal<string | null>(null);

  readonly cargando = signal<boolean>(false);
  readonly guardando = signal<boolean>(false);
  readonly guardandoKey = signal<string | null>(null);

  readonly matriz = signal<RolGuardiaMatriz | null>(null);
  readonly turnosCatalogo = signal<TurnoGuardiaCatalogo[]>([]);
  readonly especialidades = signal<EspecialidadGuardiaCatalogo[]>([]);

  readonly celdaEnEdicion = signal<{
    persona: RolGuardiaPersonal;
    dia: RolGuardiaDia;
    turno: RolGuardiaTurnoCelda;
  } | null>(null);

  readonly turnoModalSeleccionado = signal<number | null>(null);

  readonly opcionesMes = computed<SelectOption[]>(() =>
    MESES.map((m) => ({ value: m.value, label: m.label })),
  );

  readonly opcionesAnio = computed<SelectOption[]>(() => {
    const currentYear = this.fechaActual.getFullYear();
    return [
      { value: currentYear - 1, label: (currentYear - 1).toString() },
      { value: currentYear, label: currentYear.toString() },
      { value: currentYear + 1, label: (currentYear + 1).toString() },
    ];
  });

  readonly opcionesEspecialidad = computed<SelectOption[]>(() => [
    { value: null, label: '-- TODAS LAS ESPECIALIDADES --' },
    ...this.especialidades().map((esp) => ({
      value: esp.id_especialidad,
      label: esp.nombre,
    })),
  ]);

  readonly opcionesTurnosSelect = computed<SelectOption[]>(() => [
    { value: null, label: '-- Sin turno asignado --' },
    ...this.turnosCatalogo().map((t) => ({
      value: t.id_horario_turno,
      label: t.descripcion,
    })),
  ]);

  /** Tipos de personal presentes en la matriz (MED / TEC), tal como vienen de M_TIPO_PERSONAL. */
  readonly opcionesTipoPersonal = computed<SelectOption[]>(() => {
    const tipos = new Map<string, string>();
    for (const persona of this.matriz()?.personal ?? []) {
      if (persona.tipo_personal_codigo) {
        tipos.set(persona.tipo_personal_codigo, persona.tipo_personal ?? persona.tipo_personal_codigo);
      }
    }
    return [
      { value: null, label: '-- TODO EL PERSONAL --' },
      ...[...tipos].map(([value, label]) => ({ value, label })),
    ];
  });

  readonly personalFiltrado = computed<RolGuardiaPersonal[]>(() => {
    const personal = this.matriz()?.personal ?? [];
    const tipo = this.tipoPersonalSeleccionado();
    return tipo === null ? personal : personal.filter((p) => p.tipo_personal_codigo === tipo);
  });

  readonly totalPersonal = computed(() => this.personalFiltrado().length);

  readonly totalTurnosAsignados = computed(() =>
    this.personalFiltrado().reduce(
      (acc, p) => acc + p.turnos.filter((t) => t.id_horario_turno !== null).length,
      0,
    ),
  );

  readonly totalHorasMes = computed(() =>
    this.personalFiltrado().reduce((acc, p) => acc + p.total_horas, 0),
  );

  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargarMatriz();
  }

  cargarCatalogos(): void {
    this.rolGuardiaService.obtenerTurnos().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => {
        if (resp.status && resp.data) {
          this.turnosCatalogo.set(resp.data);
        }
      },
      error: () => {
        this.utilService.mostrar_error('Error al cargar catálogo de turnos.');
      },
    });

    this.rolGuardiaService.obtenerEspecialidades().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => {
        if (resp.status && resp.data) {
          this.especialidades.set(resp.data);
        }
      },
      error: () => {
        this.utilService.mostrar_error('Error al cargar especialidades.');
      },
    });
  }

  cargarMatriz(): void {
    this.cargando.set(true);
    this.rolGuardiaService
      .obtenerMatriz(
        {
          mes: this.mesSeleccionado(),
          anio: this.anioSeleccionado(),
          id_especialidad: this.especialidadSeleccionada(),
        },
        true,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resp) => {
          this.cargando.set(false);
          if (resp.status && resp.data) {
            this.matriz.set(resp.data);
          }
        },
        error: (err) => {
          this.cargando.set(false);
          this.utilService.mostrar_error(err?.message ?? 'Error al cargar la programación de guardia.');
        },
      });
  }

  onCambioMes(mes: number | string | null): void {
    if (mes !== null) {
      this.mesSeleccionado.set(Number(mes));
      this.cargarMatriz();
    }
  }

  onCambioAnio(anio: number | string | null): void {
    if (anio !== null) {
      this.anioSeleccionado.set(Number(anio));
      this.cargarMatriz();
    }
  }

  onCambioEspecialidad(idEsp: number | string | null): void {
    this.especialidadSeleccionada.set(idEsp !== null ? Number(idEsp) : null);
    this.cargarMatriz();
  }

  onCambioTipoPersonal(tipo: number | string | null): void {
    this.tipoPersonalSeleccionado.set(tipo !== null ? String(tipo) : null);
  }

  onCambioTurnoModal(idTurno: number | string | null): void {
    this.turnoModalSeleccionado.set(idTurno !== null ? Number(idTurno) : null);
  }

  esDiaPasado(dia: RolGuardiaDia): boolean {
    return dia.fecha < this.hoy;
  }

  /** Una persona puede tener una fila por especialidad: la celda se identifica por ambas. */
  claveCelda(persona: RolGuardiaPersonal, dia: number): string {
    return `${persona.id_persona}_${persona.id_especialidad}_${dia}`;
  }

  abrirEdicionCelda(persona: RolGuardiaPersonal, dia: RolGuardiaDia, turno: RolGuardiaTurnoCelda): void {
    if (this.esDiaPasado(dia)) return;

    this.celdaEnEdicion.set({ persona, dia, turno });
    this.turnoModalSeleccionado.set(turno.id_horario_turno);
    this.modalEdicion()?.open();
  }

  cerrarEdicionCelda(): void {
    this.modalEdicion()?.close();
    this.celdaEnEdicion.set(null);
  }

  guardarTurnoSeleccionado(): void {
    this.asignarTurno(this.turnoModalSeleccionado());
  }

  asignarTurno(idHorarioTurno: number | null): void {
    const edicion = this.celdaEnEdicion();
    if (!edicion) return;

    const { persona, dia } = edicion;

    this.guardando.set(true);
    this.guardandoKey.set(this.claveCelda(persona, dia.dia));

    const request: GuardarCeldaGuardiaRequest = {
      id_persona: persona.id_persona,
      id_especialidad: persona.id_especialidad,
      fecha: dia.fecha,
      id_horario_turno: idHorarioTurno,
    };

    this.rolGuardiaService.guardarCelda(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => {
        this.guardando.set(false);
        this.guardandoKey.set(null);
        if (resp.status && resp.data) {
          this.actualizarCeldaLocal(resp.data);
          this.cerrarEdicionCelda();
          this.utilService.mostrar_alerta('Guardia actualizada correctamente.', 'success');
        }
      },
      error: (err) => {
        this.guardando.set(false);
        this.guardandoKey.set(null);
        this.utilService.mostrar_error(err?.message ?? 'No se pudo guardar la asignación.');
      },
    });
  }

  private actualizarCeldaLocal(celda: GuardarCeldaGuardiaResponse): void {
    const currentMatriz = this.matriz();
    if (!currentMatriz) return;

    const turnoCatalogo = this.turnosCatalogo().find((t) => t.id_horario_turno === celda.id_horario_turno);

    const updatedPersonal = currentMatriz.personal.map((p) => {
      if (p.id_persona !== celda.id_persona || p.id_especialidad !== celda.id_especialidad) return p;

      const updatedTurnos = p.turnos.map((t) => {
        if (t.dia !== celda.dia) return t;
        return {
          ...t,
          id_horario_turno: celda.id_horario_turno,
          turno_codigo: celda.turno_codigo,
          turno_desc: turnoCatalogo ? turnoCatalogo.descripcion : null,
          horas: turnoCatalogo ? turnoCatalogo.horas : 0,
        };
      });

      return {
        ...p,
        turnos: updatedTurnos,
        total_horas: celda.total_horas,
      };
    });

    this.matriz.set({
      ...currentMatriz,
      personal: updatedPersonal,
    });
  }

  /** Códigos que devuelve el backend para los turnos de T_HORARIO_TURNO. */
  obtenerClaseBadge(codigo: string | null): string {
    switch (codigo) {
      case 'GD':
        return 'badge-gd';
      case 'GN':
        return 'badge-gn';
      case 'M':
        return 'badge-m';
      case 'T':
        return 'badge-t';
      default:
        return 'badge-otro';
    }
  }
}
