import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  AcompananteBusqueda,
  BuscarAcompananteRequest,
  RegistrarAcompananteRequest,
  RegistrarAcompananteResponse,
} from '../../interfaces/admision/acompanante.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class AcompananteService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  buscar(
    request: BuscarAcompananteRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<AcompananteBusqueda[]>> {
    const params: Record<string, string | number> = {
      termino: request.termino,
      tipo_acompanante: request.tipo_acompanante,
    };
    if (request.paciente_id !== undefined && request.paciente_id !== null) {
      params['paciente_id'] = request.paciente_id;
    }

    return this.httpClient
      .get<ResponseInteface<AcompananteBusqueda[]>>(`${this.baseUrl}v1/admision/acompanante/buscar`, {
        params,
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  registrar(
    request: RegistrarAcompananteRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<RegistrarAcompananteResponse>> {
    return this.httpClient
      .post<ResponseInteface<RegistrarAcompananteResponse>>(
        `${this.baseUrl}v1/admision/acompanante/store`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
