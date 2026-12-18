import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import {
          ActualizarContactoPacienteRequest,
          ActualizarContactoPacienteResponse,
          PacienteBusqueda,
          RegistrarPacienteExtrafapRequest,
          RegistrarPacienteExtrafapResponse,
          RegistrarPacienteFapRequest,
          RegistrarPacienteFapResponse,
          RegistrarPacienteNnRequest,
          RegistrarPacienteNnResponse,
          FiltrosPaciente,
          PacienteListado,
          PacienteFicha,
        } from '../../interfaces/pacientes/paciente.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { procesar_error } from '../../utils/http_error.util';
import { PacienteCita } from '../../interfaces/pacientes/pacientes_cita.interface';

@Injectable({ providedIn: 'root' })
export class PacienteService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  buscar_por_termino(termino: string,tipo_paciente?: 'FAP' | 'EXTRAFAP',): Observable<ResponseInteface<PacienteBusqueda[]>> {
    const url = `${this.baseUrl}v1/pacientes/paciente/buscar`;
    const params: Record<string, string> = { termino };
    if (tipo_paciente) {
      params['tipo_paciente'] = tipo_paciente;
    }

    return this.httpClient .get<ResponseInteface<PacienteBusqueda[]>>(url, { params })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  buscarPorTermino( termino: string, tipoPaciente?: 'FAP' | 'EXTRAFAP',): Observable<ResponseInteface<PacienteBusqueda[]>> {
    return this.buscar_por_termino(termino, tipoPaciente);
  }

  actualizar_contacto( request: ActualizarContactoPacienteRequest, ): Observable<ResponseInteface<ActualizarContactoPacienteResponse>> {
    return this.httpClient
      .patch<ResponseInteface<ActualizarContactoPacienteResponse>>( `${this.baseUrl}v1/pacientes/paciente/update_contacto`,request,)
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  actualizarContacto(request: ActualizarContactoPacienteRequest, ): Observable<ResponseInteface<ActualizarContactoPacienteResponse>> {
    return this.actualizar_contacto(request);
  }

  registrar_nn(request: RegistrarPacienteNnRequest,): Observable<ResponseInteface<RegistrarPacienteNnResponse>> {
    return this.httpClient .post<ResponseInteface<RegistrarPacienteNnResponse>>(`${this.baseUrl}v1/pacientes/paciente/store_nn`, request, )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  registrarNn(request: RegistrarPacienteNnRequest, ): Observable<ResponseInteface<RegistrarPacienteNnResponse>> {
    return this.registrar_nn(request);
  }

  registrar_extrafap(request: RegistrarPacienteExtrafapRequest, ): Observable<ResponseInteface<RegistrarPacienteExtrafapResponse>> {
    return this.httpClient
      .post<ResponseInteface<RegistrarPacienteExtrafapResponse>>(`${this.baseUrl}v1/pacientes/paciente/store_extrafap`, request, )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  registrarExtrafap( request: RegistrarPacienteExtrafapRequest,): Observable<ResponseInteface<RegistrarPacienteExtrafapResponse>> {
    return this.registrar_extrafap(request);
  }

  registrar_fap(request: RegistrarPacienteFapRequest,mostrar_loading = false,): Observable<ResponseInteface<RegistrarPacienteFapResponse>> {
    return this.httpClient .post<ResponseInteface<RegistrarPacienteFapResponse>>( `${this.baseUrl}v1/pacientes/paciente/store_fap`, request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },)
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  registrarFap(request: RegistrarPacienteFapRequest, mostrar_loading = false, ): Observable<ResponseInteface<RegistrarPacienteFapResponse>> {
    return this.registrar_fap(request, mostrar_loading);
  }

  /*** Obtiene el grupo familiar del usuario autenticado * para la reserva de citas médicas.*/
  my_family(mostrar_loading = false) {
    const url = this.baseUrl + 'v1/pacientes/paciente/my_family';

    return this.httpClient.get<ResponseInteface<PacienteCita[]>>(url,{
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => { const data_error = {
        data: error.error,
        status: error.status
      };

        return throwError(() => data_error);

      })
    );
  }

  list_pacientes(filtros: FiltrosPaciente, mostrar_loading = false) {
    const url = this.baseUrl + 'v1/pacientes/paciente/list_pacientes';

    let params = new HttpParams();

    if (filtros.nombres) {params = params.set('nombres', filtros.nombres);}
    if (filtros.nro_documento) { params = params.set('nro_documento', filtros.nro_documento);}
    if (filtros.nsa_parentesco) {params = params.set('nsa_parentesco', filtros.nsa_parentesco); }

    return this.httpClient.get<ResponseInteface<Array<PacienteListado>>>(url, {
      params,
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }

  find_ficha_paciente(persona: number, mostrar_loading = false) {
    const url = this.baseUrl + 'v1/pacientes/paciente/find_ficha_paciente';
    const params = new HttpParams().set('persona', persona);

    return this.httpClient.get<ResponseInteface<PacienteFicha | null>>(url, {
      params,
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }

  update_contacto(request: ActualizarContactoPacienteRequest,mostrar_loading = false ) {
    const url = this.baseUrl + 'v1/pacientes/paciente/update_contacto';
    return this.httpClient.patch<ResponseInteface<ActualizarContactoPacienteResponse>>( url,request,
      {
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      }
    ).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }
}
