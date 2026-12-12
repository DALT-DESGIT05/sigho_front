import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  EvaluacionMedicaData,
  EvaluacionMedicaResponse,
  ExamenRegional,
  ExamenRegionalContexto,
  FuncionBiologica,
  GuardarEvaluacionRequest,
} from '../../interfaces/emergencia/evaluacion.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class EvaluacionService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtener_evaluacion(
    atencion_id: number,
    id_tipo_nota = 1,
    mostrar_loading = false,
  ): Observable<ResponseInteface<EvaluacionMedicaResponse | null>> {
    const params = new HttpParams()
      .set('atencion_id', atencion_id.toString())
      .set('id_tipo_nota', id_tipo_nota.toString());

    return this.httpClient
      .get<ResponseInteface<EvaluacionMedicaResponse | null>>(
        `${this.baseUrl}v1/emergencia/evaluacion/index`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtener_funciones_biologicas(
    atencion_id: number,
    id_tipo_nota = 1,
    mostrar_loading = false,
  ): Observable<ResponseInteface<FuncionBiologica[]>> {
    const params = new HttpParams().set('atencion_id', atencion_id.toString()).set('id_tipo_nota', id_tipo_nota.toString());

    return this.httpClient
      .get<ResponseInteface<FuncionBiologica[]>>(
        `${this.baseUrl}v1/emergencia/evaluacion/funciones_biologicas`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtener_examenes_regionales(
    atencion_id: number,
    id_tipo_nota = 1,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ExamenRegionalContexto>> {
    const params = new HttpParams().set('atencion_id', atencion_id.toString()).set('id_tipo_nota', id_tipo_nota.toString());

    return this.httpClient
      .get<ResponseInteface<ExamenRegionalContexto>>(
        `${this.baseUrl}v1/emergencia/evaluacion/examenes_regionales`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar_evaluacion(
    request: GuardarEvaluacionRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<EvaluacionMedicaResponse>> {
    return this.httpClient
      .post<ResponseInteface<EvaluacionMedicaResponse>>(
        `${this.baseUrl}v1/emergencia/evaluacion/store`,
        {
          atencion_id: request.atencion_id,
          evaluacion: request.evaluacion,
          funciones_biologicas: (request.funciones_biologicas ?? []).map(
            ({ funcion_id, estado_codigo, observacion }) => ({
              funcion_id,
              estado_codigo,
              observacion,
            }),
          ),
          examenes_regionales: (request.examenes_regionales ?? []).map(({ examen_id, estado_id, observacion }) => ({
            examen_id,
            estado_id,
            observacion,
          })),
        },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_hoja_atencion(atencion_id: number, mostrar_loading = true): Observable<Blob> {
    const params = new HttpParams().set('atencion_id', atencion_id.toString());

    return this.httpClient
      .get(`${this.baseUrl}v1/emergencia/hoja_atencion/reporte`, {
        params,
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
