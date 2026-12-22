import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../../environments/environments';
import {
  GuardarHospitalizacionRequest,
  HospitalizacionContexto,
  HospitalizacionOrdenesContexto,
  AsignarCamaHospitalizacionRequest,
  HospitalizacionAdmisionPiso,
  HospitalizacionCamaDisponible,
  HospitalizacionPaciente,
  MoverPacienteHospitalizacionRequest,
  MoverPacienteHospitalizacionResponse,
} from '../../interfaces/hospitalizacion/hospitalizacion.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { procesar_error } from '../../utils/http_error.util';

@Injectable({ providedIn: 'root' })
export class HospitalizacionService {
  private readonly baseUrl = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  listar_admisiones_piso(mostrar_loading = true): Observable<ResponseInteface<{ admisiones: HospitalizacionAdmisionPiso[] }>> {
    return this.httpClient
      .get<ResponseInteface<{ admisiones: HospitalizacionAdmisionPiso[] }>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/listar_admisiones_piso`,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  listar_ordenes(mostrar_loading = true): Observable<ResponseInteface<HospitalizacionOrdenesContexto>> {
    return this.httpClient
      .get<ResponseInteface<HospitalizacionOrdenesContexto>>(
        `${this.baseUrl}v1/hospitalizacion/listar_solicitudes`,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  listar_camas_disponibles(admision_piso_id: number, mostrar_loading = true, filtrar_por_orden = true): Observable<ResponseInteface<{ camas: HospitalizacionCamaDisponible[] }>> {
    return this.httpClient
      .get<ResponseInteface<{ camas: HospitalizacionCamaDisponible[] }>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/listar_camas_disponibles`,
        { params: { admision_piso_id, filtrar_por_orden: filtrar_por_orden ? 1 : 0 }, context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  listar_pacientes_hospitalizados(mostrar_loading = true): Observable<ResponseInteface<{ pacientes: HospitalizacionPaciente[] }>> {
    return this.httpClient
      .get<ResponseInteface<{ pacientes: HospitalizacionPaciente[] }>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/listar_pacientes_hospitalizados`,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  asignar_cama(
    request: AsignarCamaHospitalizacionRequest,
    mostrar_loading = true,
  ): Observable<ResponseInteface<unknown>> {
    return this.httpClient
      .post<ResponseInteface<unknown>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/asignar_cama`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  anular_admision(admision_piso_id: number, mostrar_loading = true): Observable<ResponseInteface<unknown>> {
    return this.httpClient
      .post<ResponseInteface<unknown>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/anular_admision`,
        { admision_piso_id },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  mover_paciente(
    request: MoverPacienteHospitalizacionRequest,
    mostrar_loading = true,
  ): Observable<ResponseInteface<MoverPacienteHospitalizacionResponse>> {
    return this.httpClient
      .post<ResponseInteface<MoverPacienteHospitalizacionResponse>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/mover_paciente`,
        request,
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  obtener_hospitalizacion(
    atencion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .get<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/index`,
        {
          params: { atencion_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  guardar_hospitalizacion(
    request: GuardarHospitalizacionRequest,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .post<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/store`,
        {
           atencion_id: request.atencion_id,
           prioridad_id: request.prioridad_id,
          diagnostico_id: request.diagnostico_ids[0],
          diagnostico_ids: request.diagnostico_ids,
          motivo_id: request.motivo_id,
          observacion: request.observacion,
          ...(request.tipo_estancia_id !== null && request.tipo_estancia_id !== undefined
            ? { tipo_estancia_id: request.tipo_estancia_id }
            : {}),
          tipo_hosp: request.tipo_hosp ?? null,
          servicio_destino_id: request.servicio_destino_id ?? null,
          estado_clinico: request.estado_clinico ?? null,
          tipo_dieta_id: request.tipo_dieta_id ?? null,
          tipo_reposo: request.tipo_reposo ?? null,
          ind_aislamiento: request.ind_aislamiento ?? null,
          dias_aprox_hos: request.dias_aprox_hos ?? null,
          descripcion_motivo: request.descripcion_motivo ?? null,
        },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  emitir_hospitalizacion(
    atencion_id: number,
    mostrar_loading = true,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .post<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/emitir`,
        { atencion_id },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  eliminar_hospitalizacion(
    atencion_id: number,
    orden_hospitalizacion_id: number,
    mostrar_loading = false,
  ): Observable<ResponseInteface<HospitalizacionContexto>> {
    return this.httpClient
      .delete<ResponseInteface<HospitalizacionContexto>>(
        `${this.baseUrl}v1/hospitalizacion/hospitalizacion/destroy`,
        {
          params: { atencion_id, orden_hospitalizacion_id },
          context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
        },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_reporte_pdf(atencion_id: number, mostrar_loading = true): Observable<Blob> {
    return this.httpClient
      .get(`${this.baseUrl}v1/emergencia/ordenes_reporte/hospitalizacion`, {
        params: { atencion_id },
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_brazalete_pdf(hospitalizacion_id: number, mostrar_loading = true): Observable<Blob> {
    return this.httpClient
      .get(`${this.baseUrl}v1/hospitalizacion/brazalete`, {
        params: { hospitalizacion_id },
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  descargar_consentimiento_pdf(hospitalizacion_id: number, tipo = 'HOSPITALIZACION', otorgante = 'El propio paciente', mostrar_loading = true): Observable<Blob> {
    return this.httpClient
      .get(`${this.baseUrl}v1/hospitalizacion/consentimiento`, {
        params: { hospitalizacion_id, tipo, otorgante },
        responseType: 'blob',
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
      })
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }

  recepcionar_enfermeria(hospitalizacion_id: number, mostrar_loading = true): Observable<unknown> {
    return this.httpClient
      .post(
        `${this.baseUrl}v1/hospitalizacion/recepcionar`,
        { hospitalizacion_id },
        { context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading) },
      )
      .pipe(catchError((error: HttpErrorResponse) => procesar_error(error)));
  }
}
