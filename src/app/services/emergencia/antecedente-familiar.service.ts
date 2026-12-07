import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  AntecedenteFamiliarContexto,
  RegistrarAntecedenteFamiliarRequest,
} from '../../interfaces/emergencia/antecedente-familiar.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class AntecedenteFamiliarService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);
  private readonly contextoCache = new Map<number, ResponseInteface<AntecedenteFamiliarContexto>>();

  obtener_antecedentes_familiares(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteFamiliarContexto>> {
    const cached = this.contextoCache.get(atencion_id);
    if (cached) {
      return of(cached);
    }

    const params = new HttpParams().set('atencion_id', atencion_id);

    return this.httpClient
      .get<ResponseInteface<AntecedenteFamiliarContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_familiar/index`,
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

  guardar_antecedente_familiar(
    request: RegistrarAntecedenteFamiliarRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteFamiliarContexto>> {
    return this.httpClient
      .post<ResponseInteface<AntecedenteFamiliarContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_familiar/store`,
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

  actualizar_antecedente_familiar(
    request: RegistrarAntecedenteFamiliarRequest & { antecedente_familiar_id: number },
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteFamiliarContexto>> {
    return this.httpClient
      .put<ResponseInteface<AntecedenteFamiliarContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_familiar/update`,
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

  eliminar_antecedente_familiar(
    atencion_id: number,
    antecedente_familiar_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AntecedenteFamiliarContexto>> {
    return this.httpClient
      .delete<ResponseInteface<AntecedenteFamiliarContexto>>(
        `${this.baseUrl}v1/emergencia/antecedente_familiar/destroy`,
        {
          body: { atencion_id, antecedente_familiar_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(
        tap((res) => this.contextoCache.set(atencion_id, res)),
        catchError((error: HttpErrorResponse) => procesar_error(error)),
      );
  }
}
