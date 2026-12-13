import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  CrearAtencionRequest,
  CrearAtencionResponse,
  DetalleAtencionResponse,
  FiltrosAtencionesTriaje,
  RegistrarTriajeRequest,
  RegistrarTriajeResponse,
  PersonalProgramadoEmergencia,
  ListadoAtencionesTriajeRequest,
  AtencionTriaje,
  TriajeTicket,
  IniciarAtencionResponse,
} from '../../interfaces/emergencia/triaje.interface';
import { Paginado, ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class TriajeService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  crearAtencion(
    request: CrearAtencionRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<CrearAtencionResponse>> {
    return this.httpClient
      .post<ResponseInteface<CrearAtencionResponse>>(
        `${this.baseUrl}v1/emergencia/atencion/store`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  registrar(
    request: RegistrarTriajeRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<RegistrarTriajeResponse>> {
    return this.httpClient
      .post<ResponseInteface<RegistrarTriajeResponse>>(
        `${this.baseUrl}v1/emergencia/triaje/store`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  anular(atencion_id: number): Observable<ResponseInteface<unknown>> {
    return this.httpClient.patch<ResponseInteface<unknown>>(
      `${this.baseUrl}v1/emergencia/triaje/${atencion_id}/anular`,
      {},
      {
        context: new HttpContext().set(MOSTRAR_LOADING, true),
      },
    );
  }

  obtener_ticket(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<TriajeTicket>> {
    const params = new HttpParams().set('atencion_id', atencion_id);

    return this.httpClient
      .get<ResponseInteface<TriajeTicket>>(`${this.baseUrl}v1/emergencia/triaje/ticket`, {
        params,
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtener_datos_atencion_medica(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<DetalleAtencionResponse>> {
    const params = new HttpParams().set('atencion_id', atencion_id.toString());

    return this.httpClient
      .get<ResponseInteface<DetalleAtencionResponse>>(
        `${this.baseUrl}v1/emergencia/atencion/datos_atencion_medica`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  iniciar_atencion(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<IniciarAtencionResponse>> {
    return this.httpClient
      .post<ResponseInteface<IniciarAtencionResponse>>(
        `${this.baseUrl}v1/emergencia/atencion/iniciar`,
        { atencion_id },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  listar_atenciones(
    request: ListadoAtencionesTriajeRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AtencionTriaje[]>> {
    const page = request.page ?? 1;
    const per_page = request.per_page ?? 25;
    let params = new HttpParams().set('page', page).set('per_page', per_page);
    for (const campo of [
      'documento',
      'motivo_consulta',
      'estado',
      'prioridad',
      'personal',
    ] as const) {
      const valor = request.filtros[campo]?.trim();
      if (valor) {
        params = params.set(campo, valor);
      }
    }

    return this.httpClient
      .get<ResponseInteface<AtencionTriaje[]>>(
        `${this.baseUrl}v1/emergencia/atencion/listado`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  cola_medica_paginada(
    request: ListadoAtencionesTriajeRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<Paginado<AtencionTriaje>>> {
    const page = request.page ?? 1;
    const per_page = request.per_page ?? 25;
    let params = new HttpParams()
      .set('page', page)
      .set('per_page', per_page)
      .set('estado', 'ATENCION_MEDICA');

    for (const campo of ['documento', 'prioridad'] as const) {
      const valor = request.filtros[campo]?.trim();
      if (valor) {
        params = params.set(campo, valor);
      }
    }

    return this.httpClient
      .get<ResponseInteface<Paginado<AtencionTriaje>>>(
        `${this.baseUrl}v1/emergencia/atencion/listado_medico`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  seguimiento(
    filtros: FiltrosAtencionesTriaje,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AtencionTriaje[]>> {
    let params = new HttpParams();

    for (const campo of [
      'documento',
      'motivo_consulta',
      'estado',
      'prioridad',
      'personal',
    ] as const) {
      const valor = filtros[campo].trim();
      if (valor) params = params.set(campo, valor);
    }

    if (filtros.limite) params = params.set('limite', filtros.limite);

    return this.httpClient
      .get<ResponseInteface<AtencionTriaje[]>>(
        `${this.baseUrl}v1/emergencia/atencion/seguimiento`,
        { params, context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  cola_medica(
    filtros: FiltrosAtencionesTriaje,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AtencionTriaje[]>> {
    let params = new HttpParams();

    for (const campo of ['documento', 'prioridad'] as const) {
      const valor = filtros[campo].trim();
      if (valor) params = params.set(campo, valor);
    }

    return this.httpClient
      .get<ResponseInteface<AtencionTriaje[]>>(`${this.baseUrl}v1/emergencia/atencion/listado_medico`, {
        params,
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  personal_programado(
    atencion_id: number,
  ): Observable<ResponseInteface<PersonalProgramadoEmergencia[]>> {
    const params = new HttpParams().set('atencion_id', atencion_id);

    return this.httpClient
      .get<ResponseInteface<PersonalProgramadoEmergencia[]>>(
        `${this.baseUrl}v1/emergencia/atencion/personal_programado`,
        { params },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  medicos_programados_triaje(
    especialidad_id?: number | null,
  ): Observable<ResponseInteface<PersonalProgramadoEmergencia[]>> {
    const params =
      especialidad_id !== null && especialidad_id !== undefined
        ? new HttpParams().set('especialidad_id', especialidad_id)
        : new HttpParams();

    return this.httpClient
      .get<ResponseInteface<PersonalProgramadoEmergencia[]>>(
        `${this.baseUrl}v1/emergencia/triaje/medicos_programados`,
        { params },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
