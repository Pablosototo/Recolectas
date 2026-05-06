// SellerDashboard.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { PickupRequest, ReturnReasonOption, User } from "../types";
import { UserRole, PickupStatus } from "../types";
import { Badge } from "./Badge";
import { StatusSummary } from "./StatusSummary";
import { CaseDetail } from "./CaseDetail";

interface SellerDashboardProps {
  user: User;
  requests: PickupRequest[];
  reasonsOptions: ReturnReasonOption[];
  onSubmit: (req: any) => void;
  onEdit: (id: string, updates: any) => void;
}

type FormStep = "CLIENT" | "INVOICE" | "PICKUP";
type ViewMode = "DASHBOARD" | "RESULTS";

type SellerItemRow = {
  uid: string;
  itemCode: string;
  requestedQuantity: number;
};

const SellerDashboard: React.FC<SellerDashboardProps> = ({
  user,
  requests,
  reasonsOptions,
  onSubmit,
  onEdit,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>("DASHBOARD");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PickupRequest | null>(
    null,
  );

  const [drillDownStatus, setDrillDownStatus] = useState<
    PickupStatus | "ALL" | null
  >(null);
  const [currentStep, setCurrentStep] = useState<FormStep>("CLIENT");
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);

  const [selectedCaseForDetail, setSelectedCaseForDetail] =
    useState<PickupRequest | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const invoicePhotoRef = useRef<HTMLInputElement>(null);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);

  const safeReasons = useMemo<ReturnReasonOption[]>(
    () => (Array.isArray(reasonsOptions) ? reasonsOptions : []),
    [reasonsOptions],
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!selectedCaseForDetail) return;
    const updated = (requests ?? []).find(
      (r) => r.id === selectedCaseForDetail.id,
    );
    if (updated) setSelectedCaseForDetail(updated);
  }, [requests, selectedCaseForDetail]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    (requests ?? []).forEach((r) => {
      const key = String((r as any).status ?? "UNKNOWN");
      c[key] = (c[key] ?? 0) + 1;
    });
    return c as any;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const status =
      drillDownStatus === null || drillDownStatus === "ALL"
        ? "ALL"
        : drillDownStatus;

    let base =
      status === "ALL"
        ? (requests ?? [])
        : (requests ?? []).filter((r) => r.status === status);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      base = base.filter(
        (r) =>
          (r.clientName ?? "").toLowerCase().includes(q) ||
          (r.invoiceNumber ?? "").toLowerCase().includes(q) ||
          (r.requestCode ?? "").toLowerCase().includes(q) ||
          (r.id ?? "").toLowerCase().includes(q),
      );
    }

    return base;
  }, [requests, drillDownStatus, searchQuery]);

  useEffect(() => {
    if (isMobile && searchQuery.trim().length > 0 && viewMode === "DASHBOARD") {
      setViewMode("RESULTS");
    }
  }, [searchQuery, isMobile, viewMode]);

  const handleStatusSelect = (s: PickupStatus | "ALL") => {
    setDrillDownStatus(s === "ALL" ? null : s);
    if (isMobile) setViewMode("RESULTS");
  };

  const handleGoBack = () => {
    setViewMode("DASHBOARD");
    setSearchQuery("");
    setDrillDownStatus(null);
  };

  const makeUid = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `row-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const getInitialFormState = () => ({
    clientCode: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    pickupAddress:
      user.role === UserRole.DESPACHO ? "ENTREGA DIRECTA EN DESPACHO" : "",
    invoiceNumber: "",
    invoiceDate: "",
    reasonId: null as number | null,
    items: [
      { uid: makeUid(), itemCode: "", requestedQuantity: 1 },
    ] as SellerItemRow[],
  });

  const [formData, setFormData] = useState(getInitialFormState());

  const resetForm = () => {
    setFormData(getInitialFormState());
    setInvoiceFile(null);
    if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";
    setIsFormOpen(false);
    setEditingRequest(null);
    setCurrentStep("CLIENT");
  };

  const openEdit = (req: PickupRequest) => {
    setEditingRequest(req);

    const invoiceDateForInput =
      typeof req.invoiceDate === "string" && req.invoiceDate.includes("T")
        ? req.invoiceDate.slice(0, 10)
        : (req.invoiceDate ?? "").toString().slice(0, 10);

    const normalizedItems =
      (req.items ?? [])
        .map((it: any) => {
          const rawCode = it?.code ?? it?.itemCode ?? it?.ItemCode ?? "";
          const code = String(rawCode).trim();

          const rq =
            it?.requestedQuantity ??
            it?.RequestedQuantity ??
            it?.quantity ??
            it?.Quantity ??
            1;

          const requestedQuantity = Number(rq);

          return {
            uid: makeUid(),
            itemCode: code,
            requestedQuantity:
              Number.isFinite(requestedQuantity) && requestedQuantity > 0
                ? requestedQuantity
                : 1,
          };
        })
        .filter((x) => x.itemCode.length > 0) ?? [];

    setFormData({
      clientCode: req.clientCode ?? "",
      clientName: req.clientName ?? "",
      clientEmail: req.clientEmail ?? "",
      clientPhone: req.clientPhone ?? "",
      pickupAddress: req.pickupAddress ?? "",
      invoiceNumber: req.invoiceNumber ?? "",
      invoiceDate: invoiceDateForInput,
      reasonId: (req as any).reasonId ?? null,
      items: normalizedItems.length
        ? normalizedItems
        : [{ uid: makeUid(), itemCode: "", requestedQuantity: 1 }],
    });

    setInvoiceFile(null);
    if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";

    setIsFormOpen(true);
    setCurrentStep("CLIENT");
  };

  const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhone = (phone: string) => /^\d{4}-\d{4}$/.test(phone);

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 8);
    const formatted =
      cleaned.length > 4
        ? `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`
        : cleaned;
    setFormData((prev) => ({ ...prev, clientPhone: formatted }));
  };

  const handleInvoiceFileChange = (file: File | null) => {
    if (!file) {
      setInvoiceFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    const maxSizeBytes = 2 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      alert("La factura debe ser JPG, PNG o PDF.");
      if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";
      setInvoiceFile(null);
      return;
    }

    if (file.size > maxSizeBytes) {
      alert("La factura no debe superar 2 MB.");
      if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";
      setInvoiceFile(null);
      return;
    }

    setInvoiceFile(file);
  };

  const isStep1Valid = () =>
    formData.clientCode.trim() &&
    formData.clientName.trim() &&
    isValidEmail(formData.clientEmail) &&
    isValidPhone(formData.clientPhone) &&
    formData.pickupAddress.trim();

  const isStep2Valid = () =>
    formData.invoiceNumber.trim() && formData.invoiceDate.trim();

  const isStep3Valid = () =>
    formData.items.length > 0 &&
    formData.items.every((it) => (it.itemCode ?? "").trim().length > 0);

  const isFormValid = () =>
    Boolean(isStep1Valid() && isStep2Valid() && isStep3Valid());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;

    const cleanItems = (formData.items ?? [])
      .filter((x) => x.itemCode && x.itemCode.trim())
      .map((x) => ({
        code: x.itemCode.trim().toUpperCase(),
        requestedQuantity:
          Number(x.requestedQuantity) <= 0 ? 1 : Number(x.requestedQuantity),
        quantity: 0,
      }));

    if (editingRequest) {
      onEdit(editingRequest.id, {
        clientCode: formData.clientCode,
        clientName: formData.clientName,
        clientEmail: formData.clientEmail,
        clientPhone: formData.clientPhone,
        pickupAddress: formData.pickupAddress,
        invoiceNumber: formData.invoiceNumber,
        invoiceDate: formData.invoiceDate
          ? `${formData.invoiceDate}T00:00:00`
          : undefined,
        reasonId: formData.reasonId ?? undefined,
        items: cleanItems.length ? (cleanItems as any) : undefined,
        invoiceFile: invoiceFile ?? undefined,
      });
    } else {
      onSubmit({
        clientCode: formData.clientCode,
        clientName: formData.clientName,
        clientEmail: formData.clientEmail,
        clientPhone: formData.clientPhone,
        pickupAddress: formData.pickupAddress,
        invoiceNumber: formData.invoiceNumber,
        invoiceDate: formData.invoiceDate
          ? `${formData.invoiceDate}T00:00:00`
          : undefined,
        reasonId: formData.reasonId ?? null,
        items: cleanItems.length ? (cleanItems as any) : undefined,
        invoiceFile: invoiceFile ?? undefined,
      });
    }

    resetForm();
  };

  const renderDashboard = () => (
    <div className="flex flex-col h-full overflow-y-auto px-4 pb-10">
      <div className="max-w-[1600px] mx-auto w-full space-y-6">
        <header className="py-6 flex items-center justify-between gap-4">
          <h1 className="text-base md:text-2xl font-black italic uppercase text-carbone-charcoal dark:text-white leading-none">
            {user.role === UserRole.DESPACHO
              ? "Registro Bodega"
              : "Mis Solicitudes"}
          </h1>
          <button
            onClick={() => {
              setEditingRequest(null);
              setFormData(getInitialFormState());
              setInvoiceFile(null);
              if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";
              setCurrentStep("CLIENT");
              setIsFormOpen(true);
            }}
            className="shrink-0 px-4 md:px-6 py-3 md:py-3.5 bg-carbone-teal text-carbone-charcoal rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest shadow-lg border-b-4 border-teal-800 active:scale-95 transition-all"
          >
            {user.role === UserRole.DESPACHO ? "Registrar" : "Nueva Recolecta"}
          </button>
        </header>

        <div className="relative group">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por cliente, factura o ID..."
            className="w-full pl-10 pr-4 py-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm outline-none focus:border-carbone-teal transition-all font-bold text-xs text-carbone-charcoal dark:text-white"
          />
          <svg
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        <div className="pt-2">
          <p className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.3em] mb-4 italic">
            Resumen de Estados
          </p>

          <StatusSummary
            counts={counts}
            onSelect={handleStatusSelect}
            selectedStatus={drillDownStatus || "ALL"}
            variant="grid"
          />
        </div>
      </div>
    </div>
  );

  const renderResults = () => (
    <div className="flex flex-col h-full">
      <header className="shrink-0 px-4 py-4 bg-white dark:bg-zinc-900 border-b flex items-center gap-4">
        <button
          onClick={handleGoBack}
          className="p-3 bg-zinc-100 dark:bg-white/5 rounded-2xl text-carbone-charcoal dark:text-white active:scale-90 transition-all"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Refinar búsqueda..."
          className="flex-1 px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-[10px] font-black uppercase outline-none"
        />
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredRequests.length === 0 ? (
          <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
            No hay registros
          </div>
        ) : (
          filteredRequests.map((req) => (
            <div
              key={req.id}
              onClick={() => setSelectedCaseForDetail(req)}
              className="bg-white dark:bg-zinc-900 p-5 rounded-[2rem] border border-zinc-200 dark:border-white/5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                  {req.requestCode}
                </span>
                <Badge status={req.status as any} />
              </div>

              <h3 className="text-sm font-black text-carbone-charcoal dark:text-white uppercase truncate italic tracking-tighter leading-none">
                {req.clientName}
              </h3>

              <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">
                Factura: {req.invoiceNumber}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderDesktop = () => (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="shrink-0 px-6 py-6 bg-white dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 shadow-sm z-10">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 flex items-center justify-between gap-4">
            <h1 className="text-2xl font-black italic uppercase text-carbone-charcoal dark:text-white leading-none">
              {user.role === UserRole.DESPACHO
                ? "Registro de Devoluciones"
                : "Mis Solicitudes"}
            </h1>

            <button
              onClick={() => {
                setEditingRequest(null);
                setFormData(getInitialFormState());
                setInvoiceFile(null);
                if (invoicePhotoRef.current) invoicePhotoRef.current.value = "";
                setCurrentStep("CLIENT");
                setIsFormOpen(true);
              }}
              className="px-6 py-3.5 bg-carbone-teal text-carbone-charcoal rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg border-b-4 border-teal-800 active:scale-95 transition-all"
            >
              Nueva Solicitud
            </button>
          </div>

          <div className="lg:col-span-1 relative group">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="w-full pl-4 pr-4 py-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl outline-none font-bold text-xs"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        <div className="flex flex-col h-full max-w-[1600px] mx-auto w-full">
          <StatusSummary
            counts={counts}
            onSelect={handleStatusSelect}
            selectedStatus={drillDownStatus || "ALL"}
            variant="horizontal"
          />

          <div className="flex-1 overflow-y-auto mt-6 custom-scrollbar">
            <div className="space-y-3">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  onClick={() => setSelectedCaseForDetail(req)}
                  className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-100 dark:border-white/5 shadow-sm hover:border-carbone-teal transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                      {req.requestCode}
                    </span>
                    <Badge status={req.status as any} />
                  </div>

                  <h3 className="text-sm font-black uppercase italic">
                    {req.clientName}
                  </h3>

                  <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">
                    Factura: {req.invoiceNumber}
                  </p>
                </div>
              ))}

              {filteredRequests.length === 0 && (
                <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
                  No hay registros
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full bg-zinc-50 dark:bg-carbone-charcoal">
      {isMobile
        ? viewMode === "DASHBOARD"
          ? renderDashboard()
          : renderResults()
        : renderDesktop()}

      {isFormOpen && (
        <div
          className="fixed inset-0 z-[220] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={resetForm}
        >
          <div
            className="bg-white dark:bg-zinc-900 w-full max-w-3xl max-h-[95vh] rounded-[2.5rem] shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="p-6 border-b bg-zinc-50 dark:bg-zinc-950/40 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-400 italic">
                  {editingRequest ? "Editar Solicitud" : "Nueva Solicitud"}
                </p>
                <h2 className="text-lg font-black italic uppercase leading-none">
                  {editingRequest?.requestCode ?? "Registro"}
                </h2>
              </div>

              <button
                onClick={resetForm}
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
            </header>

            <div className="px-6 pt-4">
              <div className="flex gap-2 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800">
                {(["CLIENT", "INVOICE", "PICKUP"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCurrentStep(s)}
                    className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                      currentStep === s
                        ? "bg-white dark:bg-zinc-800 text-carbone-teal shadow border border-zinc-200 dark:border-zinc-700"
                        : "text-zinc-400 hover:text-zinc-600"
                    }`}
                  >
                    {s === "CLIENT"
                      ? "Cliente"
                      : s === "INVOICE"
                        ? "Factura"
                        : "Ítems"}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 overflow-y-auto max-h-[70vh] space-y-5"
            >
              {currentStep === "CLIENT" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Código Cliente
                    </label>
                    <input
                      value={formData.clientCode}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          clientCode: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Nombre
                    </label>
                    <input
                      value={formData.clientName}
                      onChange={(e) =>
                        setFormData({ ...formData, clientName: e.target.value })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Email
                    </label>
                    <input
                      value={formData.clientEmail}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          clientEmail: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                    {!isValidEmail(formData.clientEmail) &&
                      formData.clientEmail.trim() && (
                        <p className="text-[10px] font-bold text-red-600">
                          Email inválido
                        </p>
                      )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Teléfono
                    </label>
                    <input
                      value={formData.clientPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                      placeholder="0000-0000"
                    />
                    {!isValidPhone(formData.clientPhone) &&
                      formData.clientPhone.trim() && (
                        <p className="text-[10px] font-bold text-red-600">
                          Formato: 0000-0000
                        </p>
                      )}
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Dirección de recolección
                    </label>
                    <textarea
                      value={formData.pickupAddress}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          pickupAddress: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal h-24"
                    />
                  </div>
                </div>
              )}

              {currentStep === "INVOICE" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Número factura
                    </label>
                    <input
                      value={formData.invoiceNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          invoiceNumber: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Fecha factura
                    </label>
                    <input
                      type="date"
                      value={(formData.invoiceDate ?? "").slice(0, 10)}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          invoiceDate: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Causal (ReasonId)
                    </label>
                    <select
                      value={formData.reasonId ?? ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          reasonId:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none"
                    >
                      <option value="">(Sin cambio / no definido)</option>
                      {safeReasons.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {editingRequest && (
                    <div className="md:col-span-2">
                      <p className="text-[9px] font-bold text-zinc-500 italic">
                        La factura adjunta se cambia desde el detalle del caso
                        con el botón “Cambiar Factura”.
                      </p>
                    </div>
                  )}

                  {!editingRequest && (
                    <div className="md:col-span-2">
                      <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest block mb-2">
                        Factura adjunta
                      </label>

                      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 md:p-5 space-y-4">
                        <input
                          ref={invoicePhotoRef}
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(e) =>
                            handleInvoiceFileChange(
                              e.target.files?.[0] ?? null,
                            )
                          }
                          className="hidden"
                        />

                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-carbone-charcoal dark:text-white">
                              Adjuntar factura del cliente
                            </p>
                            <p className="text-[9px] font-bold text-zinc-500 italic">
                              Formatos permitidos: JPG, PNG o PDF. Máximo 2 MB.
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => invoicePhotoRef.current?.click()}
                              className="px-4 py-2.5 rounded-xl bg-carbone-teal text-white text-[10px] font-black uppercase shadow-md"
                            >
                              Seleccionar archivo
                            </button>

                            {invoiceFile && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInvoiceFile(null);
                                  if (invoicePhotoRef.current)
                                    invoicePhotoRef.current.value = "";
                                }}
                                className="px-4 py-2.5 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-[10px] font-black uppercase text-zinc-700 dark:text-zinc-200"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 min-h-[84px] flex items-center">
                          {invoiceFile ? (
                            <div className="w-full flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-[10px] font-black uppercase text-carbone-charcoal dark:text-white truncate">
                                  {invoiceFile.name}
                                </p>
                                <p className="text-[9px] font-bold text-zinc-500 mt-1">
                                  Tamaño: {(invoiceFile.size / 1024).toFixed(1)}{" "}
                                  KB
                                </p>
                              </div>

                              <div className="shrink-0 px-3 py-1.5 rounded-xl bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-[9px] font-black uppercase">
                                Cargado
                              </div>
                            </div>
                          ) : (
                            <div className="w-full text-center">
                              <p className="text-[10px] font-black uppercase text-zinc-400">
                                No hay archivo seleccionado
                              </p>
                              <p className="text-[9px] font-bold text-zinc-400 italic mt-1">
                                Presioná “Seleccionar archivo” para adjuntar la
                                factura
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentStep === "PICKUP" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                      Ítems
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          items: [
                            ...(prev.items ?? []),
                            {
                              uid: makeUid(),
                              itemCode: "",
                              requestedQuantity: 1,
                            },
                          ],
                        }))
                      }
                      className="px-4 py-2 rounded-xl border bg-white dark:bg-zinc-800 text-[10px] font-black uppercase"
                    >
                      + Agregar
                    </button>
                  </div>

                  {formData.items.length === 0 ? (
                    <div className="p-8 text-center text-[10px] font-black uppercase tracking-widest opacity-40">
                      Sin ítems
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {formData.items.map((it, idx) => (
                        <div
                          key={it.uid}
                          className="p-4 rounded-2xl border bg-zinc-50 dark:bg-zinc-950 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-[10px] font-black uppercase text-zinc-500">
                              Ítem #{idx + 1}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  items: prev.items.filter(
                                    (row) => row.uid !== it.uid,
                                  ),
                                }))
                              }
                              className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase text-carbone-red"
                            >
                              Eliminar
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                Código (SKU)
                              </label>
                              <input
                                value={it.itemCode}
                                onChange={(e) => {
                                  const v = e.target.value.toUpperCase();
                                  setFormData((prev) => ({
                                    ...prev,
                                    items: prev.items.map((row) =>
                                      row.uid === it.uid
                                        ? { ...row, itemCode: v }
                                        : row,
                                    ),
                                  }));
                                }}
                                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border rounded-xl font-black outline-none"
                                placeholder="Ej: 112233"
                                autoComplete="off"
                                inputMode="numeric"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                                Cantidad solicitada
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={it.requestedQuantity}
                                onChange={(e) => {
                                  const q = Number(e.target.value);
                                  setFormData((prev) => ({
                                    ...prev,
                                    items: prev.items.map((row) =>
                                      row.uid === it.uid
                                        ? { ...row, requestedQuantity: q }
                                        : row,
                                    ),
                                  }));
                                }}
                                className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border rounded-xl font-black outline-none text-center"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-4 text-[10px] font-black uppercase text-zinc-500"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={!isFormValid()}
                  className="flex-1 py-4 text-[10px] font-black uppercase rounded-2xl text-white bg-carbone-teal shadow-lg disabled:opacity-50"
                >
                  {editingRequest ? "Actualizar solicitud" : "Crear solicitud"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCaseForDetail && (
        <CaseDetail
          request={selectedCaseForDetail}
          onClose={() => setSelectedCaseForDetail(null)}
          onEdit={
            selectedCaseForDetail.status === PickupStatus.PENDING_INVOICE ||
            selectedCaseForDetail.status === PickupStatus.REJECTED ||
            selectedCaseForDetail.status === PickupStatus.PENDING_APPROVAL
              ? () => {
                  openEdit(selectedCaseForDetail);
                  setSelectedCaseForDetail(null);
                }
              : undefined
          }
          onAddInvoicePhoto={(photoUrl) => {
            onEdit(selectedCaseForDetail.id, {
              invoicePhotoUrl: photoUrl,
              statusId: 2,
            });
          }}
        />
      )}
    </div>
  );
};

export default SellerDashboard;