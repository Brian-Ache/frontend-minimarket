import api from "@/lib/api";
import type { PaginatedResponse } from "@/types/response/paginatedResponse";

export interface SesionActiva {
  id: string;
  fechaApertura: string;
  saldoInicial: number;
  estado: string;
  idUsuarioApertura: string;
  diferenciaApertura: number | null;
}

export async function getSesionActiva(): Promise<SesionActiva> {
  const { data } = await api.get<SesionActiva>("/api/caja/v1/sesion-activa");
  return data;
}

export async function abrirSesion(saldoInicial: number): Promise<SesionActiva> {
  const { data } = await api.post<SesionActiva>("/api/caja/v1/abrir", { saldoInicial });
  return data;
}

export async function cerrarSesion(
  saldoReal: number,
  montoRetirado: number,
  observaciones?: string
): Promise<any> {
  const { data } = await api.post("/api/caja/v1/corte", { saldoReal, montoRetirado, observaciones });
  return data;
}

export interface MovimientoCaja {
  id: string;
  idSesion: string;
  tipo: "ENTRADA" | "SALIDA";
  monto: number;
  motivo: string | null;
  origen: "MANUAL" | "VENTA" | "COMPRA" | "REVERSA" | "RETIRO";
  idReferencia: string | null;
  fecha: string;
}

export async function getMovimientos(page = 0, size = 100): Promise<MovimientoCaja[]> {
  const { data } = await api.get<PaginatedResponse<MovimientoCaja>>(
    "/api/caja/v1/movimientos",
    { params: { page, size } }
  );
  return data.content;
}

export async function registrarEntrada(monto: number, motivo: string): Promise<MovimientoCaja> {
  const { data } = await api.post<MovimientoCaja>("/api/caja/v1/entradas", { monto, motivo });
  return data;
}

export async function registrarSalida(monto: number, motivo: string): Promise<MovimientoCaja> {
  const { data } = await api.post<MovimientoCaja>("/api/caja/v1/salidas", { monto, motivo });
  return data;
}

/** Desglose de caja. Los totales pueden venir null en cortes cerrados antes del desglose. */
export interface ResumenCaja {
  fecha: string;
  saldoInicial: number;
  totalVentas: number | null;
  cantidadVentas: number | null;
  totalCompras: number | null;
  cantidadCompras: number | null;
  totalEntradasManuales: number | null;
  totalSalidasManuales: number | null;
  saldoEsperado: number;
}

/** Resumen de un día cualquiera, aunque no haya caja abierta. fecha: YYYY-MM-DD local. */
export async function getResumenDiario(fecha: string): Promise<ResumenCaja> {
  const { data } = await api.get<ResumenCaja>("/api/caja/v1/resumen/diario", {
    params: { fecha },
  });
  return data;
}

/** Corte cerrado con el desglose congelado al momento del cierre. */
export interface Corte {
  id: string;
  fechaApertura: string;
  fechaCierre: string | null;
  saldoInicial: number;
  saldoEsperado: number;
  saldoReal: number;
  diferencia: number;
  montoRetirado: number | null;
  saldoDejado: number | null;
  observaciones: string | null;
  idUsuarioApertura: string;
  idUsuarioCierre: string | null;
  resumen: ResumenCaja | null;
}

/** Historial completo de cortes, paginando de a 100 (techo del backend). */
export async function getHistorialCortes(): Promise<Corte[]> {
  const size = 100;
  const todos: Corte[] = [];
  let page = 0;

  while (true) {
    const { data } = await api.get<PaginatedResponse<Corte>>(
      "/api/caja/v1/corte/historial",
      { params: { page, size } }
    );

    todos.push(...data.content);

    if (data.content.length === 0 || page + 1 >= data.totalPages) break;
    page++;
  }

  return todos;
}

/** Movimientos de un corte concreto, paginando de a 100. */
export async function getMovimientosPorSesion(
  idSesion: string
): Promise<MovimientoCaja[]> {
  const size = 100;
  const todos: MovimientoCaja[] = [];
  let page = 0;

  while (true) {
    const { data } = await api.get<PaginatedResponse<MovimientoCaja>>(
      `/api/caja/v1/movimientos/sesion/${idSesion}`,
      { params: { page, size } }
    );

    todos.push(...data.content);

    if (data.content.length === 0 || page + 1 >= data.totalPages) break;
    page++;
  }

  return todos;
}

/** Movimientos en un rango (ISO naive local, sin Z). Sin rango el backend usa el turno abierto. */
export async function getMovimientosPorRango(
  desde: string,
  hasta: string,
  page = 0,
  size = 100
): Promise<MovimientoCaja[]> {
  const { data } = await api.get<PaginatedResponse<MovimientoCaja>>(
    "/api/caja/v1/movimientos",
    { params: { desde, hasta, page, size } }
  );
  return data.content;
}

/**
 * Todos los movimientos del rango, sin pasarse del techo de página del backend (100).
 * Entradas y Salidas necesitan la lista completa del día para filtrar por tipo.
 */
export async function getMovimientosPorRangoCompleto(
  desde: string,
  hasta: string
): Promise<MovimientoCaja[]> {
  const size = 100;
  const todos: MovimientoCaja[] = [];
  let page = 0;

  while (true) {
    const { data } = await api.get<PaginatedResponse<MovimientoCaja>>(
      "/api/caja/v1/movimientos",
      { params: { desde, hasta, page, size } }
    );

    todos.push(...data.content);

    if (data.content.length === 0 || page + 1 >= data.totalPages) break;
    page++;
  }

  return todos;
}