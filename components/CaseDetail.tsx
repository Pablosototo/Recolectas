// CaseDetail.tsx
import React, { useMemo, useRef, useState } from "react";
import { PickupRequest, PickupStatus, User, UserRole } from "../types";
import { Badge } from "./Badge";
import { TECH_REASONS } from "../constants";
import {
  uploadPickupDocument,
  resolvePhotoUrl,
} from "../src/services/pickupsApi";

interface CaseDetailProps {
  request: PickupRequest;
  onClose: () => void;
  onEdit?: () => void;

  isAdmin?: boolean;
  isCoordinator?: boolean;
  isServiceTech?: boolean;
  isAuxVentas?: boolean;
  isCashier?: boolean;
  isDriver?: boolean;

  users?: User[];

  onApprove?: () => void;
  onReject?: (reason: string) => void;

  onFinalClose?: (
    obs: string,
    solution: string,
    creditNotePhotoUrl?: string,
    creditNoteNumber?: string,
  ) => void;

  onCoordinatorValidate?: (obs: string) => void;
  onCoordinatorReschedule?: () => void;
  onCoordinatorEscalate?: (obs: string) => void;

  onTechReceive?: (workshopNumber: string) => void;

  onSendToCashier?: (cashierId: string, instructions?: string) => void;

  onSendToWorkshop?: () => void;
  onSendToCashierDirect?: () => void;
  onCloseIncident?: (obs?: string) => void;

  onAddInvoicePhoto?: (photoUrl: string) => void;
  onAddPickupPhoto?: (photoUrl: string) => void;
  onMarkPickedUp?: () => void;

  onAdminFinalize?: (comment?: string) => void;
}

