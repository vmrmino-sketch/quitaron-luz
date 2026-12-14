import type { MuestraMovimiento, PuntoGps, FotoElegida } from '../contratos';

// 1. GPS: Fórmula del semiverseno (distancia real en metros)
const RADIO_TIERRA_M = 6_371_000;
const aRadianes = (g: number) => (g * Math.PI) / 180;

export function distanciaMetros(a: PuntoGps, b: PuntoGps): number {
  const dLat = aRadianes(b.latitud - a.latitud);
  const dLon = aRadianes(b.longitud - a.longitud);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.latitud)) *
      Math.cos(aRadianes(b.latitud)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

export function ordenarPorCercania<T extends { latitud?: number | null; longitud?: number | null }>(
  items: T[],
  origen: PuntoGps
): (T & { distancia?: number })[] {
  return items
    .map((item) => {
      if (item.latitud == null || item.longitud == null) return { ...item, distancia: undefined };
      return {
        ...item,
        distancia: distanciaMetros(origen, { latitud: item.latitud, longitud: item.longitud }),
      };
    })
    .sort((a, b) => (a.distancia ?? Infinity) - (b.distancia ?? Infinity));
}

// 2. QR y Código de Barras
export type CodigoLeido =
  | { tipo: 'reporte'; id: string }
  | { tipo: 'busqueda'; texto: string }
  | { tipo: 'vacio' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ENLACE_APP = /^quitaronluz:\/\/reporte\/([^/?#\s]+)\/?$/i;

export function interpretarCodigo(contenido: string): CodigoLeido {
  const texto = contenido.trim();
  if (!texto) return { tipo: 'vacio' };
  const enlace = ENLACE_APP.exec(texto);
  if (enlace && UUID.test(enlace[1])) return { tipo: 'reporte', id: enlace[1].toLowerCase() };
  if (UUID.test(texto)) return { tipo: 'reporte', id: texto.toLowerCase() };
  return { tipo: 'busqueda', texto };
}

// 3. Acelerómetro / Giroscopio: detectar sacudida con enfriamiento de 1s
export function magnitud({ x, y, z }: MuestraMovimiento): number {
  return Math.sqrt(x * x + y * y + z * z);
}

export function crearDetectorSacudida(umbral = 2.3, enfriamientoMs = 1000) {
  let ultima = Number.NEGATIVE_INFINITY;
  return (muestra: MuestraMovimiento): boolean => {
    if (magnitud(muestra) < umbral) return false;
    const ahora = Date.now();
    if (ahora - ultima < enfriamientoMs) return false;
    ultima = ahora;
    return true;
  };
}

// 4. Validación de Foto (JPG/PNG <= 2 MB)
export const FOTO_MAX_BYTES = 2 * 1024 * 1024;
export function validarFoto(foto: FotoElegida): string | null {
  if (!['image/jpeg', 'image/png'].includes(foto.tipo)) {
    return 'Solo se aceptan fotos JPG o PNG.';
  }
  if (foto.bytes && foto.bytes > FOTO_MAX_BYTES) {
    return 'La foto no puede superar 2 MB.';
  }
  return null;
}