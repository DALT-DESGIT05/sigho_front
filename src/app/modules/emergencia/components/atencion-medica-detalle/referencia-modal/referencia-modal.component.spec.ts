import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BsModalService } from 'ngx-bootstrap/modal';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ReferenciaService } from '../../../../../services/emergencia/referencia.service';
import { UtilService } from '../../../../../services/util.service';
import { ReferenciaModalComponent } from './referencia-modal.component';

describe('ReferenciaModalComponent', () => {
  let fixture: ComponentFixture<ReferenciaModalComponent>;
  let component: ReferenciaModalComponent;

  const mock_util_service = {
    mostrar_alerta: vi.fn(),
    mostrar_error: vi.fn(),
    confirmar_accion: vi.fn().mockResolvedValue(true),
  };

  const mock_referencia_service = {
    obtener_contexto: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'OK',
        identifier: 'TEST',
        last_activity: null,
        data: {
          id_aten: 10,
          paciente: {
            nombre_completo: 'Pajares Linares José',
            hc: '95322',
            sexo: 'M',
            edad: 45,
            afiliacion: 'FAP',
            celular: '967845324',
            plan_salud: 'Plan Complementario',
            es_discapacitado: false,
          },
          ipress_origen: { cod_ipress: 1, nombre: 'CESLP' },
          medico_responsable: {
            id_persona_personal: 42,
            nombre_completo: 'Dr. Arrieta Li Juan',
            cmp: '608045',
            especialidad: 'Cardiología',
          },
          signos_vitales: { ta: '140/90', fc: '98', fr: '20', temp: '36.8' },
          nro_referencia_sugerido: 'REF-2025-000123',
          tipos_transporte: [
            { id_tipo_tte: 1, cod_tte: 'AMB', nom_tte: 'Ambulancia', activo: true },
          ],
          ipress_destinos: [
            { cod_ipress: 101, nombre: 'HCFAP', tipo_ipress: 'FAP' },
          ],
          areas_destino: [{ id_area: 11, nombre: 'Cardiología', cod_ipress: 101 }],
        },
      }),
    ),
    guardar_referencia: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'Referencia grabada',
        identifier: 'TEST',
        last_activity: null,
        data: { id_referencia: 99 },
      }),
    ),
    enviar_referencia: vi.fn().mockReturnValue(
      of({
        status: true,
        code: 200,
        errors: [],
        message: 'Referencia enviada',
        identifier: 'TEST',
        last_activity: null,
        data: { id_referencia: 99, id_estado: 2 },
      }),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [ReferenciaModalComponent],
      providers: [
        { provide: BsModalService, useValue: { show: vi.fn(() => ({ hide: vi.fn() })) } },
        { provide: UtilService, useValue: mock_util_service },
        { provide: ReferenciaService, useValue: mock_referencia_service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReferenciaModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('inicia con prioridad ALTA y formulario inválido cuando faltan campos requeridos', () => {
    expect(component.referencia_model().prioridad).toBe('ALTA');
    expect(component.referencia_form().invalid()).toBe(true);
  });

  it('sincroniza campos de texto y select al modelo', () => {
    component.actualizar_select('cod_ipress_destino', 101);
    component.actualizar_select('id_area_destino', 11);
    component.actualizar_texto('motivo_referencia', 'Angina inestable');
    component.actualizar_texto('resumen_caso_clinico', 'Paciente con dolor torácico.');

    expect(component.referencia_model().cod_ipress_destino).toBe(101);
    expect(component.referencia_model().id_area_destino).toBe(11);
    expect(component.referencia_form().invalid()).toBe(false);
  });

  it('no guarda cuando el formulario es inválido y activa mostrar_errores', async () => {
    await component.guardar();

    expect(component.mostrar_errores()).toBe(true);
    expect(mock_referencia_service.guardar_referencia).not.toHaveBeenCalled();
  });

  it('solicita confirmación y guarda cuando el formulario es válido', async () => {
    component.actualizar_select('cod_ipress_destino', 101);
    component.actualizar_select('id_area_destino', 11);
    component.actualizar_texto('motivo_referencia', 'Angina inestable');
    component.actualizar_texto('resumen_caso_clinico', 'Paciente con dolor torácico.');

    await component.guardar();

    expect(mock_util_service.confirmar_accion).toHaveBeenCalled();
    expect(mock_referencia_service.guardar_referencia).toHaveBeenCalledTimes(1);
    expect(component.referencia_id()).toBe(99);
  });
});
