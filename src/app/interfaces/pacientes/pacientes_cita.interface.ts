/*** Datos del paciente perteneciente al grupo familiar
 * del usuario autenticado para la reserva de citas.*/
export interface PacienteCita {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  numero_documento: string;
  tipo_documento: string;
  direccion: string;
  sexo_sigla: string;
  sexo_descripcion: string;
  nsa: string;
  parentesco_codigo: string;
  parentesco_nombre: string | null;
  codigo_persona: number;
}
