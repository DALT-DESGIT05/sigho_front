import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg, EventInput,EventContentArg, } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';


@Component({
  selector: 'app-calendario',
  standalone: true,
  imports: [FullCalendarModule],
  templateUrl: './calendario.component.html',
  styleUrl: './calendario.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalendarioComponent {
  readonly eventos = input<EventInput[]>([]);
  readonly opciones = input<CalendarOptions>({});
  readonly evento_seleccionado = output<EventClickArg>();

  protected readonly opciones_calendario = computed<CalendarOptions>(() => ({
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    locale: esLocale,
    firstDay: 1,
    headerToolbar: { left: 'title', center: '', right: 'today prev,next' },
    buttonText: { today: 'Hoy' },
    height: 'auto',
    fixedWeekCount: false,
    showNonCurrentDates: true,
    dayMaxEvents: false,
    dayMaxEventRows: false,
    weekends: true,
    eventDisplay: 'block',
    displayEventTime: false,...this.opciones(),
    events: this.eventos(),
    eventContent: (arg) => this.mostrar_contenido_evento(arg),
    eventClick: (seleccion: EventClickArg) => this.evento_seleccionado.emit(seleccion)
  }));

  protected mostrar_contenido_evento(arg: EventContentArg) {
    const titulo = arg.event.title;
    const turno = titulo.trim().split(/\s+/)[0].toLowerCase();
    const abreviaturas: Record<string, string> = { 'mañana': 'M', 'tarde': 'T','noche': 'N'};
    const contenedor = document.createElement('span');
    contenedor.className = 'calendario-evento__titulo';
    contenedor.title = titulo;
    const completo = document.createElement('span');
    completo.className = 'calendario-evento__completo';
    completo.textContent = titulo;
    const abreviado = document.createElement('span');
    abreviado.className = 'calendario-evento__abreviado';
    abreviado.textContent = abreviaturas[turno] ?? titulo;
    contenedor.append(completo, abreviado);

    return { domNodes: [contenedor] };
  }
}
