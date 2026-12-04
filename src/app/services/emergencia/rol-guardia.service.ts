import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  EspecialidadGuardiaCatalogo,
  GuardarCeldaGuardiaRequest,
  GuardarCeldaGuardiaResponse,
  RolGuardiaMatriz,
  TurnoGuardiaCatalogo,
} from '../../interfaces/emergencia/rol-guardia.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class RolGuardiaService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtenerMatriz(
    mes: number,
    anio: number,
    idEspecialidad?: number | null,
    mostrar_loading = false,
  ): Observable<ResponseInteface<RolGuardiaMatriz>> {
    let params = new HttpParams()
      .set('mes', mes.toString())
      .set('anio', anio.toString());

    if (idEspecialidad !== undefined && idEspecialidad !== null) {
      params = params.set('id_especialidad', idEspecialidad.toString());
    }

    return this.httpClient
      .get<ResponseInteface<RolGuardiaMatriz>>(
        `${this.baseUrl}v1/emergencia/rol_guardia/matriz`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtenerTurnos(mostrar_loading = false): Observable<ResponseInteface<TurnoGuardiaCatalogo[]>> {
    return this.httpClient
      .get<ResponseInteface<TurnoGuardiaCatalogo[]>>(
        `${this.baseUrl}v1/emergencia/rol_guardia/turnos`,
        {
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtenerEspecialidades(mostrar_loading = false): Observable<ResponseInteface<EspecialidadGuardiaCatalogo[]>> {
    return this.httpClient
      .get<ResponseInteface<EspecialidadGuardiaCatalogo[]>>(
        `${this.baseUrl}v1/emergencia/rol_guardia/especialidades`,
        {
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardarCelda(
    request: GuardarCeldaGuardiaRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<GuardarCeldaGuardiaResponse>> {
    return this.httpClient
      .post<ResponseInteface<GuardarCeldaGuardiaResponse>>(
        `${this.baseUrl}v1/emergencia/rol_guardia/guardar_celda`,
        request,
        {
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
