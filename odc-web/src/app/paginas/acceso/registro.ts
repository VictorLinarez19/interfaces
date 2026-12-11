import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icono } from '../../componentes/icono';
import { Rol } from '../../datos/modelos';
import { AvisosService } from '../../servicios/avisos.service';
import { SesionService } from '../../servicios/sesion.service';
import { MarcoAcceso } from './marco-acceso';

/** Formato de correo: algo@algo.algo */
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ------------------------------------------------------------ validaciones propias
   Un "validador" es una función que recibe el campo y devuelve null si está bien,
   o un objeto con los errores encontrados. */

/** Contraseña: mínimo 8 caracteres, con letras y números. */
const claveSegura: ValidatorFn = (campo: AbstractControl): ValidationErrors | null => {
  const valor = String(campo.value ?? '');
  if (!valor) return null;
  const errores: ValidationErrors = {};
  if (valor.length < 8) errores['minlength'] = true;
  if (!/[a-zA-Z]/.test(valor) || !/\d/.test(valor)) errores['mezcla'] = true;
  return Object.keys(errores).length ? errores : null;
};

/** Las dos contraseñas deben ser iguales. */
const clavesIguales: ValidatorFn = (grupo: AbstractControl): ValidationErrors | null => {
  const clave = grupo.get('clave')?.value;
  const confirmar = grupo.get('confirmar')?.value;
  return clave && confirmar && clave !== confirmar ? { distintas: true } : null;
};

type Campo = 'nombre' | 'correo' | 'clave' | 'confirmar';

/** PÁGINA REGISTRO: crea una cuenta nueva de estudiante o profesor. */
@Component({
  selector: 'app-registro',
  imports: [MarcoAcceso, ReactiveFormsModule, RouterLink, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registro.html',
  styleUrl: './formulario-acceso.css',
})
export class Registro {
  private fb = inject(FormBuilder);
  private sesiones = inject(SesionService);
  private router = inject(Router);
  private avisos = inject(AvisosService);

  /** Campos del formulario con sus reglas. */
  protected formulario = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60), Validators.pattern(/^[\p{L}\s'.-]+$/u)]],
      correo: ['', [Validators.required, Validators.pattern(PATRON_CORREO)]],
      clave: ['', [Validators.required, claveSegura]],
      confirmar: ['', [Validators.required]],
      rol: ['estudiante' as Rol, [Validators.required]],
    },
    { validators: clavesIguales },
  );

  protected enviado = signal(false);
  protected cargando = signal(false);
  protected error = signal<string | null>(null);
  protected verClave = signal(false);

  /** La contraseña escrita, como señal (se actualiza con cada tecla). */
  private clave = toSignal(this.formulario.controls.clave.valueChanges, { initialValue: '' });

  /** Fuerza de la contraseña de 0 a 4 (suma un punto por cada regla que cumple). */
  protected fuerza = computed(() => {
    const v = this.clave();
    let puntos = 0;
    if (v.length >= 8) puntos++;
    if (/[a-zA-Z]/.test(v) && /\d/.test(v)) puntos++;
    if ((/[A-Z]/.test(v) && /[a-z]/.test(v)) || /[^a-zA-Z0-9]/.test(v)) puntos++;
    if (v.length >= 12) puntos++;
    return puntos;
  });

  protected textoFuerza = computed(() => ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Fuerte'][this.fuerza()]);

  /** ¿Mostrar el error de este campo? */
  protected tieneError(campo: Campo): boolean {
    const control = this.formulario.controls[campo];
    const noCoinciden = campo === 'confirmar' && this.formulario.hasError('distintas');
    return (control.invalid || noCoinciden) && (control.touched || this.enviado());
  }

  /** Texto del error de cada campo. */
  protected mensaje(campo: Campo): string {
    const e = this.formulario.controls[campo].errors ?? {};
    switch (campo) {
      case 'nombre':
        if (e['required']) return 'Escribe tu nombre completo.';
        if (e['pattern']) return 'Usa solo letras y espacios.';
        if (e['minlength']) return 'Debe tener al menos 3 caracteres.';
        return 'Máximo 60 caracteres.';
      case 'correo':
        if (e['required']) return 'Escribe tu correo electrónico.';
        return 'El formato del correo no es válido (ej. nombre@ujap.edu.ve).';
      case 'clave':
        if (e['required']) return 'Crea una contraseña.';
        if (e['minlength']) return 'Debe tener al menos 8 caracteres.';
        return 'Combina letras y números.';
      case 'confirmar':
        if (e['required']) return 'Repite la contraseña.';
        return 'Las contraseñas no coinciden.';
    }
  }

  protected async enviar(): Promise<void> {
    this.enviado.set(true);
    this.error.set(null);
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) return;

    this.cargando.set(true);
    const { nombre, correo, clave, rol } = this.formulario.getRawValue();
    const resultado = await this.sesiones.registrar({ nombre, correo, clave, rol });
    this.cargando.set(false);

    if (!resultado.ok) {
      this.error.set('Ya existe una cuenta registrada con ese correo.');
      return;
    }
    this.avisos.exito('Registro completado', 'Ahora inicia sesión con tu nueva cuenta.');
    // Va a Ingresar con el tipo de usuario marcado y el correo ya escrito.
    this.router.navigate(['/ingresar'], { queryParams: { como: rol }, state: { correo: correo.trim().toLowerCase() } });
  }
}
