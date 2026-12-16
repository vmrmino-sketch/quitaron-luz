const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export interface DatosRegistro {
  nombre: string;
  username: string;
  email: string;
  password: string;
  sector_principal?: string | null;
}

export interface UsuarioAuth {
  id: string;
  nombre: string;
  username: string;
  email: string;
  sector_principal?: string | null;
  huella_activa?: boolean;
}

export interface RespuestaAuth {
  token: string;
  usuario: UsuarioAuth;
}

function sha256Hex(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

function headersSupabase() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

export const authService = {
  async registrar(datos: DatosRegistro): Promise<RespuestaAuth> {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      throw new Error('Faltan EXPO_PUBLIC_SUPABASE_URL o EXPO_PUBLIC_SUPABASE_ANON_KEY en .env');
    }

    const passwordHash = sha256Hex(datos.password);
    const payload = {
      nombre: datos.nombre.trim(),
      username: datos.username.trim().toLowerCase().replace(/^@/, ''),
      email: datos.email.trim().toLowerCase(),
      password_hash: passwordHash,
      sector_principal: (datos.sector_principal || 'Solanda').trim(),
      huella_activa: true,
    };

    const resp = await fetch(`${SUPABASE_URL}/rest/v1/usuarios`, {
      method: 'POST',
      headers: headersSupabase(),
      body: JSON.stringify(payload),
    });

    const data = await resp.json().catch(() => null);
    if (!resp.ok || !Array.isArray(data) || data.length === 0) {
      const detalle = data?.message || data?.error || 'Verifica si el correo o usuario ya existe.';
      throw new Error(`No se pudo registrar: ${detalle}`);
    }

    const { password_hash: _, ...usuario } = data[0];
    return {
      token: `ql_${usuario.id}_${Date.now()}`,
      usuario,
    };
  },

  async login(identificador: string, password: string): Promise<RespuestaAuth> {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      throw new Error('Faltan EXPO_PUBLIC_SUPABASE_URL o EXPO_PUBLIC_SUPABASE_ANON_KEY en .env');
    }

    const idLimpio = identificador.trim().toLowerCase().replace(/^@/, '');
    const passwordHash = sha256Hex(password);
    const filtro = encodeURIComponent(`(email.eq.${idLimpio},username.eq.${idLimpio})`);

    const resp = await fetch(`${SUPABASE_URL}/rest/v1/usuarios?or=${filtro}&select=*`, {
      method: 'GET',
      headers: headersSupabase(),
    });

    const data = await resp.json().catch(() => []);
    if (!resp.ok || !Array.isArray(data) || data.length === 0) {
      throw new Error('Usuario o correo no encontrado.');
    }

    const encontrado = data[0];
    if (encontrado.password_hash !== passwordHash) {
      throw new Error('Contraseña incorrecta.');
    }

    const { password_hash: _, ...usuario } = encontrado;
    return {
      token: `ql_${usuario.id}_${Date.now()}`,
      usuario,
    };
  },

  async actualizarHuella(usuarioId: string, activa: boolean) {
    if (!SUPABASE_URL || !SUPABASE_KEY) return { ok: false };
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/usuarios?id=eq.${usuarioId}`, {
      method: 'PATCH',
      headers: headersSupabase(),
      body: JSON.stringify({ huella_activa: activa }),
    });
    return { ok: resp.ok };
  },
};