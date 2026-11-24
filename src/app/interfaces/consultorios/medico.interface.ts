export interface Medico {
  codigo_persona: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  sexo_sigla: string;
  prefijo: string | null;
}

/** Médicos disponibles para la reserva de citas por internet. */
export interface MedicoInternet {
  codigo_persona: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  numero_documento: string;
  tipo_documento: string;
  sexo: string;
}
