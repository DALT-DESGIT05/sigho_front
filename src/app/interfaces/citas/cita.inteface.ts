/** Datos requeridos para registrar una cita por internet. */
export interface StoreCita {
  persona: number;
  programacion_personal: number;
  hora_cita: string;
}

/** Datos de una cita del historial del grupo familiar. */
export interface HistorialCita {
  cita: number;
  programacion_personal: number;
  persona: number;
  fecha: string;
  ipress: string | null;
  paciente: string;
  especialidad: string | null;
  medico: string;
  actividad: string | null;
  hora: string | null;
  situacion_id: number | null;
  situacion: string | null;
  puede_anular: boolean;
}
