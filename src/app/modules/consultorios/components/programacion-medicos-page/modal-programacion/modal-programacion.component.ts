
import { Component, inject, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ModalComponent } from '../../../../../components/modal/modal.component';
import { SelectComponent, SelectOption } from '../../../../../components/select/select.component';
import { InputDateComponent } from '../../../../../components/input-date/input-date.component';
import { InputTextComponent } from '../../../../../components/input-text/input-text.component';
import { LabelComponent } from '../../../../../components/label/label.component';
import { ButtonComponent } from '../../../../../components/button/button.component';
import { AlertDialogComponent } from '../../../../../components/alert-dialog/alert-dialog.component';

import { TurnoService } from '../../../../../services/consultorios/turno.service';
import { Turno } from '../../../../../interfaces/consultorios/turno.interface';
import { ActividadMedicaService } from '../../../../../services/consultorios/actividad-medica.service';
import { firstValueFrom } from 'rxjs';

import { StoreProgramacionMedico,DatosModalProgramacion } from '../../../../../interfaces/consultorios/programacion-medicos.interface';
import { ProgramacionMedicosService } from '../../../../../services/consultorios/programacion-medicos.service';
import { IpressService } from '../../../../../services/admision/ipress.service';
import { Ipress } from '../../../../../interfaces/citas/ipres_reserva.interface';
import { ActividadMedicaProgramacion } from '../../../../../interfaces/consultorios/actividad-medica.interface';



@Component({
  selector: 'app-modal-programacion',
  standalone: true,
  imports:[
            ReactiveFormsModule,ModalComponent, SelectComponent, InputDateComponent, InputTextComponent, LabelComponent,ButtonComponent,AlertDialogComponent
          ],
  templateUrl: './modal-programacion.component.html',
  styleUrl: './modal-programacion.component.scss'
})
export class ModalProgramacionComponent {

  private readonly fb = inject(FormBuilder);
  private readonly turnoService = inject(TurnoService);

  readonly modalProgramacion = viewChild<ModalComponent>('modalProgramacion');
  readonly alertaProgramacion = viewChild<AlertDialogComponent>('alertaProgramacion');
  readonly datosProgramacion = signal<DatosModalProgramacion | null>(null);
  readonly turnos = signal<SelectOption[]>([]);
  readonly dataTurnos = signal<Turno[]>([]);
  readonly cargandoTurnos = signal(false);
  private readonly actividadMedicaService = inject(ActividadMedicaService);
  readonly actividadesMedicas = signal<SelectOption[]>([]);
  readonly cargandoActividadesMedicas = signal(false);
  readonly actividadesMedicasData = signal<ActividadMedicaProgramacion[]>([]);
  private readonly programacionMedicosService =inject(ProgramacionMedicosService);
  readonly guardandoProgramacion = signal(false);
  readonly programacionRegistrada = output<void>();
  readonly fechaMinimaInicio = signal('');
  readonly fechaMinimaTermino = signal('');
  readonly fechaMaximaTermino = signal('');
  readonly intervaloAtencion = signal<number | null>(null);
  readonly horaMinimaTurno = signal('');
  readonly horaMaximaTurno = signal('');
  private readonly ipressService = inject(IpressService);
  readonly ipressData = signal<Ipress[]>([]);
  readonly ipressOpciones = signal<SelectOption[]>([]);
  readonly cargandoIpress = signal(false);



  readonly registroForm = this.fb.group({
    ipress_programacion: [null as number | null, Validators.required],
    fecha_inicio: ['', Validators.required],
    fecha_termino: ['', Validators.required],
    actividad_medica: [null as number | null, Validators.required],
    turno: [null as number | null, Validators.required],
    hora_inicio: ['', Validators.required],
    hora_termino: ['', Validators.required],
    cupos: [0]
  });



