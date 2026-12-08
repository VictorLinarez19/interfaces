import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { DEMO_USERS } from '../../core/demo-users';
import { Role } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { AuthShell } from './auth-shell';

const ERRORS = {
  'not-found': 'No existe una cuenta con ese correo o usuario.',
  'bad-password': 'La contraseña no es correcta.',
  'wrong-role': 'Esta cuenta no corresponde al tipo de usuario seleccionado.',
  'email-taken': '',
} as const;

@Component({
  selector: 'app-login',
  imports: [AuthShell, ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './auth-form.css',
})
export class Login implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  /** Parámetro opcional de la URL (?as=professor). El correo recién registrado
   *  llega por el estado de navegación, no por la URL, para no exponerlo en el historial. */
  readonly as = input<string>();

  protected form = this.fb.nonNullable.group({
    identifier: ['', [Validators.required]],
    password: ['', [Validators.required]],
    role: ['student' as Role, [Validators.required]],
  });

  protected submitted = signal(false);
  protected busy = signal(false);
  protected error = signal<string | null>(null);
  protected showPass = signal(false);

  ngOnInit(): void {
    if (this.as() === 'professor' || this.as() === 'student') this.form.controls.role.setValue(this.as() as Role);
    const email = (history.state as { email?: unknown } | null)?.email;
    if (typeof email === 'string' && email) this.form.controls.identifier.setValue(email);
  }

  protected invalid(name: 'identifier' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  protected fillDemo(): void {
    const demo = DEMO_USERS.find(u => u.role === this.form.controls.role.value)!;
    this.form.patchValue({ identifier: demo.email, password: demo.password });
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) return;
    this.busy.set(true);
    const { identifier, password, role } = this.form.getRawValue();
    const res = await this.auth.login(identifier, password, role);
    this.busy.set(false);
    if (!res.ok) {
      this.error.set(ERRORS[res.error]);
      return;
    }
    this.toast.ok('Sesión iniciada', role === 'professor' ? 'Bienvenido al panel del profesor.' : 'Bienvenido a tu espacio de estudiante.');
    this.router.navigateByUrl(this.auth.homeFor(role));
  }
}
