import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalComprobanteCitaComponent } from './modal-comprobante-cita.component';

describe('ModalComprobanteCita', () => {
  let component: ModalComprobanteCitaComponent;
  let fixture: ComponentFixture<ModalComprobanteCitaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComprobanteCitaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalComprobanteCitaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
