import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { DetalleAtencionResponse } from '../../../../../interfaces/emergencia/triaje.interface';
import { ReevaluacionMedicaComponent } from './reevaluacion-medica.component';

describe('ReevaluacionMedicaComponent', () => {
  let component: ReevaluacionMedicaComponent;
  let fixture: ComponentFixture<ReevaluacionMedicaComponent>;

  const mockDetalle: DetalleAtencionResponse = {
    atencion_id: 123,
    programacion_personal_id: null,
    medico_tratante: {
      nombre_completo: 'Dr. Tratante',
      cmp: '12345',
      rne: null,
    },
    codigo_episodio: 'EP-0001',
    fecha_hora_ingreso: '30/11/2026 08:00',
    fecha_hora_llamada_med: '30/11/2026 08:15',
    fecha_hora_egr: null,
    estado_codigo: 'ATEN',
    estado_nombre: 'En atención',
    estado_seguimiento: 'TRIADO',
    triaje_registrado: true,
    motivo_ingreso_id: null,
    motivo_ingreso: 'Dolor abdominal agudo',
    motivo_consulta: null,
    paciente: {
      paciente_id: 456,
      tipo_documento_id: 1,
      tipo_documento: 'DNI',
      numero_documento: '12345678',
      numero_historia: 'HC-0001',
      nombre_completo: 'JUAN PEREZ GOMEZ',
      sexo_codigo: 'M',
      sexo: 'M',
      edad: 45,
      grado_id: null,
      grado: null,
      grado_codigo: null,
      codigo_afiliado: null,
      nsa: null,
      celular: null,
      correo_electronico: null,
      parentesco: 'TITULAR',
      situacion: 'ACTIVIDAD',
      es_afiliado: true,
      es_nn: false,
    },
    atencion: {
      tipo_paciente_id: 0,
      especialidad_id: 0,
      procedencia_id: 0,
      numero_historia: null,
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReevaluacionMedicaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ReevaluacionMedicaComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('detalle', mockDetalle);
    fixture.detectChanges();
  });

  it('should create and render header', () => {
    expect(component).toBeTruthy();
    expect(component.tipo_reevaluacion()).toBe('Programada');
    expect(component.conducta_destino()).toBe('Continuar observación');
  });

  it('should expose diagnoses through the existing diagnosis component contract', () => {
    fixture.componentRef.setInput('diagnosticos_registrados', []);
    expect(component.diagnosticos_registrados()).toEqual([]);
  });

  it('should add and remove ordenes', () => {
    component.agregar_orden();
    expect(component.ordenes().length).toBe(1);

    component.eliminar_orden(0);
    expect(component.ordenes().length).toBe(0);
  });
});
