import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DEMO_USERS } from './demo-users';
import { Role, Session, User } from './models';
import { StorageService, nowIso, uid } from './storage.service';

const USERS_KEY = 'users';
const SESSION_KEY = 'session';

export type AuthError = 'not-found' | 'bad-password' | 'wrong-role' | 'email-taken';

/**
 * Autenticación SIMULADA para la demostración académica.
 * Los usuarios viven en localStorage y la contraseña se guarda como hash
 * SHA-256 sin sal: suficiente para no mostrarla en texto plano, pero NO es
 * un sistema de autenticación seguro (no hay servidor que lo valide).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private storage = inject(StorageService);
  private router = inject(Router);

  readonly session = signal<Session | null>(this.storage.read<Session | null>(SESSION_KEY, null));
  readonly isLoggedIn = computed(() => !!this.session());
  readonly role = computed(() => this.session()?.role ?? null);

  private ready: Promise<void> = this.seed();

  private get users(): User[] {
    return this.storage.read<User[]>(USERS_KEY, []);
  }

  private async seed(): Promise<void> {
    const users = this.users;
    let changed = false;
    for (const demo of DEMO_USERS) {
      if (!users.some(u => u.email === demo.email)) {
        users.push({
          id: uid('usr'),
          name: demo.name,
          email: demo.email,
          role: demo.role,
          passwordHash: await hash(demo.password),
          createdAt: nowIso(),
        });
        changed = true;
      }
    }
    if (changed) this.storage.write(USERS_KEY, users);
  }

  userCount(): number {
    return this.users.length;
  }

  emailExists(email: string): boolean {
    const e = email.trim().toLowerCase();
    return this.users.some(u => u.email === e);
  }

  async login(identifier: string, password: string, role: Role): Promise<{ ok: true } | { ok: false; error: AuthError }> {
    await this.ready;
    const id = identifier.trim().toLowerCase();
    const user = this.users.find(u => u.email === id || u.name.toLowerCase() === id);
    if (!user) return { ok: false, error: 'not-found' };
    if (user.passwordHash !== (await hash(password))) return { ok: false, error: 'bad-password' };
    if (user.role !== role) return { ok: false, error: 'wrong-role' };
    this.startSession(user);
    return { ok: true };
  }

  async register(data: { name: string; email: string; password: string; role: Role }): Promise<{ ok: true } | { ok: false; error: AuthError }> {
    await this.ready;
    const email = data.email.trim().toLowerCase();
    const users = this.users;
    if (users.some(u => u.email === email)) return { ok: false, error: 'email-taken' };
    const user: User = {
      id: uid('usr'),
      name: data.name.trim(),
      email,
      role: data.role,
      passwordHash: await hash(data.password),
      createdAt: nowIso(),
    };
    this.storage.write(USERS_KEY, [...users, user]);
    return { ok: true };
  }

  logout(): void {
    this.storage.remove(SESSION_KEY);
    this.session.set(null);
    this.router.navigateByUrl('/login');
  }

  homeFor(role: Role): string {
    return role === 'professor' ? '/professor' : '/student';
  }

  private startSession(user: User): void {
    const s: Session = { userId: user.id, name: user.name, email: user.email, role: user.role, startedAt: nowIso() };
    this.storage.write(SESSION_KEY, s);
    this.session.set(s);
  }
}

async function hash(text: string): Promise<string> {
  const data = new TextEncoder().encode('odc06304:' + text);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  }
  // Contexto no seguro (sin crypto.subtle): hash FNV-1a, solo para la demo.
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return 'fnv' + h.toString(16);
}
