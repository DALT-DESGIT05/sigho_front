import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { ActividadMedica,ActividadMedicaInternet} from '../../interfaces/consultorios/actividad-medica.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';

@Injectable({providedIn: 'root'})

export class ActividadMedicaService {
  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  // Listar actividades médicas por IPRESS
  list_actmed_by_ipress(mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/actividad_medica/list_actmed_by_ipress';

    return this.httpClient.get<ResponseInteface<Array<ActividadMedica>>>(url, {
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }

  // Listar actividades médicas disponibles para internet
  list_actmed_for_internet(mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/actividad_medica/list_actmed_for_internet';

    return this.httpClient.get<ResponseInteface<Array<ActividadMedicaInternet>>>(url, {
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }
}
