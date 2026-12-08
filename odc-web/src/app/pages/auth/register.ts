import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Role } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { AuthShell } from './auth-shell';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const strongPassword: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '');
  if (!v) return null;
  const errs: ValidationErrors = {};
  if (v.length < 8) errs['minlength'] = true;
  if (!/[a-zA-Z]/.test(v) || !/\d/.test(v)) errs['mix'] = true;
  return Object.keys(errs).length ? errs : null;
};

const matchPasswords: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const p = g.get('password')?.value;
  const c = g.get('confirm')?.value;
  return p && c && p !== c ? { mismatch: true } : null;
};

type Field = 'name' | 'email' | 'password' | 'confirm';

@Component({
  selector: 'app-register',
  imports: [AuthShell, ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
  styleUrl: './auth-form.css',
})
export class Register {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  protected form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60), Validators.pattern(/^[\p{L}\s'.-]+$/u)]],
      email: ['', [Validators.required, Validators.pattern(EMAIL_RE)]],
      password: ['', [Validators.required, strongPassword]],
      confirm: ['', [Validators.required]],
      role: ['student' as Role, [Validators.required]],
    },
    { validators: matchPasswords },
  );

  protected submitted = signal(false);
  protected busy = signal(false);
  protected error = signal<string | null>(null);
  protected showPass = signal(false);

  private password = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });

  /** Fuerza 0–4: longitud ≥ 8, letras, números, mayúsculas o símbolos, longitud ≥ 12. */
  protected strength = computed(() => {
    const v = this.password();
    let s = 0;
    if (v.length >= 8) s++;
    if (/[a-zA-Z]/.test(v) && /\d/.test(v)) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v) || /[^a-zA-Z0-9]/.test(v)) s++;
    if (v.length >= 12) s++;
    return s;
  });

  protected strengthLabel = computed(() => ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Fuerte'][this.strength()]);

  protected show(name: Field): boolean {
    const c = this.form.controls[name];
    const groupErr = name === 'confirm' && this.form.hasError('mismatch');
    return (c.invalid || groupErr) && (c.touched || this.submitted());
  }

  protected message(name: Field): string {
    const c = this.form.controls[name];
    const e = c.errors ?? {};
    switch (name) {
      case 'name':
        if (e['required']) return 'Escribe tu nombre completo.';
        if (e['pattern']) return 'Usa solo letras y espacios.';
        if (e['minlength']) return 'Debe tener al menos 3 caracteres.';
        return 'Máximo 60 caracteres.';
      case 'email':
        if (e['required']) return 'Escribe tu correo electrónico.';
        return 'El formato del correo no es válido (ej. nombre@ujap.edu.ve).';
      case 'password':
        if (e['required']) return 'Crea una contraseña.';
        if (e['minlength']) return 'Debe tener al menos 8 caracteres.';
        return 'Combina letras y números.';
      case 'confirm':
        if (e['required']) return 'Repite la contraseña.';
        return 'Las contraseñas no coinciden.';
    }
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    const { name, email, password, role } = this.form.getRawValue();
    const res = await this.auth.register({ name, email, password, role });
    this.busy.set(false);
    if (!res.ok) {
      this.error.set('Ya existe una cuenta registrada con ese correo.');
      return;
    }
    this.toast.ok('Registro completado', 'Ahora inicia sesión con tu nueva cuenta.');
    this.router.navigate(['/login'], { queryParams: { as: role }, state: { email: email.trim().toLowerCase() } });
  }
}
