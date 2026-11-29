import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ReferenciaContexto,
  ReferenciaPayload,
  ReferenciaResponse,
} from '../../interfaces/emergencia/referencia.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { ReferenciaMockService } from './mocks/referencia-mock.service';

@Injectable({
  providedIn: 'root',
  useClass: ReferenciaMockService,
})
export abstract class ReferenciaService {
  abstract obtener_contexto(atencion_id: number): Observable<ResponseInteface<ReferenciaContexto>>;

  abstract guardar_referencia(
    payload: ReferenciaPayload,
  ): Observable<ResponseInteface<ReferenciaResponse>>;

  abstract enviar_referencia(
    id_referencia: number,
  ): Observable<ResponseInteface<ReferenciaResponse>>;
}
