import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EspecialidadService } from '../../../../services/consultorios/especialidad.service';
import { PersonalService } from '../../../../services/consultorios/personal.service';
import { ProgramacionMedicosService } from '../../../../services/consultorios/programacion-medicos.service';
import { PacienteService } from '../../../../services/pacientes/paciente.service';
import { ReservaCitasPageComponent } from './reserva-citas-page.component';

describe('ReservaCitasPageComponent', () => {
  let component: ReservaCitasPageComponent;
  let fixture: ComponentFixture<ReservaCitasPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservaCitasPageComponent],
      providers: [
        {
          provide: PacienteService,
          useValue: { my_family: vi.fn(() => of({ data: [] })) },
        },
        {
          provide: EspecialidadService,
          useValue: {
            list_especialidad_for_internet: vi.fn(() =>
              of({ data: [{ codigo_especialidad: 4, nombre_especialidad: 'CARDIOLOGÍA' }] }),
            ),
          },
        },
        { provide: PersonalService, useValue: {} },
        { provide: ProgramacionMedicosService, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReservaCitasPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('usa alias descriptivos para especialidades y establecimientos', () => {
    component.afiliadoSeleccionado.set({ codigo: '123', nombreCompleto: '', dni: '', fotoUrl: null });
    component.tipoAtencionSeleccionado.set('PRESENCIAL');
    component.ipressSeleccionada.set({
      codigo: 721,
      nombre: 'HOSPITAL CENTRAL FAP',
      imagen: 'hospital_central_fap',
      codigo_actividad_medica: 1,
      codigo_actividad_medica_ipress: 1,
    });
    component.listarEspecialidades();

    expect(component.especialidades()[0].imagen).toBe('cardiologia');
    expect(component.ipress()[0].imagen).toBe('hospital_central_fap');
  });
});
