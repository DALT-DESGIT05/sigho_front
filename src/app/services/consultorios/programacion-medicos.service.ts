import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';

import { environment } from '../../../environments/environments';
import { ResponseInteface } from '../../interfaces/response.interface';
import { MOSTRAR_LOADING } from '../../interceptors/loading.interceptor';
import { StoreProgramacionMedico, ProgramacionMedicoMes,FiltrosProgramacionMedicoMes, ProgramacionMedicoInternet, FiltrosHorasProgramacionMedico, HorasProgramacionMedico, FiltrosProgramacionMedicoMesIpress, PublicacionProgramacionMedicoIpress, ProgramacionMedicoDia, } from '../../interfaces/consultorios/programacion-medicos.interface';


@Injectable({
  providedIn: 'root'
})
export class ProgramacionMedicosService {
  private readonly baseUrl: string = environment.baseUrl;
  private readonly httpClient = inject(HttpClient);

  store_prog_medico(datos: StoreProgramacionMedico, mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/store_prog_medico';

    return this.httpClient.post<ResponseInteface<unknown>>(url, datos, {
      context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading),
    }).pipe(
      map(({ message, data }) => ({ message, data })),
      catchError((error) => {
        const data_error = { data: error.error, status: error.status };
        return throwError(() => data_error);
      })
    );
  }

  list_prog_medico_by_mes(filtros: FiltrosProgramacionMedicoMes, mostrar_loading = false ) {
    const url = this.baseUrl +'v1/consultorio/programacion_medicos/list_prog_medico_by_mes';

    const params = new HttpParams()
      .set('persona', filtros.persona)
      .set('upss_especialidad', filtros.upss_especialidad)
      .set('mes', filtros.mes)
      .set('anio', filtros.anio);

    return this.httpClient.get<ResponseInteface<ProgramacionMedicoMes[]>>(
      url,
      {
        params,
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

  /** Lista las programaciones médicas por mes e IPRESS seleccionada. */
  list_prog_medico_by_mes_ipress(filtros: FiltrosProgramacionMedicoMesIpress,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/list_prog_medico_by_mes_ipress';

    const params = new HttpParams()
      .set('ipress', filtros.ipress)
      .set('persona', filtros.persona)
      .set('upss_especialidad', filtros.upss_especialidad)
      .set('mes', filtros.mes)
      .set('anio', filtros.anio);

    return this.httpClient.get<ResponseInteface<ProgramacionMedicoMes[]>>(url, {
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

  /** Obtiene las horas programadas del médico por período. */
  find_cant_horas_prog_medico_by_periodo(filtros: FiltrosHorasProgramacionMedico, mostrar_loading = false ) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/find_cant_horas_prog_medico_by_periodo';

    const params = new HttpParams()
      .set('persona', filtros.persona)
      .set('upss_especialidad', filtros.upss_especialidad)
      .set('hor_mes', filtros.hor_mes)
      .set('hor_anio', filtros.hor_anio);

    return this.httpClient.get<ResponseInteface<HorasProgramacionMedico>>(
      url,
      {
        params,
        context: new HttpContext().set(
          MOSTRAR_LOADING,
          mostrar_loading
        ),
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


  delete_prog_medico(programacion_medico: number, mostrar_loading = false) {
    const url = this.baseUrl +'v1/consultorio/programacion_medicos/delete_prog_medico';

    return this.httpClient.delete<ResponseInteface<unknown>>(url, {
      body: { programacion_medico },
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

  /** Lista las programaciones publicadas del médico para la reserva de citas. */
  list_prog_by_medico(medico: number, mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/list_prog_by_medico';

    const params = new HttpParams().set('medico', medico);

    return this.httpClient.get<ResponseInteface<ProgramacionMedicoInternet[]>>(url, {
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

  /** Publica un grupo de programaciones médicas de la IPRESS seleccionada. */
  publish_prog_medico_by_group_ipress(datos: PublicacionProgramacionMedicoIpress,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/publish_prog_medico_by_group_ipress';

    return this.httpClient.patch<ResponseInteface<unknown>>(url, datos, {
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

  /** Quita la publicación de un grupo de programaciones médicas. */
  unpublish_prog_medico_by_group_ipress(datos: PublicacionProgramacionMedicoIpress,mostrar_loading = false) {
    const url = this.baseUrl + 'v1/consultorio/programacion_medicos/unpublish_prog_medico_by_group_ipress';

    return this.httpClient.patch<ResponseInteface<unknown>>(url, datos, {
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

  list_prog_dia_by_ipress_especialidad( especialidad: number,mostrar_loading: boolean = false ) {

    const url = this.baseUrl +'v1/consultorio/programacion_medicos/list_prog_dia_by_ipress_especialidad';
    const params = new HttpParams().set('especialidad', especialidad);

    return this.httpClient.get<ResponseInteface<Array<ProgramacionMedicoDia>>>(url, {
        params,
        context: new HttpContext().set(MOSTRAR_LOADING, mostrar_loading)
      })
      .pipe(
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
