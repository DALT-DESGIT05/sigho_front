import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../environments/environments';
import { AtencionTriaje } from '../../../../interfaces/emergencia/triaje.interface';
import { UtilService } from '../../../../services/util.service';
import { AtencionMedicaComponent, formatear_area_especialidad } from './atencion-medica.component';

describe('AtencionMedicaComponent', () => {
  let fixture: ComponentFixture<AtencionMedicaComponent>;
  let httpTesting: HttpTestingController;

  const atenciones: AtencionTriaje[] = [
    crear_atencion({
      atencion_id: 1,
      codigo_episodio: 'EME-00000001',
      medico: null,
      programacion_personal_id: null,
      fecha_hora_llamada_med: null,
      area: 'Consultorio de Emergencia',
      paciente: {
        paciente_id: 1,
        tipo_documento: 'DNI',
        numero_documento: '46825137',
        numero_historia: 'HC-1',
        apellido_paterno: 'MORIANO',
        apellido_materno: 'SAUÑE',
        nombres: 'ANDERSON',
        nombre_completo: 'MORIANO SAUÑE ANDERSON',
        edad: 36,
        grado_codigo: 'COR',
        situacion: 'ACTIVIDAD',
        es_nn: false,
      },
    }),
    crear_atencion({
      atencion_id: 2,
      codigo_episodio: 'EME-00000002',
      medico: 'RAMÍREZ SOTO LUIS',
      programacion_personal_id: 501,
      fecha_hora_llamada_med: '2026-11-05 10:15:00',
      area: 'Tópico de Enfemeria',
      paciente: {
        paciente_id: 2,
        tipo_documento: 'DNI',
        numero_documento: '09413316',
        numero_historia: 'HC-2',
        apellido_paterno: 'BIZARRO',
        apellido_materno: 'ALEJOS',
        nombres: 'LUIS MARINO',
        nombre_completo: 'BIZARRO ALEJOS LUIS MARINO',
        edad: 58,
        grado_codigo: 'TIP',
        situacion: 'RETIRO',
        es_nn: false,
      },
    }),
  ];

  beforeEach(async () => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });

    await TestBed.configureTestingModule({
      imports: [AtencionMedicaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: UtilService,
          useValue: {
            mostrar_error: vi.fn(),
            color_alerta: vi.fn(() => 'warning'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AtencionMedicaComponent);
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpTesting
      .expectOne((req) => req.url === `${environment.baseUrl}v1/catalogos/catalogo/index`)
      .flush({
        data: {
          niveles_triaje: [{ value: 'II', label: 'Emergencia', color: 'NARANJA' }],
        },
      });

    fixture.componentInstance.cargando.set(false);
    fixture.componentInstance.atenciones.set(atenciones);
    fixture.componentInstance['cdr'].markForCheck();
    fixture.detectChanges();
  });

  afterEach(() => httpTesting.verify());

  it('renders listado de pacientes, formats patient name as GRADO (r) APELLIDOS Nombres and formats area', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Listado de Pacientes');
    expect(element.textContent).not.toContain('Cola de Atención Médica');
    expect(element.textContent).toContain('Área/Especialidad');
    expect(element.textContent).not.toContain('Médico responsable');


    expect(element.textContent).toContain('COR MORIANO SAUÑE Anderson');

    expect(element.textContent).toContain('TIP (r) BIZARRO ALEJOS Luis Marino');


    expect(element.textContent).toContain('Consultorio de Emergencia');
    expect(element.textContent).toContain('Tópico');
    expect(element.textContent).not.toContain('Tópico de Enfemeria');
  });

  it('correctly formats area according to clinical specifications', () => {
    expect(formatear_area_especialidad('Consultorio de Emergencia')).toBe(
      'Consultorio de Emergencia',
    );
    expect(formatear_area_especialidad('Tópico de Enfemeria')).toBe('Tópico');
    expect(formatear_area_especialidad('Tópico de Enfermería')).toBe('Tópico');
    expect(formatear_area_especialidad('Topico')).toBe('Tópico');
    expect(formatear_area_especialidad('Trauma shock')).toBe('Trauma shock');
    expect(formatear_area_especialidad('Sala de observación')).toBe('Sala de observación');
    expect(formatear_area_especialidad(null)).toBe('-');
    expect(formatear_area_especialidad('')).toBe('-');
  });

  it('renders SIAT state badges using the centralized color mapping', () => {
    fixture.componentInstance.atenciones.set([
      crear_atencion({
        atencion_id: 10,
        codigo_episodio: 'EME-00000010',
        estado_codigo: 'SIAT_01',
        estado_nombre: 'Pendiente de atención',
      }),
      crear_atencion({
        atencion_id: 11,
        codigo_episodio: 'EME-00000011',
        estado_codigo: 'SIAT_04',
        estado_nombre: 'En reevaluación',
      }),
      crear_atencion({
        atencion_id: 12,
        codigo_episodio: 'EME-00000012',
        estado_codigo: 'SIAT_05',
        estado_nombre: 'En espera de resultados',
      }),
    ]);
    fixture.componentInstance['cdr'].markForCheck();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('app-badge .amber')?.textContent?.trim()).toBe(
      'Pendiente de atención',
    );
    expect(element.querySelector('app-badge .orange')?.textContent?.trim()).toBe(
      'En reevaluación',
    );
    expect(element.querySelector('app-badge .purple')?.textContent?.trim()).toBe(
      'En espera de resultados',
    );
  });

  it('loads the medical queue with its default pagination and forced state', () => {
    fixture.componentInstance.cargar_cola_medica();

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === `${environment.baseUrl}v1/emergencia/atencion/listado_medico`,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('estado')).toBe('ATENCION_MEDICA');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('per_page')).toBe('25');

    request.flush({ data: { data: [], current_page: 1, per_page: 25, total: 0 } });
  });

  it('requests the selected medical queue page', () => {
    fixture.componentInstance.al_cambiar_pagina('http://localhost/emergencia/atencion-medica?page=2');

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === `${environment.baseUrl}v1/emergencia/atencion/listado_medico`,
    );

    expect(fixture.componentInstance.pagina_actual()).toBe(2);
    expect(request.request.params.get('estado')).toBe('ATENCION_MEDICA');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('per_page')).toBe('25');

    request.flush({ data: { data: [], current_page: 2, per_page: 25, total: 0 } });
  });

  it('updates the row state from the start-attention response before navigating', () => {
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.ejecutar_accion({
      action: 'atender',
      row: atenciones[0],
    } as never);

    const request = httpTesting.expectOne(
      `${environment.baseUrl}v1/emergencia/atencion/iniciar`,
    );
    request.flush({
      data: {
        atencion_id: 1,
        iniciada: true,
        estado_codigo: 'SIAT_03',
        estado_nombre: 'En atención',
        fecha_hora_llamada_med: '2026-11-05 10:15:00',
      },
    });

    expect(fixture.componentInstance.atenciones()[0]).toMatchObject({
      estado_codigo: 'SIAT_03',
      estado_nombre: 'En atención',
      fecha_hora_llamada_med: '2026-11-05 10:15:00',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/emergencia/atencion-medica', 1]);
  });
});

function crear_atencion(
  cambios: Partial<AtencionTriaje> & { atencion_id: number; codigo_episodio: string },
): AtencionTriaje {
  return {
    motivo_consulta: 'Dolor torácico',
    motivo_ingreso: 'Enfermedad súbita',
    estado_seguimiento: 'TRIADO',
    estado_codigo: 'TRIC',
    estado_nombre: 'Triaje completado',
    prioridad: 'II',
    tiempo_maximo_atencion_minutos: 10,
    area: 'Consultorio de Emergencia',
    destino: 'Medicina General',
    fecha_hora_ingreso: '2026-11-05 10:00:00',
    fecha_hora_llamada_med: null,
    fecha_hora_llegada: '2026-11-05 10:05:00',
    fecha_limite_atencion: '2026-11-05 10:15:00',
    minutos_restantes: 5,
    vencido: false,
    medico: null,
    programacion_personal_id: null,
    paciente: {
      paciente_id: cambios.atencion_id,
      tipo_documento: 'DNI',
      numero_documento: '46825137',
      numero_historia: `HC:${cambios.atencion_id}`,
      nombre_completo: `PACIENTE ${cambios.atencion_id}`,
      edad: 36,
      es_nn: false,
    },
    ...cambios,
  };
}