  constructor() {
    this.registroForm.controls.turno.valueChanges.subscribe(
      codigo_turno => this.actualizarHorarioPorTurno(codigo_turno)
    );


    this.registroForm.controls.hora_inicio.valueChanges.subscribe(
      () => this.calcularCupos()
    );

    this.registroForm.controls.hora_termino.valueChanges.subscribe(
      () => this.calcularCupos()
    );
    this.registroForm.controls.actividad_medica.valueChanges.subscribe(
      codigo_actividad => this.cambiarActividadMedica(codigo_actividad)
    );
    this.registroForm.controls.fecha_inicio.valueChanges.subscribe(fechaInicio => {
      const controlFechaTermino = this.registroForm.controls.fecha_termino;

      if (!fechaInicio) {
        this.fechaMinimaTermino.set('');
        this.fechaMaximaTermino.set('');
        controlFechaTermino.setValue('');
        return;
      }

      const [anio, mes] = fechaInicio.split('-').map(Number);
      const ultimoDia = new Date(anio, mes, 0).getDate();
      const fechaTermino = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
      this.fechaMinimaTermino.set(fechaInicio);
      this.fechaMaximaTermino.set(fechaTermino);
      controlFechaTermino.setValue(fechaTermino);
    });
  }

  abrir(datos: DatosModalProgramacion): void {
    this.intervaloAtencion.set(null);
    this.datosProgramacion.set(datos);
    this.horaMinimaTurno.set('');
    this.horaMaximaTurno.set('');

    // Fecha actual en formato YYYY-MM-DD
    const hoy = new Date();
    const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    this.fechaMinimaInicio.set(fechaHoy);

    // No permitir fechas anteriores a hoy
    const fechaInicio =datos.fecha_inicio >= fechaHoy ? datos.fecha_inicio : fechaHoy;
    const [anio, mes] = fechaInicio.split('-').map(Number);
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const fechaTermino = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;

    this.fechaMinimaTermino.set(fechaInicio);
    this.fechaMaximaTermino.set(fechaTermino);
    this.registroForm.reset({
      ipress_programacion: null,
      fecha_inicio: fechaInicio,
      fecha_termino: fechaTermino,
      actividad_medica: null,
      turno: null,
      hora_inicio: '',
      hora_termino: '',
      cupos: 0
    }, { emitEvent: false });

    this.modalProgramacion()?.open();
    this.cargarIpress();
    this.cargarTurnos();
    this.cargarActividadesMedicas();

  }

  cerrarModalProgramacion(): void {
    this.modalProgramacion()?.close();
  }

  obtenerNombreEspecialidad(): string {
    return this.datosProgramacion()?.nombre_especialidad ?? '';
  }

  obtenerNombreMedico(): string {
    return this.datosProgramacion()?.nombre_medico ?? '';
  }

  cargarTurnos(): void {
    this.cargandoTurnos.set(true);

    this.turnoService.list_turnos(true).subscribe({
      next: ({ data }) => {
        this.dataTurnos.set(data);

        this.turnos.set(
          data.map(turno => {
            const label = turno.nombre_turno
              // Eliminar códigos numéricos: 03 -, 11 -, 03/11 -
              .replace(/^\s*\d+(?:\s*\/\s*\d+)?\s*-\s*/i, '')

              // Eliminar códigos alfabéticos: Ret_d -, Ret_n -, Vac -
              .replace(/^\s*[a-z]+(?:_[a-z]+)*\s*-\s*/i, '')

              // Eliminar "Turno" únicamente en mañana y tarde
              .replace(/^Turno\s+(?=Mañana|Tarde\b)/i, '')

              // Eliminar (M/T)
              .replace(/\s*\(m\/t\)/gi, '')

              // Formatear duración: (12h) -> (12 h)
              .replace(/\(\s*(\d+)\s*h\s*\)/gi, '($1 h)')

              // Simplificar descanso
              .replace(/Libre\s*\/\s*descanso\s*post[\s-]*guardia/i, 'Descanso postguardia')

              // Normalizar espacios
              .replace(/\s+/g, ' ')
              .trim()
              .toLocaleLowerCase('es-PE')
              .replace(/^./, letra => letra.toLocaleUpperCase('es-PE'));

            return {
              value: turno.codigo_turno,
              label
            };
          })
        );

        this.cargandoTurnos.set(false);
      },
      error: (error) => {
        console.error('Error al cargar turnos:', error);
        this.dataTurnos.set([]);
        this.turnos.set([]);
        this.cargandoTurnos.set(false);
      }
    });
  }

