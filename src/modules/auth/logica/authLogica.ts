import type { DatosRegistro } from '../contratos';

export function validarLogin(identificador: string, password: string): string | null {
  if (!identificador.trim()) return 'Ingresa tu usuario o correo electrónico.';
  if (!password) return 'Ingresa tu contraseña.';
  return null;
}

export function validarRegistro(datos: DatosRegistro, confirmar: string): string | null {
  if (!datos.nombre.trim()) return 'Escribe tu nombre completo.';
  if (datos.username.trim().length < 3) return 'El usuario debe tener al menos 3 caracteres.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (datos.password.length < 8) {
    return 'La contraseña debe tener mínimo 8 caracteres.';
  }
  if (/^\d+$/.test(datos.password) || datos.password === '12345678') {
    return 'La contraseña no puede ser solo números ni una clave común.';
  }
  if (datos.password !== confirmar) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}
