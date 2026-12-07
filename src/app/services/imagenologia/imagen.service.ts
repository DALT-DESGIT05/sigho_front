import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  ApoyoDiagnosticoContexto,
  GuardarApoyoImagenRequest,
  ServicioImagen,
} from '../../interfaces/imagenologia/imagen.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class ImagenService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  obtener_apoyos_diagnosticos(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ApoyoDiagnosticoContexto>> {
    return this.httpClient
      .get<ResponseInteface<ApoyoDiagnosticoContexto>>(
        `${this.baseUrl}v1/emergencia/orden_medica/index`,
        {
          params: { atencion_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  buscar_servicios_imagen(
    termino: string,
    area_codigo?: string,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ServicioImagen[]>> {
    let params = new HttpParams().set('termino', termino);
    if (area_codigo) {
      params = params.set('area_codigo', area_codigo);
    }

    return this.httpClient
      .get<ResponseInteface<ServicioImagen[]>>(
        `${this.baseUrl}v1/imagenologia/imagen/buscar_servicios`,
        {
          params,
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar_apoyo_imagen(
    request: GuardarApoyoImagenRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<ApoyoDiagnosticoContexto>> {
    return this.httpClient
      .post<ResponseInteface<ApoyoDiagnosticoContexto>>(
        `${this.baseUrl}v1/imagenologia/imagen/store`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_reporte_pdf(atencion_id: number, imagen_id?: number | null, mostrar_loading = true): Observable<Blob> {
    const params: Record<string, string | number> = { atencion_id };
    if (imagen_id !== null && imagen_id !== undefined) {
      params['imagen_id'] = imagen_id;
    }

    return this.httpClient
      .get(`${this.baseUrl}v1/emergencia/ordenes_reporte/imagen`, {
        params,
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
