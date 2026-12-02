import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth/auth.service';
import { TEST_ACCOUNTS, signInForTest } from '../../testing/test-session';
import { PendingReview } from './pending-review';

describe('PendingReview', () => {
  let fixture: ComponentFixture<PendingReview>;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PendingReview], providers: [provideRouter([])] }).compileComponents();
    auth = signInForTest('pending');
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(PendingReview);
    await fixture.whenStable();
  });

  const host = () => fixture.nativeElement as HTMLElement;
  const click = async (label: string) => {
    const button = [...host().querySelectorAll('button')].find((item) => item.textContent?.includes(label));
    button!.click();
    await fixture.whenStable();
  };

  it('muestra el aviso con el nombre y el correo de la cuenta', () => {
    const text = host().textContent ?? '';

    expect(text).toContain('Tu cuenta está en revisión');
    expect(text).toContain(TEST_ACCOUNTS.pending.displayName);
    expect(text).toContain(TEST_ACCOUNTS.pending.email);
  });

  it('si sigue en revisión, lo dice y se queda en la pantalla', async () => {
    vi.spyOn(auth, 'refreshSession').mockResolvedValue(TEST_ACCOUNTS.pending);

    await click('Comprobar de nuevo');

    expect(host().querySelector('[role="status"]')?.textContent).toContain('sigue en revisión');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('si ya le asignaron un rol, lo lleva a su inicio', async () => {
    vi.spyOn(auth, 'refreshSession').mockResolvedValue(TEST_ACCOUNTS.security);

    await click('Comprobar de nuevo');

    expect(navigate).toHaveBeenCalledWith('/seguridad/resumen');
  });

  it('cerrar sesión lleva al acceso', async () => {
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue();

    await click('Cerrar sesión');

    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
