import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  DetalleAtencionResponse,
  EvaluacionMedicaData,
  ExamenRegional,
} from '../../../../../interfaces/emergencia/triaje.interface';
import { DocumentoVisorService } from '../../../../../services/documento-visor.service';
import { UtilService } from '../../../../../services/util.service';
import { MedicalTabsComponent } from './medical-tabs.component';

describe('MedicalTabsComponent', () => {
  let fixture: ComponentFixture<MedicalTabsComponent>;
  let component: MedicalTabsComponent;
  const util_service = {
    mostrar_alerta: vi.fn(),
  };

  const detalle: DetalleAtencionResponse = {
    atencion_id: 101,
    programacion_personal_id: 501,
    codigo_episodio: 'EME-00000101',
    fecha_hora_ingreso: '2026-11-04 09:00:00',
    fecha_hora_llamada_med: '2026-11-04 09:05:00',
    fecha_hora_egr: null,
    estado_codigo: 'REG',
    estado_nombre: 'Registrada',
    estado_seguimiento: 'TRIADO',
    triaje_registrado: true,
    paciente: {
      paciente_id: 10,
      tipo_documento_id: 1,
      tipo_documento: 'DNI',
      numero_documento: '12345678',
      numero_historia: 'HC-10',
      nombre_completo: 'PACIENTE DE PRUEBA',
      sexo_codigo: 'M',
      sexo: 'Masculino',
      edad: 30,
      grado_id: null,
      grado_codigo: null,
      grado: null,
      codigo_afiliado: null,
      nsa: null,
      celular: null,
      correo_electronico: null,
      situacion: null,
      parentesco: null,
      es_nn: false,
    },
    atencion: {
      tipo_paciente_id: 1,
      especialidad_id: 2,
      procedencia_id: 3,
      numero_historia: 'HC-10',
    },
  };

  const formulario_valido = (): EvaluacionMedicaData => ({
    tiempo_enfermedad: 'Dos días',
    motivo_consulta: 'Dolor abdominal',
    anamnesis: 'Dolor progresivo',
    examen_regional: '',
    signos_y_sintomas: 'Paciente consciente y orientado',
    relato: '',
    plan_tratamiento: '',
    tipo_reg_evaluac: 1,
  });

  const examen_conservado = (): ExamenRegional => ({
    examen_id: 1,
    codigo: 'GEN',
    nombre: 'Estado general',
    estado_id: 108,
    estado_codigo: 'CONSER',
    estado_nombre: 'Conservado',
    estado_tipo: 'CONSERVADO',
    observacion: null,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicalTabsComponent],
      providers: [{ provide: UtilService, useValue: util_service }, DocumentoVisorService],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicalTabsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('detalle', detalle);
    fixture.componentRef.setInput('formulario', formulario_valido());
    fixture.componentRef.setInput('examenes_regionales', [examen_conservado()]);
    fixture.componentRef.setInput('estados_examen_regional', [
      {
        estado_id: 108,
        estado_codigo: 'CONSER',
        estado_nombre: 'Conservado',
        estado_tipo: 'CONSERVADO',
      },
      {
        estado_id: 109,
        estado_codigo: 'PATOL',
        estado_nombre: 'Patológico',
        estado_tipo: 'PATOLOGICO',
      },
      {
        estado_id: 110,
        estado_codigo: 'NOEVL',
        estado_nombre: 'No evaluado',
        estado_tipo: 'NO_EVALUADO',
      },
    ]);
    fixture.detectChanges();
    util_service.mostrar_alerta.mockClear();
  });

  it('does not show mandatory errors before a save attempt', () => {
    fixture.componentRef.setInput('formulario', {
      ...formulario_valido(),
      motivo_consulta: '',
    });
    fixture.detectChanges();

    expect(component.campo_evaluacion_invalido('motivo_consulta')).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('.is-invalid')).toHaveLength(0);
  });

  it('allows saving even when optional text fields are empty', () => {
    const guardar = vi.fn();
    component.guardarEvaluacion.subscribe(guardar);
    fixture.componentRef.setInput('formulario', {
      ...formulario_valido(),
      motivo_consulta: '',
      signos_y_sintomas: '',
    });

    component.solicitar_guardado_evaluacion(new Event('click'));

    expect(guardar).toHaveBeenCalled();
  });

  it('stores main symptoms in anamnesis instead of clinical examination', () => {
    component.solicitar_guardado_enfermedad_v2({
      motivo_consulta: 'Dolor abdominal',
      tiempo_enfermedad_valor: 2,
      tiempo_enfermedad_unidad: 'días',
      sintomas_principales: ['Fiebre', 'Tos'],
      detalle_adicional: '',
      funciones_biologicas: [],
    });

    expect(component.formulario().anamnesis).toBe('Síntomas: Fiebre, Tos');
    expect(component.formulario().signos_y_sintomas).toBe('Paciente consciente y orientado');
  });

  it('requires an observation when a regional system is pathological', () => {
    const examen = examen_conservado();
    examen.estado_id = 109;
    examen.estado_codigo = 'PATOL';
    examen.estado_nombre = 'Patológico';
    examen.estado_tipo = 'PATOLOGICO';
    fixture.componentRef.setInput('examenes_regionales', [examen]);

    component.solicitar_guardado_evaluacion(new Event('click'));

    expect(component.observacion_regional_invalida(examen)).toBe(true);
  });

  it('removes the regional classification error immediately after selecting one', () => {
    component.seleccionar_pestana('evaluacion');
    const examen = examen_conservado();
    examen.estado_id = null;
    examen.estado_codigo = null;
    examen.estado_nombre = null;
    examen.estado_tipo = null;
    fixture.componentRef.setInput('examenes_regionales', [examen]);
    component.solicitar_guardado_evaluacion(new Event('click'));
    component.seleccionar_estado_regional(examen, 'CONSERVADO', {
      target: { checked: true },
    } as unknown as Event);

    expect(component.clasificacion_regional_invalida(examen)).toBe(false);
  });

  it('removes the PATOLOGICO detail error immediately after typing its observation', () => {
    component.seleccionar_pestana('evaluacion');
    const examen = examen_conservado();
    examen.estado_id = 109;
    examen.estado_codigo = 'PATOL';
    examen.estado_nombre = 'Patológico';
    examen.estado_tipo = 'PATOLOGICO';
    fixture.componentRef.setInput('examenes_regionales', [examen]);
    component.solicitar_guardado_evaluacion(new Event('click'));
    component.actualizar_observacion_regional(examen, {
      target: { value: 'observación clínica' },
    } as unknown as Event);

    expect(component.observacion_regional_invalida(examen)).toBe(false);
  });

  it('emits save when the complete structured evaluation is valid', () => {
    const guardar = vi.fn();
    component.guardarEvaluacion.subscribe(guardar);
    const event = new Event('click');

    component.solicitar_guardado_evaluacion(event);

    expect(guardar).toHaveBeenCalledWith(event);
  });

  it('allows modality change even if evaluation was registered', () => {
    const tipo_actualizado = vi.fn();
    component.tipoRegionalActualizado.subscribe(tipo_actualizado);
    fixture.componentRef.setInput('evaluacion_registrada', true);

    component.seleccionar_tipo_regional(2);

    expect(tipo_actualizado).toHaveBeenCalledWith(2);
  });
});
