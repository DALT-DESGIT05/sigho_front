import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalHorariosInterconsultaComponent } from './modal-horarios-interconsulta.component';

describe('ModalHorariosInterconsultaComponent', () => {
  let component: ModalHorariosInterconsultaComponent;
  let fixture: ComponentFixture<ModalHorariosInterconsultaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalHorariosInterconsultaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalHorariosInterconsultaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
