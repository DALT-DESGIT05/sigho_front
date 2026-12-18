import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';

import { environment } from '../../../environments/environments';
import { ResponseInteface,PaginadoResource } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { ProgramacionMedicoInternet } from '../../interfaces/consultorios/programacion-medicos.interface';
import { StoreCita,HistorialCita } from '../../interfaces/citas/cita.inteface';

@Injectable({providedIn: 'root'})

export class CitaService {

  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);


  /** Lista las programaciones médicas publicadas para la reserva de citas por internet. */
  list_prog_by_medico(medico: number,ipress: number, actividad_medica: number,especialidad: number, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/cita/list_prog_by_medico';

    return this.httpClient.get<ResponseInteface<Array<ProgramacionMedicoInternet>>>(url, {
      params: {medico,ipress,actividad_medica,especialidad},
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading)
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError(error => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }

  /** Registra una cita por internet. */
  store_cita(datos: StoreCita, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/cita/store_cita';

    return this.httpClient.post<ResponseInteface<number>>(url, datos, {
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading)
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError(error => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }


  /** Obtiene el comprobante PDF de una cita registrada. */
  pdf_cita(cita: number, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/pdf/cita';

    return this.httpClient.get(url, {
      params: { cita },
      responseType: 'blob',
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading)
    }).pipe(
      catchError(error => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }

  /** Lista el historial de citas del grupo familiar con paginación. */
  list_historial(page: number = 1, per_page: number = 25,mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/cita/list_historial';

    return this.httpClient.get< ResponseInteface<PaginadoResource<HistorialCita>>
    >(url, {
      params: { page, per_page },
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading)
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError(error => {
        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);
      })
    );
  }

  /** Obtiene el listado paginado de citas anulables. */
  list_anulables(page: number = 1, per_page: number = 25, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/cita/list_anulables';

    return this.httpClient.get<ResponseInteface<PaginadoResource<HistorialCita>>
    >(url, {
      params: { page, per_page },
      context: new HttpContext().set(
        MOSTRAR_LOADING,
        mostrar_loading
      )
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError(error => {

        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);

      })
    );

  }

  /** Anula una cita registrada. */
  anular_cita(cita: number, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/citas/cita/anular_cita';

    return this.httpClient.put<ResponseInteface<number>>( url, { cita }, {context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading )}
    ).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError(error => {

        const data_error = {
          data: error.error,
          status: error.status
        };

        return throwError(() => data_error);

      })
    );

  }

  store_cita_adicional(datos: StoreCita,mostrar_loading: boolean = false) {
    const url = this.baseUrl + 'v1/citas/cita/store_cita_adicional';

    return this.httpClient.post<ResponseInteface<number>>( url, datos,
      {
        context: new HttpContext().set(MOSTRAR_LOADING,mostrar_loading )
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
