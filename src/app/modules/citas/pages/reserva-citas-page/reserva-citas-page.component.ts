import { ImagenPipe } from '../../../../pipes/imagen.pipe';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { TabItem, TabsComponent } from '../../../../components/tabs/tabs.component';
import { AlertComponent } from '../../../../components/alert/alert.component';
import { LabelComponent } from '../../../../components/label/label.component';
import { AfiliadoReserva } from '../../../../interfaces/citas/afiliado.interface';
import { CardPersonaComponent } from '../../../../components/card-persona/card-persona.component';
import { CardComponent } from '../../../../components/card/card.component';
import { CardIpressComponent } from '../../../../components/card-ipress/card-ipress.component';
import { BreadcrumbComponent,BreadcrumbItem } from '../../../../components/breadcrumb/breadcrumb.component';
import { InputFilterComponent } from '../../../../components/input-filter/input-filter.component';
import { CardGeneralComponent } from '../../../../components/card-general/card-general.component';
import { CardResumenItemComponent } from '../../../../components/card-resumen-item/card-resumen-item.component';
import { CalendarioComponent } from '../../../../components/calendario/calendario.component';
import { EventClickArg, EventInput } from '@fullcalendar/core';
import { ModalHorariosReservaComponent } from '../../components/reserva-citas-page/modal-horarios-reserva-citas/modal-horarios-reserva.component';
import { ModalComponent } from '../../../../components/modal/modal.component';
import { Horario_grid_item } from '../../../../interfaces/citas/horario-grid.interface';
import { AlertDialogComponent } from '../../../../components/alert-dialog/alert-dialog.component';
import { ComprobanteCitasComponent } from '../../components/reserva-citas-page/comprobante_citas/comprobante_citas.component';
import { Router } from '@angular/router';

@Component({
  imports:[ImagenPipe, TabsComponent, AlertComponent,LabelComponent,CardPersonaComponent,CardComponent,CardIpressComponent,BreadcrumbComponent,InputFilterComponent,
            CardGeneralComponent,CardResumenItemComponent,CalendarioComponent,ModalHorariosReservaComponent,AlertDialogComponent,ComprobanteCitasComponent
          ],
  selector: 'app-reserva-citas-page',
  styleUrl: './reserva-citas-page.component.scss',
  templateUrl: './reserva-citas-page.component.html',
})
export class ReservaCitasPageComponent {

  readonly horariosProgramacion = signal<Horario_grid_item[]>([]);
  readonly alertDialog = viewChild(AlertDialogComponent);
  readonly comprobantePdf = signal<Blob | null>(null);
  private readonly router = inject(Router);

