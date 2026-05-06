// components/DriverDashboard.tsx
import React, { useState, useMemo, useRef } from "react";
import type { User, PickupRequest, PickupItem } from "../types";
import { PickupStatus } from "../types";

interface DriverDashboardProps {
  user: User;
  requests: PickupRequest[];
  onConfirmPickup: (id: string, items: PickupItem[], evidenceFile: File) => void;
  onReportIncident?: (id: string, reason: string) => void;
}

interface GroupedClient {
  clientCode: string;
  clientName: string;
  pickupAddress: string;
  requests: PickupRequest[];
}

export const DriverDashboard: React.FC<DriverDashboardProps> = ({
  user,
  requests,
  onConfirmPickup,
  onReportIncident,
}) => {
  const [activeTab, setActiveTab] = useState<"MAP" | "CARGO">("MAP");
  const [selectedClientKey, setSelectedClientKey] = useState<string | null>(
    null,
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showIncidentModal, setShowIncidentModal] = useState<string | null>(
    null,
  );

  const [validationItems, setValidationItems] = useState<
    (PickupItem & {
      collectedQuantity: number;
      validated: boolean;
      maxAllowed: number;
    })[]
  >([]);

  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null);
  const [incidentReason, setIncidentReason] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  // ✅ SOLO lo asignado al chofer logueado
  const assignedRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === PickupStatus.ASSIGNED &&
          (r.driverUserId ?? "").toLowerCase() === user.id.toLowerCase(),
      ),
    [requests, user.id],
  );

  const groupedClients = useMemo(() => {
    const groups: Record<string, GroupedClient> = {};
    assignedRequests.forEach((req) => {
      const key = `${req.clientCode}-${req.pickupAddress}`;
      if (!groups[key]) {
        groups[key] = {
          clientCode: req.clientCode,
          clientName: req.clientName,
          pickupAddress: req.pickupAddress,
          requests: [],
        };
      }
      groups[key].requests.push(req);
    });
    return groups;
  }, [assignedRequests]);

  const truckCargo = useMemo(() => {
    const cargo: Record<string, number> = {};
    assignedRequests.forEach((req) => {
      req.items.forEach((it) => {
        const qty = it.requestedQuantity || it.quantity;
        cargo[it.code] = (cargo[it.code] || 0) + qty;
      });
    });
    return Object.entries(cargo).map(([code, qty]) => ({ code, qty }));
  }, [assignedRequests]);

  const taskToValidate = selectedTaskId
    ? assignedRequests.find((r) => r.id === selectedTaskId)
    : null;

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEvidenceFile(file);

    const reader = new FileReader();
    reader.onloadend = () => setEvidencePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const openValidation = (task: PickupRequest) => {
    setSelectedTaskId(task.id);
    setEvidenceFile(null);
    setValidationItems(
      task.items.map((it) => ({
        ...it,
        validated: false,
        collectedQuantity: it.requestedQuantity || it.quantity || 0,
        maxAllowed:
          it.requestedQuantity !== undefined
            ? it.requestedQuantity
            : it.quantity,
      })),
    );
  };

  const adjustQuantity = (idx: number, delta: number) => {
    const next = [...validationItems];
    const item = next[idx];
    const newQty = Math.max(
      0,
      Math.min(item.maxAllowed, item.collectedQuantity + delta),
    );
    next[idx].collectedQuantity = newQty;
    next[idx].validated = true;
    setValidationItems(next);
  };

  const allValidated =
    validationItems.length > 0 &&
    validationItems.every((it) => it.validated) &&
    evidenceFile !== null;

  const handleFinalConfirm = () => {
    if (!taskToValidate || !allValidated || !evidenceFile) return;

    onConfirmPickup(
      taskToValidate.id,
      validationItems.map((it) => ({
        code: it.code,
        quantity: it.collectedQuantity,
        validated: true,
      })),
      evidenceFile,
    );

    setSelectedTaskId(null);
  };

  // ✅ VISTA VALIDACIÓN
  if (taskToValidate) {
    return (
      <div className="flex flex-col h-full bg-zinc-50 dark:bg-carbone-charcoal">
        <header className="p-4 bg-white dark:bg-zinc-900 flex items-center gap-4 shrink-0 shadow-md border-b-2 border-carbone-teal">
          <button
            onClick={() => setSelectedTaskId(null)}
            className="p-3 bg-zinc-100 dark:bg-white/5 rounded-2xl"
          >
            ←
          </button>
          <div className="flex-1">
            <h2 className="text-sm font-black uppercase italic leading-none">
              {taskToValidate.id}
            </h2>
            <p className="text-[10px] font-black text-carbone-teal uppercase tracking-widest mt-1">
              Evidencia y Conteo
            </p>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <section className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-md">
            <h3 className="text-[10px] font-black uppercase text-zinc-400 mb-3 italic">
              1. Foto de la Mercancía
            </h3>

            <div
              onClick={() => photoInputRef.current?.click()}
              className={`h-48 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden ${
                evidenceFile
                  ? "border-emerald-500"
                  : "border-zinc-300 dark:border-zinc-700"
              }`}
            >
              {evidenceFile ? (
                <img
                  src={evidenceFile}
                  className="w-full h-full object-cover"
                  alt="Evidencia"
                />
              ) : (
                <div className="text-center p-6">
                  <p className="text-[9px] font-black uppercase text-zinc-400">
                    Capturar Foto Obligatoria
                  </p>
                </div>
              )}
            </div>

            <input
              type="file"
              ref={photoInputRef}
              onChange={handlePhotoCapture}
              accept="image/*"
              capture="environment"
              className="hidden"
            />
          </section>

          <h3 className="text-[10px] font-black uppercase text-zinc-400 mb-1 italic pl-2">
            2. Validar Unidades
          </h3>

          <div className="space-y-3">
            {validationItems.map((it, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 flex justify-between items-center"
              >
                <div>
                  <p className="text-xs font-black uppercase italic">
                    {it.code}
                  </p>
                  <p className="text-[9px] text-zinc-400 font-bold">
                    Máx: {it.maxAllowed}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => adjustQuantity(idx, -1)}
                    className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800"
                  >
                    -
                  </button>
                  <span className="text-lg font-black w-8 text-center">
                    {it.collectedQuantity}
                  </span>
                  <button
                    onClick={() => adjustQuantity(idx, 1)}
                    className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="p-6 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 shrink-0">
          <button
            disabled={!allValidated}
            onClick={handleFinalConfirm}
            className={`w-full py-4 rounded-2xl font-black uppercase text-[10px] ${
              allValidated
                ? "bg-carbone-teal text-carbone-charcoal"
                : "bg-zinc-200 text-zinc-400"
            }`}
          >
            Confirmar Recolecta Física
          </button>
        </footer>
      </div>
    );
  }

  // ✅ VISTA PRINCIPAL
  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-carbone-charcoal overflow-hidden">
      <header className="shrink-0 p-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-black italic uppercase leading-none text-carbone-charcoal dark:text-white">
            Ruta de Hoy
          </h1>
          <p className="text-[9px] text-carbone-teal font-black uppercase mt-1 tracking-widest">
            {user.name}
          </p>
        </div>

        <div className="flex bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
          <button
            onClick={() => setActiveTab("MAP")}
            className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase ${
              activeTab === "MAP"
                ? "bg-white dark:bg-zinc-800 text-carbone-teal"
                : "text-zinc-400"
            }`}
          >
            Paradas
          </button>
          <button
            onClick={() => setActiveTab("CARGO")}
            className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase ${
              activeTab === "CARGO"
                ? "bg-white dark:bg-zinc-800 text-carbone-teal"
                : "text-zinc-400"
            }`}
          >
            Carga
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "MAP" && (
          <div className="space-y-4">
            {(Object.entries(groupedClients) as [string, GroupedClient][]).map(
              ([key, group]) => (
                <div
                  key={key}
                  className="bg-white dark:bg-zinc-900 p-5 rounded-[2.5rem] border"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1 pr-4">
                      <h3 className="text-base font-black uppercase italic leading-none mb-1">
                        {group.clientName}
                      </h3>
                      <p className="text-[10px] font-bold text-zinc-400">
                        {group.pickupAddress}
                      </p>
                    </div>
                    <span className="bg-carbone-teal/10 text-carbone-teal px-3 py-1 rounded-full text-[9px] font-black">
                      {group.requests.length} TKTS
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.requests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border"
                      >
                        <span className="text-[10px] font-black uppercase italic text-zinc-500">
                          {req.id}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowIncidentModal(req.id)}
                            className="px-3 py-2 bg-carbone-red/10 text-carbone-red rounded-xl text-[8px] font-black uppercase"
                          >
                            Fallo
                          </button>
                          <button
                            onClick={() => openValidation(req)}
                            className="px-3 py-2 bg-carbone-teal text-carbone-charcoal rounded-xl text-[8px] font-black uppercase"
                          >
                            Recolectar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ),
            )}

            {Object.keys(groupedClients).length === 0 && (
              <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
                No hay paradas asignadas
              </div>
            )}
          </div>
        )}

        {activeTab === "CARGO" && (
          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] border overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 dark:bg-zinc-950/50 text-[7px] font-black uppercase text-zinc-400 border-b">
                <tr>
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4 text-center">Total</th>
                </tr>
              </thead>
              <tbody>
                {truckCargo.map((item) => (
                  <tr key={item.code} className="border-b">
                    <td className="px-6 py-4 font-black text-xs uppercase italic">
                      {item.code}
                    </td>
                    <td className="px-6 py-4 text-center font-black text-carbone-teal text-sm">
                      {item.qty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {truckCargo.length === 0 && (
              <div className="p-10 text-center opacity-30 italic font-black uppercase text-[10px]">
                Sin carga pendiente
              </div>
            )}
          </div>
        )}
      </div>

      {showIncidentModal && (
        <div className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-sm p-8 rounded-[2.5rem] shadow-2xl border-2 border-carbone-red/50">
            <h3 className="text-base font-black text-carbone-red uppercase italic mb-4">
              Reportar Incidente
            </h3>

            <textarea
              value={incidentReason}
              onChange={(e) => setIncidentReason(e.target.value)}
              placeholder="Motivo del fallo..."
              className="w-full p-4 bg-zinc-50 dark:bg-zinc-950 border rounded-2xl text-[11px] font-bold outline-none h-32 mb-4"
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowIncidentModal(null);
                  setIncidentReason("");
                }}
                className="flex-1 py-4 text-[10px] font-black uppercase text-zinc-400"
              >
                Cancelar
              </button>

              <button
                disabled={!incidentReason.trim()}
                onClick={() => {
                  if (onReportIncident)
                    onReportIncident(showIncidentModal, incidentReason);
                  setShowIncidentModal(null);
                  setIncidentReason("");
                }}
                className="flex-1 py-4 bg-carbone-red text-white rounded-2xl font-black uppercase text-[10px] disabled:opacity-50"
              >
                Reportar Fallo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
