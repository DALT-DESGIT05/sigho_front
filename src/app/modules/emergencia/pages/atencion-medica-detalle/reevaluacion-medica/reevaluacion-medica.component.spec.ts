import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { EvaluacionMedicaData } from '../../../../../interfaces/emergencia/evaluacion.interface';
import { CatalogoParametroClinico } from '../../../../../interfaces/emergencia/catalogo-emergencia.interface';
import { ControlVitalHistorial } from '../../../../../interfaces/emergencia/signos-vitales.interface';
import { DetalleAtencionResponse } from '../../../../../interfaces/emergencia/triaje.interface';
import { CatalogoEmergenciaService } from '../../../../../services/emergencia/catalogo-emergencia.service';
import { DocumentoVisorService } from '../../../../../services/documento-visor.service';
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

  const parametro_fc: CatalogoParametroClinico = {
    codigo: 'FC',
    nombre: 'Frecuencia cardiaca',
    tipo_parametro: 'SIGNO_VITAL',
    tipo_dato: 'NUMERICO',
    cantidad_decimales: 0,
    permite_negativo: false,
    genera_alerta: true,
    requiere_observacion: false,
    valor_minimo_admisible: 20,
    valor_maximo_admisible: 250,
    unidad_medida_id: 1,
    unidad_medida_nombre: 'lpm',
    requiere_componentes: false,
    componentes: [],
    rangos_normales: [{
      id_param_component: null,
      nombre: 'Adulto normal',
      valor_minimo: 60,
      valor_maximo: 100,
      poblacion: 'ADULTO',
      sexo: null,
      edad_minima: 18,
      edad_maxima: null,
      unidad_medida_id: 1,
      unidad_medida_nombre: 'lpm',
    }],
    niveles_alerta: [],
  };

  const ultimo_control: ControlVitalHistorial = {
    id_control_vital: 1,
    id_eva_medica: null,
    fecha_hora: '30/11/2026 08:20',
    observaciones: null,
    origen_codigo: 'EMERGENCIA',
    origen_nombre: 'Emergencia',
    detalles: [{
      control_vital_detalle_id: 1,
      parametro_codigo: 'FC',
      componente_codigo: null,
      valor: 85,
      alerta_id: null,
      alerta_codigo: null,
      alerta_color: null,
      alerta_genera: null,
    }],
  };

  const evaluacion_form: EvaluacionMedicaData = {
    tiempo_enfermedad: '',
    motivo_consulta: '',
    anamnesis: '',
    examen_regional: '',
    signos_y_sintomas: '',
    relato: '',
    tipo_reg_evaluac: 2,
    plan_tratamiento: '',
    condi_evolutiva: undefined,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReevaluacionMedicaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: CatalogoEmergenciaService,
          useValue: {
            obtenerSignosVitales: () => of({ data: { parametros: [parametro_fc] } }),
          },
        },
        DocumentoVisorService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReevaluacionMedicaComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('detalle', mockDetalle);
    fixture.componentRef.setInput('evaluacion_form', evaluacion_form);
    fixture.componentRef.setInput('evaluacion_inicial', evaluacion_form);
    fixture.componentRef.setInput('tipos_reevaluacion', [{
      id: 1,
      codigo: 'RE001',
      nombre: 'Programada',
      finalidad: null,
    }, {
      id: 2,
      codigo: 'RE002',
      nombre: 'Evolución clínica',
      finalidad: null,
    }]);
    fixture.detectChanges();
  });

  it('should create and render header', () => {
    expect(component).toBeTruthy();
    expect(component.tipo_reevaluacion()).toBe('Evolución clínica');
  });

  it('should expose diagnoses through the existing diagnosis component contract', () => {
    fixture.componentRef.setInput('diagnosticos_registrados', []);
    expect(component.diagnosticos_registrados()).toEqual([]);
  });

  it('should remove an orden and renumber the remaining ones', () => {
    component.ordenes.set([{
      numero: 1,
      tipo: 'Laboratorio',
      descripcion: 'Hemograma',
      estado: 'Pendiente',
    }, {
      numero: 2,
      tipo: 'Imagen',
      descripcion: 'Radiografía de tórax',
      estado: 'Pendiente',
    }]);

    component.eliminar_orden(0);
    expect(component.ordenes().length).toBe(1);
    expect(component.ordenes()[0].numero).toBe(1);
    expect(component.ordenes()[0].descripcion).toBe('Radiografía de tórax');
  });

  it('should classify the latest vital sign using database ranges', () => {
    fixture.componentRef.setInput('signos_vitales', [ultimo_control]);
    fixture.detectChanges();

    expect(component.estado_fc()).toBe('success');
    expect(component.vital_fc()).toBe('85');
  });

  it('should use the newest control even when it only contains a non-card vital detail', () => {
    fixture.componentRef.setInput('signos_vitales', [
      {
        ...ultimo_control,
        id_control_vital: 2,
        detalles: [],
      },
      ultimo_control,
    ]);
    fixture.detectChanges();

    expect(component.vital_fc()).toBe('—');
  });
});
