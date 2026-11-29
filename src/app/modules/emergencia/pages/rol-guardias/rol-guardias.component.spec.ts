import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { RolGuardiaService } from '../../../../services/emergencia/rol-guardia.service';
import { UtilService } from '../../../../services/util.service';
import { RolGuardiasComponent } from './rol-guardias.component';

describe('RolGuardiasComponent', () => {
  let component: RolGuardiasComponent;
  let fixture: ComponentFixture<RolGuardiasComponent>;

  const mockMatrizData = {
    mes: 11,
    anio: 2026,
    id_especialidad: null,
    dias: [
      { dia: 1, fecha: '2026-11-01', dia_semana: 'DO', es_fin_semana: true },
      { dia: 2, fecha: '2026-11-02', dia_semana: 'LU', es_fin_semana: false },
    ],
    personal: [
      {
        id_persona: 141898,
        nombre_completo: 'EDGAR LUIS CCOPA TITO',
        tipo_personal_codigo: 'MED',
        tipo_personal: 'MEDICO',
        id_especialidad: 64,
        especialidad: 'EMERGENCIA',
        turnos: [
          { dia: 1, id_prog_per: 1, id_horario_turno: 3, turno_codigo: 'GD', turno_desc: 'Guardia Diurna', horas: 12 },
          { dia: 2, id_prog_per: null, id_horario_turno: null, turno_codigo: null, turno_desc: null, horas: 0 },
        ],
        total_horas: 12,
        horas_objetivo: 150,
      },
      {
        id_persona: 141898,
        nombre_completo: 'EDGAR LUIS CCOPA TITO',
        tipo_personal_codigo: 'MED',
        tipo_personal: 'MEDICO',
        id_especialidad: 13,
        especialidad: 'MEDICINA INTERNA',
        turnos: [
          { dia: 1, id_prog_per: null, id_horario_turno: null, turno_codigo: null, turno_desc: null, horas: 0 },
          { dia: 2, id_prog_per: null, id_horario_turno: null, turno_codigo: null, turno_desc: null, horas: 0 },
        ],
        total_horas: 0,
        horas_objetivo: 150,
      },
      {
        id_persona: 200001,
        nombre_completo: 'CARMEN ROSA CASUSOL SARMIENTO',
        tipo_personal_codigo: 'TEC',
        tipo_personal: 'TECNICA EN ENFERMERIA',
        id_especialidad: 64,
        especialidad: 'EMERGENCIA',
        turnos: [
          { dia: 1, id_prog_per: null, id_horario_turno: null, turno_codigo: null, turno_desc: null, horas: 0 },
          { dia: 2, id_prog_per: null, id_horario_turno: null, turno_codigo: null, turno_desc: null, horas: 0 },
        ],
        total_horas: 0,
        horas_objetivo: 150,
      },
    ],
  };

  const rolGuardiaServiceMock = {
    obtenerMatriz: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        data: mockMatrizData,
        message: 'OK',
        identifier: '',
        last_activity: null,
      }),
    ),
    obtenerTurnos: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        data: [
          { id_horario_turno: 3, descripcion: 'Guardia Diurna (12h)', codigo: 'GD', horas: 12 },
          { id_horario_turno: 4, descripcion: 'Guardia Nocturna (12h)', codigo: 'GN', horas: 12 },
        ],
        message: 'OK',
        identifier: '',
        last_activity: null,
      }),
    ),
    obtenerEspecialidades: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        data: [
          { id_especialidad: 64, nombre: 'EMERGENCIA' },
          { id_especialidad: 13, nombre: 'MEDICINA INTERNA' },
        ],
        message: 'OK',
        identifier: '',
        last_activity: null,
      }),
    ),
    guardarCelda: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        data: {
          id_persona: 141898,
          id_especialidad: 64,
          dia: 2,
          fecha: '2026-11-02',
          id_horario_turno: 4,
          turno_codigo: 'GN',
          total_horas: 24,
        },
        message: 'OK',
        identifier: '',
        last_activity: null,
      }),
    ),
  };

  const utilServiceMock = {
    mostrar_alerta: vi.fn(),
    mostrar_error: vi.fn(),
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    // "Hoy" = 2026-11-02: el día 1 queda como pasado y el día 2 es editable.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 2, 10, 0, 0));

    await TestBed.configureTestingModule({
      imports: [RolGuardiasComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RolGuardiaService, useValue: rolGuardiaServiceMock },
        { provide: UtilService, useValue: utilServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RolGuardiasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crea correctamente e inicializa los catálogos y matriz', () => {
    expect(component).toBeTruthy();
    expect(rolGuardiaServiceMock.obtenerTurnos).toHaveBeenCalled();
    expect(rolGuardiaServiceMock.obtenerEspecialidades).toHaveBeenCalled();
    expect(rolGuardiaServiceMock.obtenerMatriz).toHaveBeenCalled();
    expect(component.matriz()?.personal.length).toBe(3);
    expect(component.totalPersonal()).toBe(3);
    expect(component.totalHorasMes()).toBe(12);
  });

  it('asigna la clase de badge a los códigos de turno que devuelve el backend', () => {
    expect(component.obtenerClaseBadge('GD')).toBe('badge-gd');
    expect(component.obtenerClaseBadge('GN')).toBe('badge-gn');
    expect(component.obtenerClaseBadge('M')).toBe('badge-m');
    expect(component.obtenerClaseBadge('T')).toBe('badge-t');
    expect(component.obtenerClaseBadge('T9')).toBe('badge-otro');
  });

  it('filtra la matriz por tipo de personal y recalcula los totales', () => {
    expect(component.opcionesTipoPersonal().map((o) => o.value)).toEqual([null, 'MED', 'TEC']);

    component.onCambioTipoPersonal('TEC');

    expect(component.personalFiltrado().map((p) => p.nombre_completo)).toEqual(['CARMEN ROSA CASUSOL SARMIENTO']);
    expect(component.totalPersonal()).toBe(1);
    expect(component.totalHorasMes()).toBe(0);

    component.onCambioTipoPersonal(null);
    expect(component.totalPersonal()).toBe(3);
  });

  it('no abre la edición de un día pasado', () => {
    const persona = mockMatrizData.personal[0];

    component.abrirEdicionCelda(persona, mockMatrizData.dias[0], persona.turnos[0]);

    expect(component.celdaEnEdicion()).toBeNull();
  });

  it('permite seleccionar un turno con select y guardar la celda actualizando el estado local', () => {
    const persona = mockMatrizData.personal[0];
    const dia = mockMatrizData.dias[1];
    const turno = persona.turnos[1];

    component.abrirEdicionCelda(persona, dia, turno);
    expect(component.turnoModalSeleccionado()).toBeNull();

    component.onCambioTurnoModal(4);
    expect(component.turnoModalSeleccionado()).toBe(4);

    component.guardarTurnoSeleccionado();

    expect(rolGuardiaServiceMock.guardarCelda).toHaveBeenCalledWith({
      id_persona: 141898,
      id_especialidad: 64,
      fecha: '2026-11-02',
      id_horario_turno: 4,
    });
    expect(utilServiceMock.mostrar_alerta).toHaveBeenCalledWith('Guardia actualizada correctamente.', 'success');

    const celdaModificada = component.matriz()?.personal[0].turnos.find((t) => t.dia === 2);
    expect(celdaModificada?.turno_codigo).toBe('GN');
    expect(component.totalHorasMes()).toBe(24);

    // La misma persona en otra especialidad no debe cambiar.
    const otraEspecialidad = component.matriz()?.personal[1].turnos.find((t) => t.dia === 2);
    expect(otraEspecialidad?.turno_codigo).toBeNull();
  });
});