  private readonly horariosPrueba: Horario_grid_item[] =
  Array.from({ length: 30 }, (_, index) => {
    const minutosTotales = 8 * 60 + index * 15;
    const horas = Math.floor(minutosTotales / 60);
    const minutos = minutosTotales % 60;
    const hora = `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;

    return { hora, disponible: index % 3 !== 0};
  });



  readonly afiliados = signal<AfiliadoReserva[]>([

    {
      codigo: 'AF001',
      nombreCompleto: 'AFILIADO DE PRUEBA UNO',
      dni: '00000001',
      fotoUrl: null,
    },
    {
      codigo: 'AF002',
      nombreCompleto: 'AFILIADO DE PRUEBA DOS',
      dni: '00000002',
      fotoUrl: null,
    },
  ]);

  // datos falsos
  readonly eventosDisponibilidad: EventInput[] = [
    {
      title: 'Mañana',
      start: '2026-11-20',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--disponible'],
      extendedProps: {
        turno: 'MANANA',
        disponible: true
      }
    },
    {
      title: 'Tarde',
      start: '2026-11-20',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--agotado'],
      extendedProps: {
        turno: 'TARDE',
        disponible: false
      }
    },
    {
      title: 'Mañana',
      start: '2026-11-20',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--disponible'],
      extendedProps: {
        turno: 'MANANA',
        disponible: true
      }
    },
    {
      title: 'Noche',
      start: '2026-11-20',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--agotado'],
      extendedProps: {
        turno: 'NOCHE',
        disponible: false
      }
    },
    {
      title: 'Mañana',
      start: '2026-11-23',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--disponible'],
      extendedProps: {
        turno: 'MANANA',
        disponible: true
      }
    },
    {
      title: 'Tarde',
      start: '2026-11-24',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--agotado'],
      extendedProps: {
        turno: 'TARDE',
        disponible: false
      }
    },
    {
      title: 'Mañana',
      start: '2026-11-25',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--disponible'],
      extendedProps: {
        turno: 'MANANA',
        disponible: true
      }
    },
    {
      title: 'Tarde',
      start: '2026-11-25',
      allDay: true,
      classNames: ['reserva-turno', 'reserva-turno--disponible'],
      extendedProps: {
        turno: 'TARDE',
        disponible: true
      }
    }
  ];




  readonly ipress = signal([
    {
      codigo: 'LP',
      nombre: 'HOSPITAL LAS PALMAS',
      imagen: 'hospital_las_palmas',
    },
    {
      codigo: 'HC',
      nombre: 'HOSPITAL CENTRAL FAP',
      imagen: 'hospital_central_fap',
    },
    {
      codigo: 'SG',
      nombre: 'SAN GABINO',
      imagen: 'san_gabino',
    },
  ]);



  readonly medicos = signal([
    {
      codigo: 'MED001',
      nombreCompleto: 'MÉDICO DE PRUEBA UNO',
      cmp: '00001',
      especialidad: 'TRAUMATOLOGÍA GENERAL',
      fotoUrl: null as string | null
    },
    {
      codigo: 'MED002',
      nombreCompleto: 'MÉDICO DE PRUEBA DOS',
      cmp: '00002',
      especialidad: 'TRAUMATOLOGÍA GENERAL',
      fotoUrl: null as string | null
    },
    {
      codigo: 'MED003',
      nombreCompleto: 'MÉDICO DE PRUEBA TRES',
      cmp: '00003',
      especialidad: 'TRAUMATOLOGÍA INFATIL',
      fotoUrl: null as string | null
    },
    {
      codigo: 'MED004',
      nombreCompleto: 'MÉDICO DE PRUEBA CUATRO',
      cmp: '00004',
      especialidad: 'TRAUMATOLOGÍA GENERAL',
      fotoUrl: null as string | null
    }
  ]);
  readonly ipressSeleccionada = signal<{codigo: string; nombre: string;imagen: string;} | null>(null);
  readonly medicoSeleccionado = signal<{ codigo: string; nombreCompleto: string; cmp: string; fotoUrl: string | null } | null>(null);

  readonly pasoActual = signal(1);
  readonly afiliadoSeleccionado = signal<AfiliadoReserva | null>(null);
  readonly busquedaEspecialidad = signal('');
  readonly especialidadSeleccionada = signal<{codigo: string; nombre: string;imagen: string; } | null>(null);
  readonly modalHorarios = viewChild(ModalHorariosReservaComponent);
  readonly programacionSeleccionada = signal<{fecha: string; turno: string; disponible: boolean;} | null>(null);

  readonly pasoHabilitado = signal(1);

  seleccionarMedico(medico: {codigo: string; nombreCompleto: string;cmp: string; fotoUrl: string | null;especialidad: string | null;}): void {
    this.medicoSeleccionado.set(medico);
    this.avanzarPaso();
  }

  seleccionarIpress(sede: {codigo: string;nombre: string;imagen: string;}): void {
    this.ipressSeleccionada.set(sede);
    this.avanzarPaso();
  }




  readonly pasos = computed<TabItem[]>(() => {
    const habilitado = this.pasoHabilitado();

    return [
      { id: '1', label: 'Afiliado' },
      { id: '2', label: 'Tipo de atención' },
      { id: '3', label: 'IPRESS' },
      { id: '4', label: 'Especialidad' },
      { id: '5', label: 'Médico' },
      { id: '6', label: 'Fecha' },
      { id: '7', label: 'Impresión' },
    ].map((paso, index) => ({...paso,disabled: index + 1 > habilitado,}));
  });


  readonly pasosCompletados = computed(() =>
    Array.from({ length: this.pasoActual() - 1 },(_, index) => String(index + 1))
  );


  seleccionarPaso(id: string): void {
    const paso = Number(id);

    if (
      !Number.isInteger(paso) || paso < 1 ||paso > this.pasoHabilitado()
    ) {
      return;
    }

    this.pasoActual.set(paso);
  }


  avanzarPaso(): void {
    const siguiente = this.pasoActual() + 1;

    if (siguiente > 7) {
      return;
    }

    this.pasoHabilitado.update(actual =>Math.max(actual, siguiente)
    );

    this.pasoActual.set(siguiente);
  }


  seleccionarAfiliado(afiliado: AfiliadoReserva): void {
    this.afiliadoSeleccionado.set(afiliado);
    this.avanzarPaso();
  }

  readonly tipoAtencionSeleccionado =
  signal<'PRESENCIAL' | 'VIRTUAL' | null>(null);

  seleccionarTipoAtencion(tipo: 'PRESENCIAL' | 'VIRTUAL'): void {
    this.tipoAtencionSeleccionado.set(tipo);
    this.avanzarPaso();
  }

  readonly resumenSelecciones = computed<BreadcrumbItem[]>(() => {
    const paso = this.pasoActual();
    const items: BreadcrumbItem[] = [];
    const afiliado = this.afiliadoSeleccionado();
    const tipo = this.tipoAtencionSeleccionado();
    const sede = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();

    if (paso >= 2 && afiliado) {
      items.push({label: `AFILIADO: ${afiliado.nombreCompleto}`});
    }

    if (paso >= 3 && tipo) {
      items.push({label: `TIPO DE ATENCIÓN: ${tipo === 'PRESENCIAL'? 'CONSULTA PRESENCIAL': 'CONSULTA VIRTUAL'}`
      });
    }

    if (paso >= 4 && sede) {
      items.push({label: `IPRESS: ${sede.nombre}`
      });
    }
    if (paso >= 5 && especialidad) {
      items.push({label: `ESPECIALIDAD: ${especialidad.nombre}`
      });
    }



    return items;
  });

  readonly especialidades = signal([
    { codigo: '002', nombre: 'CARDIOLOGÍA', imagen: 'cardiologia' },
    { codigo: '003', nombre: 'CIRUGÍA GENERAL', imagen: 'cirugia_general' },
    { codigo: '004', nombre: 'CIRUGÍA PLÁSTICA', imagen: 'cirugia_plastica' },
    { codigo: '005', nombre: 'UROLOGÍA', imagen: 'urologia' },
    { codigo: '006', nombre: 'OTORRINOLARINGOLOGÍA', imagen: 'otorrinolaringologia' },
    { codigo: '008', nombre: 'OFTALMOLOGÍA', imagen: 'oftalmologia' },
    { codigo: '009', nombre: 'GASTROENTEROLOGÍA', imagen: 'gastroenterologia' },
    { codigo: '011', nombre: 'MEDICINA INTERNA', imagen: 'medicina_interna' },
    { codigo: '012', nombre: 'PSICOLOGÍA', imagen: 'psicologia' },
    { codigo: '013', nombre: 'PSIQUIATRÍA', imagen: 'psiquiatria' },
    { codigo: '014', nombre: 'NEUMOLOGÍA', imagen: 'neumologia' },
    { codigo: '015', nombre: 'NEUROLOGÍA', imagen: 'neurologia' },
    { codigo: '016', nombre: 'CIRUGÍA TÓRAX Y CARDIOVASCULAR', imagen: 'cirugia_torax_y_cardiovascular' },
    { codigo: '017', nombre: 'DERMATOLOGÍA', imagen: 'dermatologia' },
    { codigo: '018', nombre: 'MEDICINA FÍSICA Y REHABILITACIÓN', imagen: 'medicina_fisica_y_rehabilitacion' },
    { codigo: '020', nombre: 'REUMATOLOGÍA', imagen: 'reumatologia' },
    { codigo: '021', nombre: 'TRAUMATOLOGÍA', imagen: 'traumatologia' },
    { codigo: '022', nombre: 'NEFROLOGÍA', imagen: 'nefrologia' },
    { codigo: '024', nombre: 'ENDOCRINOLOGÍA', imagen: 'endocrinologia' },
    { codigo: '046', nombre: 'ONCOLOGÍA', imagen: 'oncologia' },
    { codigo: '048', nombre: 'HEMATOLOGÍA', imagen: 'hematologia' },
    { codigo: '079', nombre: 'LABORATORIO', imagen: 'laboratorio' },
    { codigo: '083', nombre: 'INFECTOLOGÍA', imagen: 'infectologia' }
  ]);


  readonly especialidadesFiltradas = computed(() => {
    const busqueda = this.busquedaEspecialidad().trim() .toLocaleLowerCase('es');

    if (!busqueda) {
      return this.especialidades();
    }

    return this.especialidades().filter(especialidad =>especialidad.nombre.toLocaleLowerCase('es').includes(busqueda));
  });



  seleccionarEspecialidad(especialidad: {codigo: string;nombre: string;imagen: string; }): void {
    this.especialidadSeleccionada.set(especialidad);
    this.avanzarPaso();
  }


  seleccionarEventoCalendario(arg: EventClickArg): void {
    const evento = arg.event;
    const fecha = evento.startStr.substring(0, 10);
    const turno = String(evento.extendedProps['turno'] ?? evento.title);
    const disponible = evento.extendedProps['disponible'] === true;

    this.programacionSeleccionada.set({ fecha, turno,disponible});

    // Datos ficticios según el estado de la programación
    const horarios = this.horariosPrueba.map(horario => ({  ...horario, disponible: disponible && horario.disponible }));
    this.horariosProgramacion.set(horarios);
    this.modalHorarios()?.abrir();
  }

  async confirmarHorarioReserva(horario: Horario_grid_item): Promise<void> {
    if (!horario.disponible) {
      return;
    }

    const afiliado = this.afiliadoSeleccionado();
    const tipoAtencion = this.tipoAtencionSeleccionado();
    const ipress = this.ipressSeleccionada();
    const especialidad = this.especialidadSeleccionada();
    const medico = this.medicoSeleccionado();
    const programacion = this.programacionSeleccionada();

    if ( !afiliado || !tipoAtencion ||!ipress ||!especialidad ||!medico || !programacion ||!programacion.disponible) {
      return;
    }

    const confirmado = await this.alertDialog()?.open({
      tipo: 'confirm',
      variante: 'reserva-cita',
      diseno: 'centrado',
      titulo: '¿Estás seguro de reservar la cita?',
      mensaje: 'Verifica los datos de tu cita antes de confirmar.',
      imagen: 'doctor_citas',
      ancho: '440px',
      texto_confirmar: 'Sí, estoy seguro',
      texto_cancelar: 'No',
      detalles: [
        { etiqueta: 'AFILIADO', valor: afiliado.nombreCompleto },
        { etiqueta: 'TIPO DE ATENCIÓN', valor: tipoAtencion },
        { etiqueta: 'IPRESS', valor: ipress.nombre },
        { etiqueta: 'ESPECIALIDAD', valor: especialidad.nombre },
        { etiqueta: 'MÉDICO', valor: medico.nombreCompleto },
        { etiqueta: 'DÍA', valor: programacion.fecha },
        { etiqueta: 'TURNO', valor: programacion.turno },
        { etiqueta: 'HORA', valor: horario.hora }
      ]
    });

    if (!confirmado) {
      return;
    }

    // SIMULACIÓN: pendiente de integración con el backend.
    // Cuando se implemente el registro real, este cierre
    // debe ejecutarse únicamente después de una respuesta exitosa.

    // Cerrar el modal de horarios.
    this.modalHorarios()?.cerrar();

    // Avanzar al paso 7 después de cerrar la alerta de éxito.
    this.avanzarPaso();

    // Mostrar la alerta de reserva exitosa.
    await this.alertDialog()?.open({
      tipo: 'success',
      variante: 'reserva-exitosa',
      diseno: 'centrado',
      titulo: '¡Cita reservada con éxito!',
      mensaje: 'Su cita ha sido registrada correctamente.',
      imagen: 'icono_de_aceptacion',
      texto_confirmar: 'Entendido',
      color_confirmar: 'primary',
      mostrar_cancelar: false,
      ancho: '480px',
      informacion: {
        titulo: 'INFORMACIÓN IMPORTANTE',
        mensaje:
          'Si desea pagar en línea mediante nuestra pasarela de pagos, ' +
          'debe realizar el pago hasta 72 horas antes de la cita.\n\n' +
          'Si prefiere pagar en caja o ventanilla, puede hacerlo el mismo día de su cita. ' +
          'De no registrar el pago, no podrá recibir la atención correspondiente.',
        nota: 'Los pacientes exonerados no requieren realizar ningún pago.'
      }
    });

      // Avanzar al paso 7 después de cerrar la alerta de éxito.
      this.avanzarPaso();
    }
    cerrarReserva(): void {
      this.router.navigate(['/citas/menu_reservas']);
    }
    iniciarNuevaReserva(): void {
      // Limpiar las selecciones anteriores
      this.afiliadoSeleccionado.set(null);
      this.tipoAtencionSeleccionado.set(null);
      this.ipressSeleccionada.set(null);
      this.especialidadSeleccionada.set(null);
      this.medicoSeleccionado.set(null);

      // Limpiar búsqueda y programación
      this.busquedaEspecialidad.set('');
      this.programacionSeleccionada.set(null);
      this.horariosProgramacion.set([]);

      // Limpiar comprobante
      this.comprobantePdf.set(null);

      // Reiniciar el asistente
      this.pasoHabilitado.set(1);
      this.pasoActual.set(1);
    }



}
