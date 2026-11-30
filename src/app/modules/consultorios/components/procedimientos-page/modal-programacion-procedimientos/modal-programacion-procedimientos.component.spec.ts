import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalProgramacionProcedimientosComponent } from './modal-programacion-procedimientos.component';

describe('ModalProgramacionProcedimientosComponent', () => {
  let component: ModalProgramacionProcedimientosComponent;
  let fixture: ComponentFixture<ModalProgramacionProcedimientosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalProgramacionProcedimientosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalProgramacionProcedimientosComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
