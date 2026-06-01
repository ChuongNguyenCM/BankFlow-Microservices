import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { RegisterPageComponent } from './register-page.component';

describe('RegisterPageComponent', () => {
  let fixture: ComponentFixture<RegisterPageComponent>;
  let authService: {
    register: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authService = {
      register: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [RegisterPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService as unknown as AuthService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();
  });

  it('shows validation errors for an empty submit', () => {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Full name is required.');
    expect(fixture.nativeElement.textContent).toContain('Enter a valid email address.');
    expect(fixture.nativeElement.textContent).toContain('Phone number is required.');
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('registers a valid user and shows success state', () => {
    authService.register.mockReturnValue(
      of({
        success: true,
        message: 'User registered successfully',
        data: {
          id: 1,
          email: 'user1@example.com',
          fullName: 'John Nguyen',
          role: 'USER',
          status: 'ACTIVE'
        }
      })
    );

    setInputValue('#fullName', 'John Nguyen');
    setInputValue('#email', 'user1@example.com');
    setInputValue('#phoneNumber', '9371234567');
    setInputValue('#password', 'Password123!');
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(authService.register).toHaveBeenCalledWith({
      fullName: 'John Nguyen',
      email: 'user1@example.com',
      phoneNumber: '9371234567',
      password: 'Password123!'
    });
    expect(fixture.nativeElement.textContent).toContain('Account created.');
  });

  it('shows API field errors from failed registration', () => {
    authService.register.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            error: {
              success: false,
              message: 'Validation failed',
              status: 400,
              path: '/api/auth/register',
              timestamp: '2026-05-03T10:00:00Z',
              errors: {
                email: 'Email must be valid'
              }
            },
            status: 400
          })
      )
    );

    setInputValue('#fullName', 'John Nguyen');
    setInputValue('#email', 'user1@example.com');
    setInputValue('#phoneNumber', '9371234567');
    setInputValue('#password', 'Password123!');
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Validation failed');
    expect(fixture.nativeElement.textContent).toContain('Email must be valid');
  });

  function setInputValue(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
});
