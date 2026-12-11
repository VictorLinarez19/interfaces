import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icono } from '../../componentes/icono';
import { Rol } from '../../datos/modelos';
import { USUARIOS_DEMO } from '../../datos/usuarios-demo';
import { ErrorAcceso, SesionService } from '../../servicios/sesion.service';
import { MarcoAcceso } from './marco-acceso';

/** Mensaje que ve el usuario para cada error. */
const MENSAJES: Record<ErrorAcceso, string> = {
  'no-existe': 'No existe una cuenta con ese correo o usuario.',
  'clave-incorrecta': 'La contraseña no es correcta.',
  'rol-incorrecto': 'Esta cuenta no corresponde al tipo de usuario seleccionado.',
  'correo-usado': 'Ya existe una cuenta con ese correo.',
};

/**
 * PÁGINA INGRESAR
 * Formulario de correo + contraseña + tipo de usuario (estudiante o profesor).
 * Usa "formularios reactivos" de Angular: los campos y sus reglas se definen en código.
 */
@Component({
  selector: 'app-ingresar',
  imports: [MarcoAcceso, ReactiveFormsModule, RouterLink, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ingresar.html',
  styleUrl: './formulario-acceso.css',
})
export class Ingresar implements OnInit {
  private fb = inject(FormBuilder);
  private sesiones = inject(SesionService);
  private router = inject(Router);

  /**
   * Parámetro opcional de la URL (?como=profesor) para marcar el tipo de usuario.
   * El correo recién registrado llega por el "estado" de la navegación, no por la URL,
   * para que no quede guardado en el historial.
   */
  readonly como = input<string>();

  /** Campos del formulario con sus reglas (todos obligatorios). */
  protected formulario = this.fb.nonNullable.group({
    identificador: ['', [Validators.required]],
    clave: ['', [Validators.required]],
    rol: ['estudiante' as Rol, [Validators.required]],
  });

  protected enviado = signal(false);
  protected cargando = signal(false);
  protected error = signal<string | null>(null);
  protected verClave = signal(false);

  ngOnInit(): void {
    if (this.como() === 'profesor' || this.como() === 'estudiante') this.formulario.controls.rol.setValue(this.como() as Rol);
    const correo = (history.state as { correo?: unknown } | null)?.correo;
    if (typeof correo === 'string' && correo) this.formulario.controls.identificador.setValue(correo);
  }

  /** ¿Mostrar el error de este campo? Solo si está mal y el usuario ya lo tocó o intentó enviar. */
  protected tieneError(campo: 'identificador' | 'clave'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || this.enviado());
  }

  /** Rellena el formulario con la cuenta de prueba del tipo de usuario elegido. */
  protected usarCuentaDemo(): void {
    const demo = USUARIOS_DEMO.find(u => u.rol === this.formulario.controls.rol.value)!;
    this.formulario.patchValue({ identificador: demo.correo, clave: demo.clave });
    this.error.set(null);
  }

  protected async enviar(): Promise<void> {
    this.enviado.set(true);
    this.error.set(null);
    if (this.formulario.invalid) return;

    this.cargando.set(true);
    const { identificador, clave, rol } = this.formulario.getRawValue();
    const resultado = await this.sesiones.ingresar(identificador, clave, rol);
    this.cargando.set(false);

    if (!resultado.ok) {
      this.error.set(MENSAJES[resultado.error]);
      return;
    }
    // Va directo a su panel; la confirmación con el check se muestra allá.
    this.router.navigateByUrl(this.sesiones.inicioSegunRol(rol));
  }
}
