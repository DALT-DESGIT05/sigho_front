import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActualizacionIedceComponent } from './actualizacion-iedce.component';

describe('ActualizacionIedceComponent', () => {
  let component: ActualizacionIedceComponent;
  let fixture: ComponentFixture<ActualizacionIedceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActualizacionIedceComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ActualizacionIedceComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
