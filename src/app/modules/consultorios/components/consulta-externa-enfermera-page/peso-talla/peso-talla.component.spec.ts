import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PesoTallaComponent } from './peso-talla.component';

describe('PesoTallaComponent', () => {
  let component: PesoTallaComponent;
  let fixture: ComponentFixture<PesoTallaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PesoTallaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PesoTallaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
