export interface UsuarioAuth {
  id: string;
  nombre: string;
  username: string;
  email: string;
  sector_principal: string | null;
  huella_activa: boolean;
  creado_en?: string;
}

export interface RespuestaAuth {
  token: string;
  usuario: UsuarioAuth;
}

export interface DatosRegistro {
  nombre: string;
  username: string;
  email: string;
  password: string;
  sector_principal?: string;
}

export interface SesionGuardada {
  token: string;
  usuario: UsuarioAuth;
  /** true cuando la sesión está abierta; false si el usuario cerró sesión pero dejó huella vinculada */
  activa: boolean;
}
