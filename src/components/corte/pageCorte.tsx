import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "../ui/button";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import InfoBalance from "./infoBalance";
import VentasPorTipo from "./VentasPorTipo";
import Salidas from "./Salidas";
import Entradas from "./Entradas";
import ModalCorteCaja from "./ModalCorteCaja";
import { getHistorialCortes, type Corte } from "@/services/cajaService";
import { useSesion } from "@/context/SesionContext";

const CAJA_ABIERTA_ID = "__CAJA_ABIERTA__";

function formatCorte(fecha: string): string {
  const date = new Date(fecha);
  if (Number.isNaN(date.getTime())) return fecha;
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PageCorte() {
  const { sesion, loading: cargandoSesion } = useSesion();
  const [cortes, setCortes] = useState<Corte[]>([]);
  const [selectedCorteId, setSelectedCorteId] = useState("");
  const [cargandoCortes, setCargandoCortes] = useState(true);
  const [errorCortes, setErrorCortes] = useState<string | null>(null);
  // Contador para recargar los datos de los hijos tras cerrar la caja
  const [refresco, setRefresco] = useState(0);
  const [modalCorteAbierto, setModalCorteAbierto] = useState(false);

  const cargarCortes = useCallback(async () => {
    setCargandoCortes(true);
    setErrorCortes(null);
    try {
      setCortes(await getHistorialCortes());
    } catch (err) {
      const mensaje =
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ||
        (err as Error).message ||
        "Error al cargar el historial de cortes";
      setErrorCortes(mensaje);
    } finally {
      setCargandoCortes(false);
    }
  }, []);

  useEffect(() => {
    void cargarCortes();
  }, [cargarCortes, refresco, sesion?.id]);

  const opciones = useMemo(() => {
    const abierta = sesion
      ? [{ id: CAJA_ABIERTA_ID, fechaApertura: sesion.fechaApertura, abierta: true }]
      : [];
    const cerrados = cortes.map((corte) => ({
      id: corte.id,
      fechaApertura: corte.fechaApertura,
      abierta: false,
    }));
    return [...abierta, ...cerrados];
  }, [sesion, cortes]);

  const selectedCorte = useMemo(
    () => cortes.find((corte) => corte.id === selectedCorteId) ?? null,
    [cortes, selectedCorteId]
  );
  const cajaAbierta = selectedCorteId === CAJA_ABIERTA_ID && !!sesion;

  useEffect(() => {
    setSelectedCorteId(sesion ? CAJA_ABIERTA_ID : "");
  }, [sesion?.id]);

  useEffect(() => {
    if (cargandoCortes) return;
    if (opciones.length === 0) {
      if (selectedCorteId) setSelectedCorteId("");
      return;
    }
    if (!opciones.some((opcion) => opcion.id === selectedCorteId)) {
      setSelectedCorteId(opciones[0].id);
    }
  }, [opciones, selectedCorteId, cargandoCortes]);

  return (
    <div className="min-h-full md:h-full flex flex-col gap-3 p-3 overflow-y-auto md:overflow-hidden">

      {/* HEADER DE LA PÁGINA */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-bold text-slate-900">
            Corte de Caja
          </h1>
          {errorCortes && (
            <span className="text-[11px] font-medium text-red-600">
              {errorCortes}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          
          {/* SELECTOR DE CORTES */}
          <Select
            value={selectedCorteId || undefined}
            onValueChange={setSelectedCorteId}
            disabled={cargandoCortes || opciones.length === 0}
          >
            <SelectTrigger className="h-8 min-w-[230px] max-w-[320px] gap-2 rounded-lg border-slate-200/80 bg-background px-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-100">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <SelectValue
                placeholder={cargandoCortes ? "Cargando cortes..." : "Seleccionar corte"}
              />
            </SelectTrigger>
            <SelectContent align="end">
              {opciones.map((opcion) => (
                <SelectItem key={opcion.id} value={opcion.id}>
                  {opcion.abierta
                    ? `Caja abierta — ${formatCorte(opcion.fechaApertura)}`
                    : formatCorte(opcion.fechaApertura)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* BOTÓN CORTAR CAJA */}
          {sesion ? (
            <Button
              onClick={() => setModalCorteAbierto(true)}
              disabled={cargandoSesion}
              className="h-8 px-3 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm transition-colors rounded-lg"
            >
              {cargandoSesion ? "Verificando..." : "Cortar Caja"}
            </Button>
          ) : (
            <Badge variant="outline" className="h-8 px-3 text-xs font-medium text-slate-500 border-slate-200 bg-slate-50">
              {cargandoSesion ? "Verificando caja..." : "Caja cerrada"}
            </Badge>
          )}
        </div>
      </div>

      {/* CONTENIDO PRINCIPAL DE 3 COLUMNAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:flex-1 md:min-h-0 md:overflow-hidden">

        {/* Columna 1: KPIs */}
        <InfoBalance
          corte={selectedCorte}
          cajaAbierta={cajaAbierta}
          refresco={refresco}
          onVentaAnulada={() => setRefresco((r) => r + 1)}
        />

        {/* Columna 2: Métodos de Pago */}
        <VentasPorTipo
          corte={selectedCorte}
          cajaAbierta={cajaAbierta}
          refresco={refresco}
        />

        {/* Columna 3: Salidas + Entradas */}
        <div className="flex flex-col gap-3 min-h-0">
          <Salidas corte={selectedCorte} cajaAbierta={cajaAbierta} refresco={refresco} />
          <Entradas corte={selectedCorte} cajaAbierta={cajaAbierta} refresco={refresco} />
        </div>

      </div>

      {/* Modal de cierre de caja — componente compartido con Configuración */}
      <ModalCorteCaja
        open={modalCorteAbierto}
        onOpenChange={setModalCorteAbierto}
        onCerrado={() => {
          setSelectedCorteId("");
          setRefresco((r) => r + 1);
        }}
      />
    </div>
  );
}
