import { Injectable, signal } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import {
  ReferenciaContexto,
  ReferenciaPayload,
  ReferenciaResponse,
} from '../../../interfaces/emergencia/referencia.interface';
import { ResponseInteface } from '../../../interfaces/response.interface';
import type { ReferenciaService } from '../referencia.service';

@Injectable({ providedIn: 'root' })
export class ReferenciaMockService implements ReferenciaService {
  private readonly referencias = signal<ReferenciaResponse[]>([]);
  private secuenciaId = 1;

  obtener_contexto(atencion_id: number): Observable<ResponseInteface<ReferenciaContexto>> {
    const contexto: ReferenciaContexto = {
      id_aten: atencion_id,
      paciente: {
        nombre_completo: 'COR FAP (r) Pajares Linares José - Titular',
        hc: '95322',
        sexo: 'M',
        edad: 45,
        afiliacion: 'FAP',
        celular: '967845324',
        plan_salud: 'Plan Complementario de Salud',
        es_discapacitado: true,
      },
      ipress_origen: {
        cod_ipress: 1,
        nombre: 'CESLP - Centro de Establecimiento Las Palmas',
      },
      medico_responsable: {
        id_persona_personal: 42,
        nombre_completo: 'Dr. Arrieta Li Juan',
        cmp: '608045',
        especialidad: 'Cardiología',
      },
      signos_vitales: {
        ta: '140/90',
        fc: '98',
        fr: '20',
        temp: '36.8',
      },
      nro_referencia_sugerido: 'REF-2025-000123',
      tipos_transporte: [
        { id_tipo_tte: 1, cod_tte: 'AMB', nom_tte: 'Ambulancia Tipo I', activo: true },
        { id_tipo_tte: 2, cod_tte: 'AM2', nom_tte: 'Ambulancia Tipo II (UCI)', activo: true },
        { id_tipo_tte: 3, cod_tte: 'TER', nom_tte: 'Transporte Terrestre Propio', activo: true },
        { id_tipo_tte: 4, cod_tte: 'AER', nom_tte: 'Evacuación Aérea FAP', activo: true },
      ],
      ipress_destinos: [
        { cod_ipress: 101, nombre: 'HCFAP - Hospital Central FAP', tipo_ipress: 'FAP' },
        { cod_ipress: 102, nombre: 'HOLAP - Hospital Las Palmas', tipo_ipress: 'FAP' },
        { cod_ipress: 201, nombre: 'Hospital Nacional Dos de Mayo', tipo_ipress: 'MINSA' },
        { cod_ipress: 301, nombre: 'Hospital Nacional Edgardo Rebagliati', tipo_ipress: 'ESSALUD' },
        { cod_ipress: 401, nombre: 'Clínica Internacional - Sede San Borja', tipo_ipress: 'PRIVADA' },
      ],
      areas_destino: [
        { id_area: 10, nombre: 'Emergencia Adultos', cod_ipress: 101 },
        { id_area: 11, nombre: 'Cardiología / UCIN', cod_ipress: 101 },
        { id_area: 12, nombre: 'Trauma Shock', cod_ipress: 102 },
        { id_area: 20, nombre: 'Emergencia General', cod_ipress: 201 },
        { id_area: 30, nombre: 'Unidad Coronaria', cod_ipress: 301 },
        { id_area: 40, nombre: 'Emergencia', cod_ipress: 401 },
      ],
    };

    return of(this.envolver_respuesta(contexto, 'Contexto de referencia cargado (Mock).')).pipe(
      delay(250),
    );
  }

  guardar_referencia(
    payload: ReferenciaPayload,
  ): Observable<ResponseInteface<ReferenciaResponse>> {
    const nuevaReferencia: ReferenciaResponse = {
      ...payload,
      id_referencia: this.secuenciaId++,
      estado_nombre: 'REGISTRADA',
    };

    this.referencias.update((lista) => [...lista, nuevaReferencia]);

    return of(
      this.envolver_respuesta(nuevaReferencia, 'Referencia guardada correctamente (Mock).'),
    ).pipe(delay(400));
  }

  enviar_referencia(id_referencia: number): Observable<ResponseInteface<ReferenciaResponse>> {
    let referenciaActualizada: ReferenciaResponse | undefined;

    this.referencias.update((lista) =>
      lista.map((item) => {
        if (item.id_referencia === id_referencia) {
          referenciaActualizada = { ...item, id_estado: 2, estado_nombre: 'ENVIADA' };
          return referenciaActualizada;
        }
        return item;
      }),
    );

    const resultado: ReferenciaResponse = referenciaActualizada ?? {
      id_referencia,
      id_aten: 1,
      cod_ipress_origen: 1,
      cod_ipress_destino: 101,
      id_persona_personal: 42,
      id_tipo_tte: 1,
      id_cie10: 1,
      id_estado: 2,
      id_area: 11,
      fecha_referencia: new Date().toISOString().slice(0, 16),
      nro_referencia: 'REF-2025-000123',
      motivo_referencia: 'Manejo especializado',
      prioridad: 'ALTA',
      resumen_caso_clinico: 'Referencia enviada',
      nombre_contacto: 'Lic. Enfermería Guardia',
      telefono_contacto: '999888777',
      examenes: [],
      estado_nombre: 'ENVIADA',
    };

    return of(
      this.envolver_respuesta(resultado, 'Referencia enviada a IPRESS destino (Mock).'),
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
