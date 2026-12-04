import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { HospitalizacionContexto } from '../../interfaces/hospitalizacion/hospitalizacion.interface';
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
    atencion_id: number,
    diagnostico_id: number,
    motivo_id: number,
    observacion: string,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .post<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/store`,
        { atencion_id, diagnostico_id, motivo_id, observacion },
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
