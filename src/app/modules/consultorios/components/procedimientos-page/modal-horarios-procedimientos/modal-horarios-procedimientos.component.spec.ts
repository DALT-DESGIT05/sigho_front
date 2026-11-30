import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalHorariosProcedimientosComponent } from './modal-horarios-procedimientos.component';

describe('ModalHorariosProcedimientosComponent', () => {
  let component: ModalHorariosProcedimientosComponent;
  let fixture: ComponentFixture<ModalHorariosProcedimientosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalHorariosProcedimientosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalHorariosProcedimientosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
