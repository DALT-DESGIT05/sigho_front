import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalProgramacionInterconsultaComponent } from './modal-programacion-interconsulta.component';

describe('ModalProgramacionInterconsultaComponent', () => {
  let component: ModalProgramacionInterconsultaComponent;
  let fixture: ComponentFixture<ModalProgramacionInterconsultaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalProgramacionInterconsultaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalProgramacionInterconsultaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
