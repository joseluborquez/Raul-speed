// Tipo compartido del carrito de cotización entre la página principal
// (donde se arma) y el checkout (donde se paga). El carrito se guarda en
// localStorage bajo CARRITO_STORAGE_KEY para que sobreviva a recargas,
// cierres de pestaña y visitas posteriores, hasta CARRITO_TTL_MS.

export interface ItemCotizacion {
  id: string;
  partNumber: string;
  maker?: string;
  nombre?: string;
  /** Precio del repuesto solo, sin sobrecargo por peso (se calcula a nivel de carrito). */
  precioRepuestoClp: number;
  /** 0 = sin dato. */
  pesoKg: number;
  cantidad: number;
}

export interface CarritoStorage {
  items: ItemCotizacion[];
  costoLogisticaClp: number;
}

export const CARRITO_STORAGE_KEY = "raulspeed_carrito";

/** Cuánto dura un carrito guardado sin actividad: 7 días. */
export const CARRITO_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface CarritoGuardado extends CarritoStorage {
  guardadoEn: number;
}

/** Lee el carrito guardado; null si no hay, está corrupto o venció. Solo en cliente. */
export function leerCarrito(): CarritoStorage | null {
  try {
    const raw = localStorage.getItem(CARRITO_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<CarritoGuardado>;
    if (!Array.isArray(data.items) || typeof data.guardadoEn !== "number") {
      localStorage.removeItem(CARRITO_STORAGE_KEY);
      return null;
    }
    if (Date.now() - data.guardadoEn > CARRITO_TTL_MS) {
      localStorage.removeItem(CARRITO_STORAGE_KEY);
      return null;
    }
    return { items: data.items, costoLogisticaClp: data.costoLogisticaClp ?? 0 };
  } catch {
    return null;
  }
}

/** Guarda el carrito (renueva el plazo de vencimiento). Un carrito vacío se borra. */
export function guardarCarrito(carrito: CarritoStorage): void {
  try {
    if (carrito.items.length === 0) {
      localStorage.removeItem(CARRITO_STORAGE_KEY);
      return;
    }
    const data: CarritoGuardado = { ...carrito, guardadoEn: Date.now() };
    localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Modo privado / cuota llena: el carrito sigue funcionando en memoria.
  }
}

export function borrarCarrito(): void {
  try {
    localStorage.removeItem(CARRITO_STORAGE_KEY);
    // Limpia también el formato antiguo (sessionStorage) por si quedó.
    sessionStorage.removeItem(CARRITO_STORAGE_KEY);
  } catch {
    // ignorar
  }
}
