import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  AntecedenteHabitoContexto,
  RegistrarAntecedenteHabitoRequest,
} from '../../interfaces/emergencia/antecedente-habito.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class AntecedenteHabitoService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);
  private readonly contextoCache = new Map<number, ResponseInteface<AntecedenteHabitoContexto>>();

  obtener_antecedentes_habitos(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteHabitoContexto>> {
    const cached = this.contextoCache.get(atencion_id);
    if (cached) {
      return of(cached);
    }

    const params = new HttpParams().set('atencion_id', atencion_id);

    return this.httpClient
      .get<ResponseInteface<AntecedenteHabitoContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_habito/index`,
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

  guardar_antecedente_habito(
    request: RegistrarAntecedenteHabitoRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteHabitoContexto>> {
    return this.httpClient
      .post<ResponseInteface<AntecedenteHabitoContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_habito/store`,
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

  actualizar_antecedente_habito(
    request: RegistrarAntecedenteHabitoRequest & { antecedente_habito_id: number },
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteHabitoContexto>> {
    return this.httpClient
      .put<ResponseInteface<AntecedenteHabitoContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_habito/update`,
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

  eliminar_antecedente_habito(
    atencion_id: number,
    antecedente_habito_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteHabitoContexto>> {
    return this.httpClient
      .delete<ResponseInteface<AntecedenteHabitoContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_habito/destroy`,
        {
          body: { atencion_id, antecedente_habito_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }
}
