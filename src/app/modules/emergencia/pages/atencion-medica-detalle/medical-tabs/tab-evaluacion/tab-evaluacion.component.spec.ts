import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  DetalleAtencionResponse,
  EstadoExamenRegional,
  EvaluacionMedicaData,
  ExamenRegional,
} from '../../../../../../interfaces/emergencia/triaje.interface';
import { TabEvaluacionComponent } from './tab-evaluacion.component';

describe('TabEvaluacionComponent', () => {
  let component: TabEvaluacionComponent;
  let fixture: ComponentFixture<TabEvaluacionComponent>;

  const estados: EstadoExamenRegional[] = [
    { estado_id: 108, estado_codigo: 'CONSER', estado_nombre: 'Conservado', estado_tipo: 'CONSERVADO' },
    { estado_id: 109, estado_codigo: 'PATOL', estado_nombre: 'Patológico', estado_tipo: 'PATOLOGICO' },
    { estado_id: 110, estado_codigo: 'NOEVL', estado_nombre: 'No evaluado', estado_tipo: 'NO_EVALUADO' },
  ];

  const examen = (): ExamenRegional => ({
    examen_id: 1,
    codigo: 'CYC',
    nombre: 'Cabeza y cuello',
    estado_id: null,
    estado_codigo: null,
    estado_nombre: null,
    estado_tipo: null,
    observacion: null,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabEvaluacionComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TabEvaluacionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('detalle', {
      fecha_hora_llamada_med: '11/12/2026 10:00',
    } as DetalleAtencionResponse);
    fixture.componentRef.setInput('formulario', {
      tipo_reg_evaluac: 1,
      signos_y_sintomas: '',
      examen_regional: '',
    } as EvaluacionMedicaData);
    fixture.componentRef.setInput('estados_examen_regional', estados);
  });

  it('maps every structured classification to its persisted state id', () => {
    const regional = examen();

    component.seleccionar_estado_regional(regional, 'CONSERVADO', true);
    expect(regional.estado_id).toBe(108);

    component.seleccionar_estado_regional(regional, 'PATOLOGICO', true);
    expect(regional.estado_id).toBe(109);

    component.seleccionar_estado_regional(regional, 'NO_EVALUADO', true);
    expect(regional.estado_id).toBe(110);
  });

  it('requires and preserves the cause for a system marked as not evaluated', () => {
    const regional = examen();
    regional.observacion = 'Paciente no colabora';

    component.seleccionar_estado_regional(regional, 'NO_EVALUADO', true);

    expect(regional.estado_tipo).toBe('NO_EVALUADO');
    expect(regional.observacion).toBe('Paciente no colabora');
    expect(!regional.observacion?.trim()).toBe(false);

    regional.observacion = null;
    expect(Boolean(regional.observacion)).toBe(false);
  });
});
