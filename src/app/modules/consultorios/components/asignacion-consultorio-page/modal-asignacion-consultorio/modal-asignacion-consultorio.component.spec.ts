import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalAsignacionConsultorioComponent } from './modal-asignacion-consultorio.component';

describe('ModalAsignacionConsultorioComponent', () => {
  let component: ModalAsignacionConsultorioComponent;
  let fixture: ComponentFixture<ModalAsignacionConsultorioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalAsignacionConsultorioComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalAsignacionConsultorioComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
