import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CronicoComponent } from './cronico.component';

describe('CronicoComponent', () => {
  let component: CronicoComponent;
  let fixture: ComponentFixture<CronicoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CronicoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CronicoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
