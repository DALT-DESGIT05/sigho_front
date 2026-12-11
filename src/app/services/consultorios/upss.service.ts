import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { Upss } from '../../interfaces/consultorios/upss.interface';

@Injectable({ providedIn: 'root'})
export class UpssService {

  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  list_upss_for_programing(mostrar_loading = false) {

    const url = this.baseUrl +'v1/consultorio/unidad_productora_servicios/list_upss_for_programing';

    return this.httpClient.get<ResponseInteface<Upss[]>>(url, {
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

  list_upss_by_ipress(ipress: number, mostrar_loading = false) {

    const url = this.baseUrl + 'v1/consultorio/unidad_productora_servicios/list_upss_by_ipress';
    const params = new HttpParams().set('ipress', ipress);

    return this.httpClient.get<ResponseInteface<Upss[]>>(url, {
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
