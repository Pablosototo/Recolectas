// AuxVentasDashboard.tsx
import React, { useMemo, useState } from "react";
import type { PickupRequest, User } from "../types";
import { PickupStatus } from "../types";
import { Badge } from "./Badge";
import { CaseDetail } from "./CaseDetail";

interface AuxVentasDashboardProps {
  user: User;
  requests: PickupRequest[];

  // ✅ este lo usás en App.tsx para: invoicePhotoUrl + statusId=2
  onAddInvoicePhoto: (id: string, photoUrl: string) => void;

  onReject?: (id: string, reason: string) => void;
}

export const AuxVentasDashboard: React.FC<AuxVentasDashboardProps> = ({
  user,
  requests,
  onAddInvoicePhoto,
  onReject,
}) => {
  const [selected, setSelected] = useState<PickupRequest | null>(null);
  const [q, setQ] = useState("");

  const pendingInvoice = useMemo(() => {
    const base = (requests ?? []).filter((r) => r.status === PickupStatus.PENDING_INVOICE);
    if (!q.trim()) return base;
    const s = q.toLowerCase().trim();
    return base.filter(
      (r) =>
        (r.clientName ?? "").toLowerCase().includes(s) ||
        (r.invoiceNumber ?? "").toLowerCase().includes(s) ||
        (r.requestCode ?? "").toLowerCase().includes(s) ||
        (r.id ?? "").toLowerCase().includes(s),
    );
  }, [requests, q]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
      <div className="shrink-0 px-6 py-5 bg-white dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-[1600px] mx-auto">
          <h1 className="text-xl font-black italic uppercase leading-none">
            Aux Ventas • Pendientes de Factura
          </h1>
          <p className="text-[10px] font-bold text-zinc-500 mt-2">
            Solo se muestran solicitudes en <span className="font-black">PENDING_INVOICE</span>.
          </p>

          <div className="mt-4">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por cliente, factura o código..."
              className="w-full px-4 py-3 rounded-2xl border bg-zinc-50 dark:bg-zinc-950 font-bold text-xs outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-[1600px] mx-auto space-y-3">
          {pendingInvoice.length === 0 ? (
            <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
              No hay pendientes
            </div>
          ) : (
            pendingInvoice.map((req) => (
              <div
                key={req.id}
                onClick={() => setSelected(req)}
                className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-sm hover:border-carbone-teal transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                    {req.requestCode ?? req.id}
                  </span>
                  <Badge status={req.status} />
                </div>

                <h3 className="text-sm font-black uppercase italic">
                  {req.clientName}
                </h3>
                <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">
                  Factura: {req.invoiceNumber || "—"}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {selected && (
        <CaseDetail
          request={selected}
          onClose={() => setSelected(null)}
          isAuxVentas={true}
          // ✅ cuando sube la factura, se pasa al App y el App hace updatePickup(statusId=2)
          onAddInvoicePhoto={(photoUrl) => {
            onAddInvoicePhoto(selected.id, photoUrl);
            setSelected(null);
          }}
          onReject={(reason) => {
            onReject?.(selected.id, reason);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
};