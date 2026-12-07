import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  GuardarHospitalizacionRequest,
  HospitalizacionContexto,
} from '../../interfaces/hospitalizacion/hospitalizacion.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class HospitalizacionService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtener_hospitalizacion(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .get<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/index`,
        {
          params: { atencion_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar_hospitalizacion(
    request: GuardarHospitalizacionRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .post<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/store`,
        {
          atencion_id: request.atencion_id,
          diagnostico_id: request.diagnostico_ids[0],
          diagnostico_ids: request.diagnostico_ids,
          motivo_id: request.motivo_id,
          observacion: request.observacion,
          ...(request.tipo_estancia_id !== null && request.tipo_estancia_id !== undefined
            ? { tipo_estancia_id: request.tipo_estancia_id }
            : {}),
          servicio_destino_id: request.servicio_destino_id ?? null,
          estado_clinico: request.estado_clinico ?? null,
          tipo_dieta_id: request.tipo_dieta_id ?? null,
          tipo_reposo: request.tipo_reposo ?? null,
          ind_aislamiento: request.ind_aislamiento ?? null,
        },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  emitir_hospitalizacion(
    atencion_id: number,
    mostrar_loading = true,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .post<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/emitir`,
        { atencion_id },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  eliminar_hospitalizacion(
    atencion_id: number,
    orden_hospitalizacion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .delete<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/destroy`,
        {
          params: { atencion_id, orden_hospitalizacion_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_reporte_pdf(atencion_id: number, mostrar_loading = true): Observable<Blob> {
    return this.httpClient
      .get(`${this.baseUrl}v1/emergencia/ordenes_reporte/hospitalizacion`, {
        params: { atencion_id },
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
