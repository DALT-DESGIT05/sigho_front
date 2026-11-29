import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ContrareferenciaContexto,
  ContrareferenciaPayload,
  ContrareferenciaResponse,
} from '../../interfaces/emergencia/contrareferencia.interface';
import { ResponseInteface } from '../../interfaces/response.interface';
import { ContrareferenciaMockService } from './mocks/contrareferencia-mock.service';

@Injectable({
  providedIn: 'root',
  useClass: ContrareferenciaMockService,
})
export abstract class ContrareferenciaService {
  abstract obtener_contexto(
    id_referencia: number,
  ): Observable<ResponseInteface<ContrareferenciaContexto>>;

  abstract guardar_contrareferencia(
    payload: ContrareferenciaPayload,
  ): Observable<ResponseInteface<ContrareferenciaResponse>>;

  abstract enviar_contrareferencia(
    id_contraref: number,
  ): Observable<ResponseInteface<ContrareferenciaResponse>>;
}
