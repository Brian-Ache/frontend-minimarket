import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMovimientosPorSesion, type Corte } from "@/services/cajaService";
import ModalVentasDelDia from "./ModalVentasDelDia";
import { Separator } from "@/components/ui/separator";

interface InfoBalanceProps {
  corte: Corte | null;
  cajaAbierta: boolean;
  refresco: number;
  onVentaAnulada?: () => void;
}

function monto(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  const abs = `$${Math.abs(n).toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  return n < 0 ? `-${abs}` : abs;
}

export default function InfoBalance({
  corte,
  cajaAbierta,
  refresco,
  onVentaAnulada,
}: InfoBalanceProps) {
  const resumen = corte?.resumen ?? null;
  const [totalSalidasReversa, setTotalSalidasReversa] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVentasAbierto, setModalVentasAbierto] = useState(false);

  useEffect(() => {
    let mounted = true;
    setTotalSalidasReversa(0);
    setError(null);

    if (!corte || cajaAbierta) {
      setCargando(false);
      return;
    }

    setCargando(true);
    getMovimientosPorSesion(corte.id)
      .then((movs) => {
        if (!mounted) return;
        setTotalSalidasReversa(
          movs
            .filter((m) => m.tipo === "SALIDA" && m.origen === "REVERSA")
            .reduce((acc, m) => acc + m.monto, 0)
        );
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          (err as { response?: { data?: { error?: string } } }).response?.data?.error ||
            "Error al cargar los movimientos del corte"
        );
      })
      .finally(() => {
        if (mounted) setCargando(false);
      });

    return () => {
      mounted = false;
    };
  }, [corte?.id, cajaAbierta, refresco]);

  const sinDatos = !corte || cajaAbierta || !resumen;
  const mensajeSinDatos = cajaAbierta
    ? "La caja sigue abierta: los totales aparecen al cerrarla."
    : !corte
      ? "No hay un corte seleccionado."
      : "Este corte no tiene desglose guardado.";

  return (
    <Card className="min-h-0 md:h-full flex flex-col bg-background border border-border ring-0 shadow-none">
      <CardHeader className="shrink-0">
        <CardTitle className="mt-2 text-center text-xs font-bold tracking-wider text-slate-500 uppercase">
          Balance del Corte
        </CardTitle>
      </CardHeader>

      <Separator className="my-1" />

      <CardContent className="flex-1 min-h-0 overflow-y-visible md:overflow-y-auto flex flex-col justify-between gap-2 p-4">
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        {cargando && !error && (
          <p className="text-sm text-slate-400 text-center">Cargando movimientos...</p>
        )}
        {sinDatos && !error && (
          <p className="text-sm text-slate-400 text-center">{mensajeSinDatos}</p>
        )}

        <div className={sinDatos ? "flex flex-col gap-2 opacity-50 grayscale" : "flex flex-col gap-2"}>
            {/* Fondo Inicial */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/60">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Fondo Inicial</p>
              <p className="text-2xl font-bold text-slate-800 mt-0.5">{monto(resumen?.saldoInicial)}</p>
            </div>

            {/* Ventas Brutas Totales */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  Ventas Brutas Totales
                </p>
                <p className="text-2xl font-bold text-slate-800 mt-0.5">
                  {monto(resumen?.totalVentas)}
                </p>
                <button
                  onClick={() => setModalVentasAbierto(true)}
                  disabled={!corte || cajaAbierta}
                  className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors block text-left underline decoration-slate-300 underline-offset-2 disabled:cursor-not-allowed disabled:text-slate-300 disabled:no-underline"
                >
                  Mostrar ventas del corte
                  {resumen?.cantidadVentas !== null &&
                    resumen?.cantidadVentas !== undefined &&
                    ` (${resumen.cantidadVentas})`}
                </button>
              </div>
            </div>
            {/* Total Entrada - Verde */}
            <div className="p-4 rounded-lg bg-green-100 text-white border border-slate-800 shadow-sm">  
              <p className="text-xs font-medium text-green-700 uppercase tracking-wider">Total Entradas</p>
              <p className="text-2xl font-extrabold text-green-700 mt-0.5">{monto(resumen?.totalEntradasManuales)}</p>
            </div>
            {/* Total Salidas - Rojo Apagado */}
            <div className="p-4 rounded-lg bg-red-50/50 border border-red-100">
              <p className="text-xs font-medium text-red-700/80 uppercase tracking-wide">Total Salidas</p>
              <p className="text-2xl font-bold text-red-700/90 mt-0.5">
                {monto(
                  resumen?.totalSalidasManuales !== null &&
                    resumen?.totalSalidasManuales !== undefined
                    ? -(resumen.totalSalidasManuales + totalSalidasReversa)
                    : null
                )}
              </p>
            </div>

            {/* Total Caja - Destacado en Tono Oscuro (Slate) */}
            <div className="p-4 rounded-lg bg-blue-100 text-white border border-slate-800 shadow-sm">  
              <p className="text-xs font-medium text-green-700 uppercase tracking-wider">Total Caja</p>
              <p className="text-3xl font-extrabold text-green-700 mt-1">{monto(resumen?.saldoEsperado)}</p>
            </div>
        </div>
      </CardContent>

      <ModalVentasDelDia
        open={modalVentasAbierto}
        onOpenChange={setModalVentasAbierto}
        corte={corte}
        onVentaAnulada={onVentaAnulada}
      />
    </Card>
  );
}
