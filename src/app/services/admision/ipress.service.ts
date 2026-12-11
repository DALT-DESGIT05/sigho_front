import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { Ipress } from '../../interfaces/citas/ipres_reserva.interface';


@Injectable({
  providedIn: 'root'
})
export class IpressService {

  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  list_publicacion(mostrar_loading = false) {

    const url = this.baseUrl +'v1/admision/ipress/list_publicacion';

    return this.httpClient.get<ResponseInteface<Ipress[]>>(url, {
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

  list_actmed(mostrar_loading = false) {

    const url = this.baseUrl + 'v1/admision/ipress/list_actmed';

    return this.httpClient.get<ResponseInteface<Ipress[]>>(url, {context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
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