export const CaseDetail: React.FC<CaseDetailProps> = ({
  request,
  onClose,
  onEdit,
  isAdmin,
  isCoordinator,
  isServiceTech,
  isAuxVentas,
  isCashier,
  isDriver,
  users = [],
  onApprove,
  onReject,
  onFinalClose,
  onCoordinatorValidate,
  onCoordinatorReschedule,
  onCoordinatorEscalate,
  onTechReceive,
  onSendToCashier,
  onSendToWorkshop,
  onSendToCashierDirect,
  onCloseIncident,
  onAddInvoicePhoto,
  onAddPickupPhoto,
  onMarkPickedUp,
  onAdminFinalize,
}) => {
  const [showActionInput, setShowActionInput] = useState<
    | "REJECT"
    | "CLOSE"
    | "VALIDATE"
    | "VALIDATE_FAILED"
    | "TECH_RECEIVE"
    | "ASSIGN_CASHIER"
    | "UPLOAD_INVOICE"
    | "UPLOAD_PICKUP"
    | "ESCALATE"
    | "CLOSE_WITHOUT_NC"
    | "FINAL_ADMIN_CLOSE"
    | "CLOSE_INCIDENT"
    | null
  >(null);

  const [actionText, setActionText] = useState("");
  const [creditNoteNum, setCreditNoteNum] = useState("");
  const [solutionType, setSolutionType] = useState("01.- NOTA DE CREDITO");
  const [selectedCashierId, setSelectedCashierId] = useState("");

  const [creditNotePhotoUrl, setCreditNotePhotoUrl] = useState<string>("");
  const [invoicePhotoUrl, setInvoicePhotoUrl] = useState<string>("");
  const [pickupPhotoUrl, setPickupPhotoUrl] = useState<string>("");

  const invoiceInputRef = useRef<HTMLInputElement>(null);
  const pickupInputRef = useRef<HTMLInputElement>(null);

  const [viewingPhoto, setViewingPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const cashiers = useMemo(
    () => users.filter((u) => u.role === UserRole.CASHIER),
    [users],
  );

  const isWarranty = useMemo(
    () => TECH_REASONS.includes(request.returnReason),
    [request.returnReason],
  );

const canOperationalDecision = !!isAdmin;

  const openCloseModal = () => {
    setCreditNotePhotoUrl(
      request.creditNotePhotoUrl || request.creditNotePhoto || "",
    );
    setShowActionInput("CLOSE");
  };

  const handleAction = () => {
    if (showActionInput === "REJECT" && onReject) onReject(actionText);
    if (showActionInput === "CLOSE" && onFinalClose) {
      onFinalClose(actionText, solutionType, creditNotePhotoUrl, creditNoteNum);
    }
    if (showActionInput === "CLOSE_WITHOUT_NC" && onFinalClose) {
      onFinalClose(actionText, "CERRADO SIN NOTA DE CREDITO", "", "N/A");
    }
    if (showActionInput === "FINAL_ADMIN_CLOSE" && onAdminFinalize) {
      onAdminFinalize(actionText);
    }
    if (showActionInput === "VALIDATE" && onCoordinatorValidate) {
      onCoordinatorValidate(actionText);
    }
    if (showActionInput === "VALIDATE_FAILED" && onCoordinatorValidate) {
      onCoordinatorValidate(actionText);
    }
    if (showActionInput === "ESCALATE" && onCoordinatorEscalate) {
      onCoordinatorEscalate(actionText);
    }
    if (showActionInput === "TECH_RECEIVE" && onTechReceive) {
      onTechReceive(actionText);
    }
    if (showActionInput === "ASSIGN_CASHIER" && onSendToCashier) {
      onSendToCashier(selectedCashierId, actionText);
    }
    if (showActionInput === "CLOSE_INCIDENT" && onCloseIncident) {
      onCloseIncident(actionText);
    }

    setShowActionInput(null);
    setActionText("");
    setCreditNoteNum("");
    setSelectedCashierId("");
  };

  const MAX_MB = 1;
  const MAX_BYTES = MAX_MB * 1024 * 1024;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  const invoiceFromRequest =
    invoicePhotoUrl || request.invoicePhotoUrl || request.invoicePhoto || "";
  const pickupFromRequest =
    pickupPhotoUrl || request.pickupPhotoUrl || request.pickupPhoto || "";
  const creditFromRequest =
    creditNotePhotoUrl ||
    request.creditNotePhotoUrl ||
    request.creditNotePhoto ||
    "";

  const canUploadInvoice =
    !!onAddInvoicePhoto &&
    (isAdmin ||
      isAuxVentas ||
      request.status === PickupStatus.PENDING_INVOICE ||
      request.status === PickupStatus.REJECTED ||
      request.status === PickupStatus.PENDING_APPROVAL);

  const canUploadPickupEvidence =
    !!onAddPickupPhoto && (isAdmin || isCoordinator || isDriver);

  const canMarkPickedUp =
    !!onMarkPickedUp &&
    (isCoordinator || isDriver || isAdmin) &&
    (request.status === PickupStatus.PENDING_ASSIGNMENT ||
      request.status === PickupStatus.ASSIGNED) &&
    !!pickupFromRequest;

  const handleInvoiceUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setUploadError("");

    if (file.size > MAX_BYTES) {
      setUploadError(`La imagen no puede superar ${MAX_MB} MB.`);
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      setUploadError("Formato no permitido. Use JPG, PNG o WEBP.");
      return;
    }

    const pickupRequestId = request.id;
    if (!pickupRequestId) {
      setUploadError("No se encontró id (PickupRequestId) en el request.");
      return;
    }

    setUploading(true);
    try {
      const { photoUrl } = await uploadPickupDocument(
        pickupRequestId,
        "INVOICE",
        file,
      );

      setInvoicePhotoUrl(photoUrl);
      onAddInvoicePhoto?.(photoUrl);
      setShowActionInput(null);
    } catch (err: any) {
      setUploadError(err?.message ?? "Error subiendo la imagen.");
    } finally {
      setUploading(false);
    }
  };

  const handlePickupUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setUploadError("");

    if (file.size > MAX_BYTES) {
      setUploadError(`La imagen no puede superar ${MAX_MB} MB.`);
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      setUploadError("Formato no permitido. Use JPG, PNG o WEBP.");
      return;
    }

    const pickupRequestId = request.id;
    if (!pickupRequestId) {
      setUploadError("No se encontró id del caso.");
      return;
    }

    setUploading(true);
    try {
      const { photoUrl } = await uploadPickupDocument(
        pickupRequestId,
        "PICKUP",
        file,
      );

      setPickupPhotoUrl(photoUrl);
      onAddPickupPhoto?.(photoUrl);
      setShowActionInput(null);
    } catch (err: any) {
      setUploadError(err?.message ?? "Error subiendo la evidencia.");
    } finally {
      setUploading(false);
    }
  };

  const modalTitle =
    showActionInput === "UPLOAD_INVOICE"
      ? "Documento de Factura"
      : showActionInput === "UPLOAD_PICKUP"
        ? "Evidencia de Recolecta"
        : showActionInput === "CLOSE"
          ? "Cierre de Caso"
          : showActionInput === "VALIDATE"
            ? "Validar Caso"
            : showActionInput === "VALIDATE_FAILED"
              ? "Validar Fallo"
              : showActionInput === "ESCALATE"
                ? "Escalar Caso"
                : showActionInput === "CLOSE_INCIDENT"
                  ? "Cerrar Incidencia"
                  : "Observaciones";

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-zinc-50 dark:bg-carbone-charcoal w-full max-w-2xl max-h-[95vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border border-zinc-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {viewingPhoto && (
          <div
            className="fixed inset-0 z-[300] bg-black/95 flex items-center justify-center p-4 animate-in fade-in"
            onClick={() => setViewingPhoto(null)}
          >
            <img
              src={resolvePhotoUrl(viewingPhoto)}
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
              alt="Preview"
            />
            <button className="absolute top-6 right-6 text-white bg-white/10 hover:bg-white/20 p-4 rounded-full transition-all">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        )}

        {showActionInput && (
          <div className="absolute inset-0 z-[100] bg-white/95 dark:bg-zinc-900/95 flex items-center justify-center p-6 overflow-y-auto">
            <div className="bg-white dark:bg-carbone-charcoal w-full max-w-sm p-8 rounded-[3rem] border-2 border-carbone-teal shadow-2xl space-y-5 animate-in zoom-in-95">
              <p className="text-[10px] font-black uppercase text-carbone-teal tracking-widest italic text-center">
                {modalTitle}
              </p>

              {uploadError && (
                <div className="text-[10px] font-black text-red-600 bg-red-50 border border-red-200 p-3 rounded-2xl">
                  {uploadError}
                </div>
              )}

              {uploading && (
                <div className="text-[10px] font-black text-zinc-500 text-center">
                  Subiendo...
                </div>
              )}

              {showActionInput === "UPLOAD_INVOICE" ? (
                <div className="space-y-4">
                  <div
                    onClick={() =>
                      !uploading && invoiceInputRef.current?.click()
                    }
                    className="h-40 bg-zinc-100 dark:bg-zinc-950 rounded-2xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center cursor-pointer hover:border-carbone-teal transition-colors"
                  >
                    {invoiceFromRequest ? (
                      <img
                        src={resolvePhotoUrl(invoiceFromRequest)}
                        className="h-full object-contain p-2"
                        alt="Factura cargada"
                      />
                    ) : (
                      <div className="text-center">
                        <p className="text-[9px] font-black uppercase text-zinc-400">
                          Subir Factura (Máx {MAX_MB}MB)
                        </p>
                      </div>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={invoiceInputRef}
                    onChange={handleInvoiceUpload}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />

                  <p className="text-[10px] font-bold text-zinc-500 italic">
                    Puede adjuntar o reemplazar la factura del caso.
                  </p>
                </div>
              ) : showActionInput === "UPLOAD_PICKUP" ? (
                <div className="space-y-4">
                  <div
                    onClick={() =>
                      !uploading && pickupInputRef.current?.click()
                    }
                    className="h-40 bg-zinc-100 dark:bg-zinc-950 rounded-2xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center cursor-pointer hover:border-carbone-teal transition-colors"
                  >
                    {pickupFromRequest ? (
                      <img
                        src={resolvePhotoUrl(pickupFromRequest)}
                        className="h-full object-contain p-2"
                        alt="Evidencia cargada"
                      />
                    ) : (
                      <div className="text-center">
                        <p className="text-[9px] font-black uppercase text-zinc-400">
                          Subir Evidencia (Máx {MAX_MB}MB)
                        </p>
                      </div>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={pickupInputRef}
                    onChange={handlePickupUpload}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />

                  <p className="text-[10px] font-bold text-zinc-500 italic">
                    Puede adjuntar o reemplazar la evidencia de recolecta.
                  </p>
                </div>
              ) : showActionInput === "ASSIGN_CASHIER" ? (
                <div className="space-y-4">
                  <select
                    value={selectedCashierId}
                    onChange={(e) => setSelectedCashierId(e.target.value)}
                    className="w-full p-4 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-[11px] font-bold outline-none"
                  >
                    <option value="">Seleccione caja...</option>
                    {cashiers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <textarea
                    className="w-full p-4 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-[11px] font-bold outline-none h-24"
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                    placeholder="Instrucciones opcionales..."
                  />
                </div>
              ) : (
                <textarea
                  autoFocus
                  className="w-full p-4 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-[11px] font-bold outline-none h-32"
                  value={actionText}
                  onChange={(e) => setActionText(e.target.value)}
                />
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowActionInput(null)}
                  className="flex-1 py-4 text-[10px] font-black uppercase text-zinc-500"
                  disabled={uploading}
                >
                  Cancelar
                </button>

                {showActionInput !== "UPLOAD_INVOICE" &&
                  showActionInput !== "UPLOAD_PICKUP" && (
                    <button
                      onClick={handleAction}
                      disabled={
                        uploading ||
                        (showActionInput === "ASSIGN_CASHIER" &&
                          !selectedCashierId)
                      }
                      className="flex-1 py-4 text-[10px] font-black uppercase rounded-2xl text-white bg-carbone-teal disabled:opacity-50 shadow-lg"
                    >
                      Confirmar
                    </button>
                  )}
              </div>
            </div>
          </div>
        )}

        <header className="px-8 py-5 bg-white dark:bg-zinc-900 border-b flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-black text-carbone-teal italic tracking-tighter leading-none">
              {request.requestCode}
            </span>
            <Badge status={request.status} />
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={onEdit}
                className="flex items-center gap-2 px-4 py-2 bg-carbone-teal text-carbone-charcoal rounded-xl font-black uppercase text-[10px] shadow-sm hover:scale-105 transition-all"
              >
                Editar
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2.5 bg-zinc-100 dark:bg-white/5 rounded-xl hover:text-carbone-red transition-all"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <section className="space-y-2">
            <div className="grid grid-cols-1 gap-4 items-start">
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4">
                <p className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.3em] italic">
                  Información
                </p>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[8px] font-black uppercase text-zinc-400 tracking-widest">
                      Cliente
                    </p>
                    <p className="text-[11px] font-black uppercase italic text-carbone-charcoal dark:text-white truncate">
                      {request.clientName || "—"}
                    </p>
                    <p className="text-[9px] font-bold text-zinc-500 truncate">
                      {request.clientCode || ""}
                    </p>
                  </div>

                  <div>
                    <p className="text-[8px] font-black uppercase text-zinc-400 tracking-widest">
                      Factura
                    </p>
                    <p className="text-[11px] font-black uppercase italic text-carbone-charcoal dark:text-white">
                      {request.invoiceNumber || "—"}
                    </p>
                    <p className="text-[9px] font-bold text-zinc-500">
                      {(request.invoiceDate || "").slice(0, 10)}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-[8px] font-black uppercase text-zinc-400 tracking-widest">
                      Dirección
                    </p>
                    <p className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                      {request.pickupAddress || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[8px] font-black uppercase text-zinc-400 tracking-widest mb-2">
                    Documentos del Caso
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-zinc-50 dark:bg-zinc-950 rounded-2xl border p-2">
                      <p className="text-[8px] font-black uppercase text-zinc-400 mb-2">
                        Factura
                      </p>

                      {invoiceFromRequest ? (
                        <button
                          type="button"
                          onClick={() => setViewingPhoto(invoiceFromRequest)}
                          className="w-full"
                        >
                          <img
                            src={resolvePhotoUrl(invoiceFromRequest)}
                            className="w-full h-24 object-cover rounded-xl border"
                            alt="Factura"
                          />
                        </button>
                      ) : (
                        <div className="w-full h-24 rounded-xl border border-dashed flex items-center justify-center text-[8px] font-black text-zinc-400 uppercase">
                          Sin factura
                        </div>
                      )}
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-950 rounded-2xl border p-2">
                      <p className="text-[8px] font-black uppercase text-zinc-400 mb-2">
                        Evidencia
                      </p>

                      {pickupFromRequest ? (
                        <button
                          type="button"
                          onClick={() => setViewingPhoto(pickupFromRequest)}
                          className="w-full"
                        >
                          <img
                            src={resolvePhotoUrl(pickupFromRequest)}
                            className="w-full h-24 object-cover rounded-xl border"
                            alt="Evidencia de recolecta"
                          />
                        </button>
                      ) : (
                        <div className="w-full h-24 rounded-xl border border-dashed flex items-center justify-center text-[8px] font-black text-zinc-400 uppercase">
                          Sin evidencia
                        </div>
                      )}
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-950 rounded-2xl border p-2">
                      <p className="text-[8px] font-black uppercase text-zinc-400 mb-2">
                        Nota Crédito
                      </p>

                      {creditFromRequest ? (
                        <button
                          type="button"
                          onClick={() => setViewingPhoto(creditFromRequest)}
                          className="w-full"
                        >
                          <img
                            src={resolvePhotoUrl(creditFromRequest)}
                            className="w-full h-24 object-cover rounded-xl border"
                            alt="Nota de crédito"
                          />
                        </button>
                      ) : (
                        <div className="w-full h-24 rounded-xl border border-dashed flex items-center justify-center text-[8px] font-black text-zinc-400 uppercase">
                          Sin nota
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="p-6 bg-zinc-100 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 space-y-3 shrink-0">
          {canUploadInvoice && (
            <button
              onClick={() => {
                setInvoicePhotoUrl(invoiceFromRequest);
                setShowActionInput("UPLOAD_INVOICE");
              }}
              className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-[0.98] transition-all"
            >
              {invoiceFromRequest ? "Cambiar Factura" : "Adjuntar Factura"}
            </button>
          )}

          {canUploadPickupEvidence && (
            <button
              onClick={() => {
                setPickupPhotoUrl(pickupFromRequest);
                setShowActionInput("UPLOAD_PICKUP");
              }}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-indigo-800 active:scale-[0.98] transition-all"
            >
              {pickupFromRequest ? "Cambiar Evidencia" : "Adjuntar Evidencia"}
            </button>
          )}

          {canMarkPickedUp && (
            <button
              onClick={() => onMarkPickedUp?.()}
              className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-emerald-800 active:scale-[0.98] transition-all"
            >
              Marcar Recolectado
            </button>
          )}

          {isCashier && request.status === PickupStatus.PENDING_CASHIER && (
            <button
              onClick={openCloseModal}
              className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-[0.98] transition-all"
            >
              Generar Nota de Crédito
            </button>
          )}

          {isAdmin && request.status === PickupStatus.PENDING_APPROVAL && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onApprove?.()}
                className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-[0.98] transition-all"
              >
                Aprobar
              </button>

              <button
                onClick={() => setShowActionInput("REJECT")}
                className="w-full py-4 bg-carbone-red text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-red-900 active:scale-[0.98] transition-all"
              >
                Rechazar
              </button>
            </div>
          )}

          {canOperationalDecision &&
            request.status === PickupStatus.PICKED_UP && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  onClick={() => setShowActionInput("VALIDATE")}
                  className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-[0.98] transition-all"
                >
                  Validar
                </button>

                <button
                  onClick={() => onSendToWorkshop?.()}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-indigo-800 active:scale-[0.98] transition-all"
                >
                  Enviar a Taller
                </button>

                <button
                  onClick={() => onSendToCashierDirect?.()}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-emerald-800 active:scale-[0.98] transition-all"
                >
                  Enviar a Caja
                </button>
              </div>
            )}

          {canOperationalDecision &&
            request.status === PickupStatus.FAILED_PICKUP && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  onClick={() => onCoordinatorReschedule?.()}
                  className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-[0.98] transition-all"
                >
                  Reprogramar
                </button>

                <button
                  onClick={() => setShowActionInput("ESCALATE")}
                  className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-amber-700 active:scale-[0.98] transition-all"
                >
                  Escalar
                </button>

                <button
                  onClick={() => setShowActionInput("VALIDATE_FAILED")}
                  className="w-full py-4 bg-zinc-700 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-zinc-900 active:scale-[0.98] transition-all"
                >
                  Validar Fallo
                </button>
              </div>
            )}

          <button
            onClick={onClose}
            className="w-full py-3 bg-white dark:bg-zinc-800 text-[9px] font-black uppercase rounded-2xl border border-zinc-200 dark:border-zinc-700 active:scale-95 transition-all text-zinc-500"
          >
            Cerrar Detalle
          </button>
        </footer>
      </div>
    </div>
  );
};
