import { Injectable, signal } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import {
  ContrareferenciaContexto,
  ContrareferenciaPayload,
  ContrareferenciaResponse,
} from '../../../interfaces/emergencia/contrareferencia.interface';
import { ResponseInteface } from '../../../interfaces/response.interface';
import type { ContrareferenciaService } from '../contrareferencia.service';

@Injectable({ providedIn: 'root' })
export class ContrareferenciaMockService implements ContrareferenciaService {
  private readonly contrareferencias = signal<ContrareferenciaResponse[]>([]);
  private secuenciaId = 1;

  obtener_contexto(
    id_referencia: number,
  ): Observable<ResponseInteface<ContrareferenciaContexto>> {
    const contexto: ContrareferenciaContexto = {
      id_referencia,
      nro_referencia: 'REF-2025-000123',
      fecha_referencia: '2026-05-20 12:45',
      diagnostico_referencia: 'I20.0 Angina inestable',
      ipress_origen_nombre: 'Centro de Establecimiento Las Palmas',
      medico_referencia: 'Dr. Arrieta Li Juan',
      especialidad_referencia: 'Medicina General',
      prioridad: 'BAJA',
      nro_contraref_sugerido: 'CTR-2025-000123',
      pasos_trazabilidad: [
        {
          titulo: 'Atención en IPRESS Receptora',
          fecha: '10/07/2025',
          completado: true,
          actual: false,
        },
        {
          titulo: 'Evaluación y Tratamiento',
          fecha: '10/07/2025 - 13/07/2025',
          completado: true,
          actual: false,
        },
        {
          titulo: 'Elaboración de Contrarreferencia',
          fecha: '13/07/2025',
          completado: true,
          actual: false,
        },
        {
          titulo: 'Envío a IPRESS Origen',
          fecha: '13/07/2025 14:40',
          completado: false,
          actual: true,
        },
        {
          titulo: 'Confirmación de Recepción',
          fecha: null,
          completado: false,
          actual: false,
        },
      ],
      examenes_adjuntos: [
        {
          id_ref_examen: 1,
          id_referencia,
          ref_examen: 'ECG',
          fecha: '13/06/2026',
          resul_examen: 'Cambio ST-T',
          link_archivo: 'ECG.PDF',
        },
        {
          id_ref_examen: 2,
          id_referencia,
          ref_examen: 'Hemograma',
          fecha: '13/07/2026',
          resul_examen: 'Dentro Rango',
          link_archivo: 'Laboratorio.PDF',
        },
        {
          id_ref_examen: 3,
          id_referencia,
          ref_examen: 'Troponina I',
          fecha: '13/06/2026',
          resul_examen: '0.15 mg/ml',
          link_archivo: 'Resultado.PDF',
        },
      ],
      especialidades: [
        { id: 1, nombre: 'Cardiología' },
        { id: 2, nombre: 'Medicina Interna' },
        { id: 3, nombre: 'Emergencia Adultos' },
      ],
      areas_recepcion: [
        { id: 1, nombre: 'Consultorio Externo Cardiología' },
        { id: 2, nombre: 'Medicina General' },
        { id: 3, nombre: 'Control Ambulatorio' },
      ],
      ipress_destino: [
        { id: 1, nombre: 'CESLP - Centro de Establecimiento Las Palmas' },
        { id: 2, nombre: 'HCFAP - Hospital Central FAP' },
      ],
    };

    return of(
      this.envolver_respuesta(contexto, 'Contexto de contrareferencia cargado (Mock).'),
    ).pipe(delay(250));
  }

  guardar_contrareferencia(
    payload: ContrareferenciaPayload,
  ): Observable<ResponseInteface<ContrareferenciaResponse>> {
    const nueva: ContrareferenciaResponse = {
      ...payload,
      id_contraref: this.secuenciaId++,
    };

    this.contrareferencias.update((lista) => [...lista, nueva]);

    return of(
      this.envolver_respuesta(nueva, 'Contrareferencia guardada correctamente (Mock).'),
    ).pipe(delay(400));
  }

  enviar_contrareferencia(
    id_contraref: number,
  ): Observable<ResponseInteface<ContrareferenciaResponse>> {
    let actualizada: ContrareferenciaResponse | undefined;

    this.contrareferencias.update((lista) =>
      lista.map((item) => {
        if (item.id_contraref === id_contraref) {
          actualizada = { ...item, id_estado: 2 };
          return actualizada;
        }
        return item;
      }),
    );

    const resultado: ContrareferenciaResponse = actualizada ?? {
      id_contraref,
      id_referencia: 1,
      id_estado: 2,
      id_persona_personal: 42,
      id_especialidad: 1,
      id_cie10_dx_egreso: 1,
      id_area_recepcion: 1,
      nro_contraref: 'CTR-2025-000123',
      resumen_contraref: 'Evaluación clínica completa y paciente estable.',
      observaciones: 'Requiere seguimiento ambulatorio.',
      fecha_egreso: new Date().toISOString().slice(0, 10),
    };

    return of(
      this.envolver_respuesta(resultado, 'Contrareferencia enviada a IPRESS origen (Mock).'),
    ).pipe(delay(400));
  }

  private envolver_respuesta<T>(data: T, message: string): ResponseInteface<T> {
    return {
      status: true,
      code: 200,
      errors: [],
      data,
      message,
      identifier: 'MOCK',
      last_activity: new Date().toISOString(),
    };
  }
}
