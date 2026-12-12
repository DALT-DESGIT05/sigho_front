import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  ActualizarSignosVitalesRequest,
  AnularSignosVitalesRequest,
  ControlVitalHistorial,
  GuardarSignosVitalesRequest,
  RegistrarSignosVitalesRequest,
} from '../../interfaces/emergencia/signos-vitales.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class SignosVitalesService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtener_signos_vitales(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ControlVitalHistorial[]>> {
    const params = new HttpParams().set('atencion_id', atencion_id.toString());

    return this.httpClient
      .get<ResponseInteface<ControlVitalHistorial[]>>(
        `${this.baseUrl}v1/emergencia/signos_vitales/index`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar_signos_vitales(
    request: GuardarSignosVitalesRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ControlVitalHistorial[]>> {
    const body: RegistrarSignosVitalesRequest = {
      eva_medica_id: request.eva_medica_id ?? null,
      observaciones: request.observaciones ?? null,
      detalles: request.detalles,
    };

    return this.httpClient
      .post<ResponseInteface<ControlVitalHistorial[]>>(
        `${this.baseUrl}v1/emergencia/signos_vitales/store`,
        { atencion_id: request.atencion_id, ...body },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  actualizar_signos_vitales(
    request: ActualizarSignosVitalesRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ControlVitalHistorial[]>> {
    return this.httpClient
      .put<ResponseInteface<ControlVitalHistorial[]>>(
        `${this.baseUrl}v1/emergencia/signos_vitales/update`,
        {
          atencion_id: request.atencion_id,
          control_vital_id: request.control_vital_id,
          eva_medica_id: request.eva_medica_id ?? null,
          detalles: request.detalles,
          observaciones: request.observaciones ?? null,
        },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  anular_signos_vitales(
    request: AnularSignosVitalesRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ControlVitalHistorial[]>> {
    return this.httpClient
      .delete<ResponseInteface<ControlVitalHistorial[]>>(
        `${this.baseUrl}v1/emergencia/signos_vitales/destroy`,
        {
          body: {
            atencion_id: request.atencion_id,
            control_vital_id: request.control_vital_id,
            motivo: request.motivo ?? null,
          },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
