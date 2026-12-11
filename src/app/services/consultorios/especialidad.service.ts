
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { Especialidad, EspecialidadInternet, EspecialidadIntervalo } from '../../interfaces/consultorios/especialidad.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';

@Injectable({
  providedIn: 'root'
})
export class EspecialidadService {
    private readonly baseUrl: string = environment.baseUrl;
    private readonly httpClient = inject(HttpClient);

  list_especialidad_by_enfermera(ipress_unidad_productora: number,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/especialidad/list_especialidad_by_enfermera';
    const params = new HttpParams() .set('ipress_unidad_productora', ipress_unidad_productora);

    return this.httpClient.get<ResponseInteface<Array<Especialidad>>>(url, {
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


  find_interval(actividad_medica_ipress: number, especialidad: number,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/especialidad/find_interval';
    const params = new HttpParams().set('actividad_medica_ipress', actividad_medica_ipress) .set('especialidad', especialidad);

    return this.httpClient.get<ResponseInteface<EspecialidadIntervalo>>(url, {
      params,
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }

  /** Lista las especialidades disponibles para la reserva de citas por internet. */
  list_especialidad_for_internet( persona: number,actividad_medica: number,ipress: number, mostrar_loading = false ) {
    const url = this.baseUrl + 'v1/consultorio/especialidad/list_especialidad_for_internet';

    const params = new HttpParams()
      .set('persona', persona)
      .set('actividad_medica', actividad_medica)
      .set('ipress', ipress);

    return this.httpClient.get<ResponseInteface<Array<EspecialidadInternet>>>(url, {
      params,
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }

  list_especialidad_by_ipress_upss(ipress: number,ipress_unidad_productora: number,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/especialidad/list_especialidad_by_ipress_upss';
    const params = new HttpParams().set('ipress', ipress).set('ipress_unidad_productora', ipress_unidad_productora);

    return this.httpClient.get<ResponseInteface<Array<Especialidad>>>(url, {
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

}
