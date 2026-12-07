import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environments';
import { GuardarCeldaGuardiaRequest } from '../../interfaces/emergencia/rol-guardia.interface';
import { RolGuardiaService } from './rol-guardia.service';

describe('RolGuardiaService', () => {
  let service: RolGuardiaService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RolGuardiaService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('obtiene la matriz mensual de guardias', async () => {
    const responsePromise = firstValueFrom(service.obtenerMatriz({ mes: 11, anio: 2026, id_especialidad: 64 }));
    const httpRequest = httpTesting.expectOne(
      `${environment.baseUrl}v1/emergencia/rol_guardia/matriz?mes=11&anio=2026&id_especialidad=64`,
    );

    expect(httpRequest.request.method).toBe('GET');
    httpRequest.flush({
      status: true,
      code: 200,
      errors: [],
      data: { mes: 11, anio: 2026, id_especialidad: 64, dias: [], personal: [] },
      message: 'OK',
      identifier: '',
      last_activity: null,
    });

    const response = await responsePromise;
    expect(response.data.mes).toBe(11);
    expect(response.data.anio).toBe(2026);
  });

  it('obtiene el catalogo de turnos de guardia', async () => {
    const responsePromise = firstValueFrom(service.obtenerTurnos());
    const httpRequest = httpTesting.expectOne(`${environment.baseUrl}v1/emergencia/rol_guardia/turnos`);

    expect(httpRequest.request.method).toBe('GET');
    httpRequest.flush({
      status: true,
      code: 200,
      errors: [],
      data: [{ id_horario_turno: 3, descripcion: 'Guardia Diurna', codigo: 'GD', horas: 12 }],
      message: 'OK',
      identifier: '',
      last_activity: null,
    });

    const response = await responsePromise;
    expect(response.data[0].codigo).toBe('GD');
  });

  it('obtiene las especialidades de guardia', async () => {
    const responsePromise = firstValueFrom(service.obtenerEspecialidades());
    const httpRequest = httpTesting.expectOne(`${environment.baseUrl}v1/emergencia/rol_guardia/especialidades`);

    expect(httpRequest.request.method).toBe('GET');
    httpRequest.flush({
      status: true,
      code: 200,
      errors: [],
      data: [{ id_especialidad: 64, nombre: 'EMERGENCIA' }],
      message: 'OK',
      identifier: '',
      last_activity: null,
    });

    const response = await responsePromise;
    expect(response.data[0].id_especialidad).toBe(64);
  });

  it('guarda una celda de turno en la matriz', async () => {
    const request: GuardarCeldaGuardiaRequest = {
      id_persona: 141898,
      id_especialidad: 64,
      fecha: '2026-11-15',
      id_horario_turno: 3,
    };

    const responsePromise = firstValueFrom(service.guardarCelda(request));
    const httpRequest = httpTesting.expectOne(`${environment.baseUrl}v1/emergencia/rol_guardia/guardar_celda`);

    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body).toEqual(request);

    httpRequest.flush({
      status: true,
      code: 200,
      errors: [],
      data: {
        id_persona: 141898,
        id_especialidad: 64,
        dia: 15,
        fecha: '2026-11-15',
        id_horario_turno: 3,
        turno_codigo: 'GD',
        total_horas: 12,
      },
      message: 'OK',
      identifier: '',
      last_activity: null,
    });

    const response = await responsePromise;
    expect(response.data.turno_codigo).toBe('GD');
  });
});