  private actualizarHorarioPorTurno(codigo_turno: number | null): void {
    const turno = this.dataTurnos().find(item => item.codigo_turno === codigo_turno);
    const horaInicio = turno?.hora_inicio?.slice(0, 5) ?? '';
    const horaTermino = turno?.hora_fin?.slice(0, 5) ?? '';
    this.horaMinimaTurno.set(horaInicio);
    this.horaMaximaTurno.set(horaTermino);
    this.registroForm.patchValue({ hora_inicio: horaInicio, hora_termino: horaTermino});
  }

  obtenerErrorHorario(): string | null {

    const { hora_inicio, hora_termino } = this.registroForm.getRawValue();

    const horaMinima = this.horaMinimaTurno();
    const horaMaxima = this.horaMaximaTurno();

    if (!hora_inicio || !hora_termino || !horaMinima || !horaMaxima) {
      return null;
    }

    if (hora_inicio < horaMinima || hora_inicio > horaMaxima) {
      return 'La hora de inicio está fuera del rango del turno seleccionado.';
    }

    if (hora_termino < horaMinima || hora_termino > horaMaxima) {
      return 'La hora de término está fuera del rango del turno seleccionado.';
    }

    if (hora_inicio >= hora_termino) {
      return 'La hora de inicio debe ser menor que la hora de término.';
    }

    return null;
  }

  private calcularCupos(): void {

    const { hora_inicio, hora_termino } = this.registroForm.getRawValue();
    const duracion = this.intervaloAtencion() ?? 0;
    const horaMinima = this.horaMinimaTurno();
    const horaMaxima = this.horaMaximaTurno();

    // Validar intervalo y horarios
    if (!duracion ||!hora_inicio || !hora_termino ||!horaMinima ||!horaMaxima ||
      this.obtenerErrorHorario()) {
      this.registroForm.controls.cupos.setValue(0, { emitEvent: false});
      return;
    }

    const convertirMinutos = (hora: string): number => {
      const [horas, minutos] = hora.split(':').map(Number);
      return horas * 60 + minutos;
    };

    const minutosDisponibles =convertirMinutos(hora_termino) - convertirMinutos(hora_inicio);
    const cupos = Math.floor(minutosDisponibles / duracion);
    this.registroForm.controls.cupos.setValue(cupos, {emitEvent: false});
  }

  puedeGuardarProgramacion(): boolean {

    const datos = this.registroForm.getRawValue();

    if (this.guardandoProgramacion()) return false;
    if (this.registroForm.invalid) return false;
    if (!datos.fecha_inicio || !datos.fecha_termino) return false;
    if (datos.fecha_inicio < this.fechaMinimaInicio()) return false;
    if (datos.fecha_inicio > datos.fecha_termino) return false;
    if (!datos.hora_inicio || !datos.hora_termino) return false;
    if (!this.horaMinimaTurno() || !this.horaMaximaTurno()) return false;

    // Validar horario del turno
    if (this.obtenerErrorHorario()) return false;

    // Validar que la actividad exista en el catálogo
    const actividad = this.actividadesMedicasData().find(item => item.codigo_actividad_medica_especialidad === datos.actividad_medica);

    if (!actividad) return false;

    // Validar cupos únicamente cuando exista intervalo
    if (actividad.intervalo > 0) {
      return (datos.cupos ?? 0) > 0;
    }

    // Las actividades sin intervalo no requieren cupos
    return true;
  }

