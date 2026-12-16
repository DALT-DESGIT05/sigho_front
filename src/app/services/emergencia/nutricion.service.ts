import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import { NutricionCatalogos, NutricionOrder, NutricionStoreRequest } from '../../interfaces/emergencia/nutricion.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class NutricionService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtener_catalogos(mostrar_loading = false): Observable<ResponseInteface<NutricionCatalogos>> {
    return this.httpClient
      .get<ResponseInteface<NutricionCatalogos>>(`${this.baseUrl}v1/emergencia/nutricion/catalogos`, {
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtener(atencion_id: number, mostrar_loading = false): Observable<ResponseInteface<NutricionOrder>> {
    return this.httpClient
      .get<ResponseInteface<NutricionOrder>>(`${this.baseUrl}v1/emergencia/nutricion/show`, {
        params: { atencion_id },
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar(request: NutricionStoreRequest, mostrar_loading = true): Observable<ResponseInteface<NutricionOrder>> {
    return this.httpClient
      .post<ResponseInteface<NutricionOrder>>(`${this.baseUrl}v1/emergencia/nutricion/store`, request, {
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_reporte_pdf(atencion_id: number, mostrar_loading = true): Observable<Blob> {
    return this.httpClient
      .get(`${this.baseUrl}v1/emergencia/nutricion/pdf`, {
        params: { atencion_id },
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
