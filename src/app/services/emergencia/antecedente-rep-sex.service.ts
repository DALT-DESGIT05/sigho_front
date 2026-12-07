import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  AntecedenteRepSexContexto,
  RegistrarAntecedenteRepSexRequest,
} from '../../interfaces/emergencia/antecedente-rep-sex.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class AntecedenteRepSexService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);
  private readonly contextoCache = new Map<number, ResponseInteface<AntecedenteRepSexContexto>>();

  obtener_antecedentes_rep_sex(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteRepSexContexto>> {
    const cached = this.contextoCache.get(atencion_id);
    if (cached) {
      return of(cached);
    }

    const params = new HttpParams().set('atencion_id', atencion_id);

    return this.httpClient
      .get<ResponseInteface<AntecedenteRepSexContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_rep_sex/index`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }

  guardar_antecedente_rep_sex(
    request: RegistrarAntecedenteRepSexRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteRepSexContexto>> {
    return this.httpClient
      .post<ResponseInteface<AntecedenteRepSexContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_rep_sex/store`,
        request,
        {
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(request.atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }

  actualizar_antecedente_rep_sex(
    request: RegistrarAntecedenteRepSexRequest & { antecedente_rep_sex_id: number },
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteRepSexContexto>> {
    return this.httpClient
      .put<ResponseInteface<AntecedenteRepSexContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_rep_sex/update`,
        request,
        {
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(request.atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }

  eliminar_antecedente_rep_sex(
    atencion_id: number,
    antecedente_rep_sex_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteRepSexContexto>> {
    return this.httpClient
      .delete<ResponseInteface<AntecedenteRepSexContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_rep_sex/destroy`,
        {
          body: { atencion_id, antecedente_rep_sex_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }
}
