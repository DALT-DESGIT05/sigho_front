import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg, EventInput } from '@fullcalendar/core';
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
    displayEventTime: true,
    ...this.opciones(),
    events: this.eventos(),
    eventClick: (seleccion) => this.evento_seleccionado.emit(seleccion)
  }));
}