  async guardarProgramacion(): Promise<void> {

    // Evitar solicitudes duplicadas
    if (this.guardandoProgramacion()) return;

    // Validar formulario
    if (!this.puedeGuardarProgramacion()) { this.registroForm.markAllAsTouched();
      return;
    }

    const datos = this.registroForm.getRawValue();
    const seleccion = this.datosProgramacion();

    if (!seleccion ||datos.actividad_medica == null ||datos.turno == null ||datos.ipress_programacion == null) {
      return;
    }

    // Preparar los datos para Laravel
    const payload: StoreProgramacionMedico = {
      persona: seleccion.codigo_medico,
      fecha_inicio: datos.fecha_inicio ?? '',
      fecha_fin: datos.fecha_termino ?? '',
      turno: datos.turno,
      actividad_medica_especialidad: datos.actividad_medica,
      hora_inicio: datos.hora_inicio ?? '',
      hora_fin: datos.hora_termino ?? '',
      ipress_programacion: datos.ipress_programacion
    };

    // Iniciar guardado
    this.guardandoProgramacion.set(true);

    try {

      const { message } = await firstValueFrom(this.programacionMedicosService.store_prog_medico(payload, true)
      );

      // Cerrar cuando Laravel confirme el registro
      this.cerrarModalProgramacion();

      // Notificar al padre para actualizar la tabla
      this.programacionRegistrada.emit();

      await this.alertaProgramacion()?.open({
        tipo: 'success',
        diseno: 'centrado',
        titulo: 'Programación registrada',
        mensaje: message || 'La programación médica se registró correctamente.',
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_aceptacion'
      });

    } catch (error: any) {

      console.error('Error al registrar programación médica:', error);

      const errores = error?.data?.errors;
      const errorValidacion = errores ? Object.values(errores).flat().find( mensaje => typeof mensaje === 'string') : null;
      const mensajeBackend = error?.data?.message;
      const mensaje =typeof errorValidacion === 'string'
          ? errorValidacion
          : typeof mensajeBackend === 'string' && error?.status < 500
            ? mensajeBackend
            : 'No se pudo registrar la programación médica. Intente nuevamente.';

      await this.alertaProgramacion()?.open({
        tipo: 'error',
        diseno: 'centrado',
        titulo: 'Error al registrar',
        mensaje,
        texto_confirmar: 'Aceptar',
        cerrar_fuera: false,
        cerrar_escape: false,
        imagen: 'icono_de_no_aceptacion'
      });

    } finally {

      this.guardandoProgramacion.set(false);

    }
  }

  cargarActividadesMedicas(): void {

    const codigo_upss_especialidad =this.datosProgramacion()?.codigo_upss_especialidad;
    this.actividadesMedicasData.set([]);
    this.actividadesMedicas.set([]);
    this.cargandoActividadesMedicas.set(false);

    if (codigo_upss_especialidad == null) return;

    this.cargandoActividadesMedicas.set(true);
    this.actividadMedicaService.list_actmed_for_programing(codigo_upss_especialidad, true)
      .subscribe({

        next: ({ data }) => {

          this.actividadesMedicasData.set(data);
          this.actividadesMedicas.set(
            data.map(actividad => ({
              value: actividad.codigo_actividad_medica_especialidad,
              label: actividad.nombre_actividad_medica
            }))
          );

          this.cargandoActividadesMedicas.set(false);
        },

        error: (error) => {

          console.error('Error al cargar actividades médicas:', error);

          this.actividadesMedicasData.set([]);
          this.actividadesMedicas.set([]);
          this.cargandoActividadesMedicas.set(false);
        }
    });
  }


  private cambiarActividadMedica(codigo_actividad: number | null): void {

    this.intervaloAtencion.set(null);
    this.registroForm.controls.cupos.setValue(0, { emitEvent: false });

    if (codigo_actividad == null) return;

    const actividad = this.actividadesMedicasData().find(item => item.codigo_actividad_medica_especialidad === codigo_actividad);

    if (!actividad) return;

    this.intervaloAtencion.set(actividad.intervalo > 0 ? actividad.intervalo : null);
    this.calcularCupos();
  }

  cargarIpress(): void {
    this.ipressData.set([]);
    this.ipressOpciones.set([]);
    this.cargandoIpress.set(true);

    this.ipressService.list_publicacion(true).subscribe({
      next: ({ data }) => {

        this.ipressData.set(data);

        this.ipressOpciones.set(
          data.map(ipress => ({
            value: ipress.codigo_ipress,
            label: ipress.nombre
          }))
        );

        // Seleccionar Hospital Central FAP por defecto
        const ipressPredeterminada = data.find(ipress => ipress.codigo_ipress === 721 );
        this.registroForm.controls.ipress_programacion.setValue(ipressPredeterminada?.codigo_ipress ?? null);
        this.cargandoIpress.set(false);
      },

      error: (error) => {
        console.error('Error al cargar IPRESS:', error);

        this.ipressData.set([]);
        this.ipressOpciones.set([]);
        this.cargandoIpress.set(false);
      }
    });
  }

}
