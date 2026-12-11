
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { Medico, MedicoInternet } from '../../interfaces/consultorios/medico.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';

@Injectable({
  providedIn: 'root'
})
export class PersonalService {
  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  find_medico_by_especialidad(especialidad: number, mostrar_loading = false) {
  const url = this.baseUrl + 'v1/personal/personal/find_medico_by_especialidad';
    return this.httpClient.get<ResponseInteface<Array<Medico>>>(url, {
      params: { especialidad },
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }

  /** Lista los médicos disponibles para la reserva de citas por internet. */
  list_medicos_by_especialidad_for_internet(especialidad: number,actividad_medica: number, ipress: number, mostrar_loading = false) {
    const url = this.baseUrl + 'v1/personal/personal/list_medicos_by_especialidad_for_internet';

    return this.httpClient.get<ResponseInteface<Array<MedicoInternet>>>(url, {
      params: { especialidad, actividad_medica, ipress },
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

  find_medico_by_especialidad_ipress(especialidad: number,ipress: number,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/personal/personal/find_medico_by_especialidad_ipress';

    return this.httpClient.get<ResponseInteface<Array<Medico>>>(url, {
      params: { especialidad, ipress },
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
