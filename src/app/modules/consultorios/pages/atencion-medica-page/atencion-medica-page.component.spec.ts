import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AtencionMedicaPageComponent } from './atencion-medica-page.component';

describe('AtencionMedicaPageComponent', () => {
  let component: AtencionMedicaPageComponent;
  let fixture: ComponentFixture<AtencionMedicaPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtencionMedicaPageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AtencionMedicaPageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
