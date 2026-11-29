import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BsModalService } from 'ngx-bootstrap/modal';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ContrareferenciaService } from '../../../../../services/emergencia/contrareferencia.service';
import { UtilService } from '../../../../../services/util.service';
import { ContrareferenciaModalComponent } from './contrareferencia-modal.component';

describe('ContrareferenciaModalComponent', () => {
  let fixture: ComponentFixture<ContrareferenciaModalComponent>;
  let component: ContrareferenciaModalComponent;

  const mock_util_service = {
    mostrar_alerta: vi.fn(),
    mostrar_error: vi.fn(),
    confirmar_accion: vi.fn().mockResolvedValue(true),
  };

  const mock_contrareferencia_service = {
    obtener_contexto: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'OK',
        identifier: 'TEST',
        last_activity: null,
        data: {
          id_referencia: 1,
          nro_referencia: 'REF-2025-000123',
          fecha_referencia: '2026-05-20',
          diagnostico_referencia: 'I20.0 Angina inestable',
          ipress_origen_nombre: 'CESLP',
          medico_referencia: 'Dr. Arrieta Li Juan',
          especialidad_referencia: 'Medicina General',
          prioridad: 'BAJA',
          nro_contraref_sugerido: 'CTR-2025-000123',
          pasos_trazabilidad: [
            { titulo: 'Atención', fecha: '10/07/2025', completado: true, actual: false },
          ],
          examenes_adjuntos: [],
          especialidades: [{ id: 1, nombre: 'Cardiología' }],
          areas_recepcion: [{ id: 1, nombre: 'Consultorio' }],
          ipress_destino: [{ id: 1, nombre: 'CESLP' }],
        },
      }),
    ),
    guardar_contrareferencia: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'Contrareferencia grabada',
        identifier: 'TEST',
        last_activity: null,
        data: { id_contraref: 55 },
      }),
    ),
    enviar_contrareferencia: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'Contrareferencia enviada',
        identifier: 'TEST',
        last_activity: null,
        data: { id_contraref: 55, id_estado: 2 },
      }),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [ContrareferenciaModalComponent],
      providers: [
        { provide: BsModalService, useValue: { show: vi.fn(() => ({ hide: vi.fn() })) } },
        { provide: UtilService, useValue: mock_util_service },
        { provide: ContrareferenciaService, useValue: mock_contrareferencia_service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContrareferenciaModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('inicia con formulario inválido cuando faltan servicio y resumen', () => {
    expect(component.contraref_form().invalid()).toBe(true);
  });

  it('sincroniza especialidad y resumen al modelo', () => {
    component.actualizar_select('id_especialidad', 1);
    component.actualizar_texto('resumen_contraref', 'Paciente estable al egreso.');

    expect(component.contraref_model().id_especialidad).toBe(1);
    expect(component.contraref_form().invalid()).toBe(false);
  });

  it('no guarda cuando el formulario es inválido y activa mostrar_errores', async () => {
    await component.guardar();

    expect(component.mostrar_errores()).toBe(true);
    expect(mock_contrareferencia_service.guardar_contrareferencia).not.toHaveBeenCalled();
  });

  it('solicita confirmación y guarda cuando el formulario es válido', async () => {
    component.actualizar_select('id_especialidad', 1);
    component.actualizar_texto('resumen_contraref', 'Paciente estable al egreso.');

    await component.guardar();

    expect(mock_util_service.confirmar_accion).toHaveBeenCalled();
    expect(mock_contrareferencia_service.guardar_contrareferencia).toHaveBeenCalledTimes(1);
    expect(component.contraref_id()).toBe(55);
  });
});
