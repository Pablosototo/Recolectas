// AdminDashboard.tsx
import React, { useEffect, useMemo, useState } from "react";
import type { PickupRequest, User, ReturnReasonOption } from "../types";
import { PickupStatus, UserRole } from "../types";
import { Badge } from "./Badge";
import { StatusSummary } from "./StatusSummary";
import { CaseDetail } from "./CaseDetail";
import { ReportsDashboard } from "./ReportsDashboard";

interface AdminDashboardProps {
  requests: PickupRequest[];

  // ✅ ahora viene como catálogo id/name (no string[])
  reasonsOptions: ReturnReasonOption[];

  users: User[];
  onUpdateUsers: (users: User[]) => void;

  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;

  onClose: (
    id: string,
    obs: string,
    solution: string,
    creditNotePhotoUrl?: string,
    creditNoteNumber?: string,
  ) => void;

  onSendToCashier?: (
    id: string,
    cashierId: string,
    instructions?: string,
  ) => void;

  // ✅ update “genérico”
  onForceUpdate?: (
    id: string,
    updates: Partial<PickupRequest> & {
      statusId?: number;
      reasonId?: number | null;
    },
  ) => void;

  onAdminFinalize?: (id: string, comment?: string) => void;
}

type TabType = "matrix" | "settings" | "reports";
type MatrixViewMode = "DASHBOARD" | "RESULTS";
type FormStep = "CLIENT" | "INVOICE" | "PICKUP";

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  requests,
  reasonsOptions,
  users,
  onUpdateUsers,
  onApprove,
  onReject,
  onClose,
  onSendToCashier,
  onForceUpdate,
  onAdminFinalize,
}) => {
  // -----------------------
  // UI state
  // -----------------------
  const [activeTab, setActiveTab] = useState<TabType>("matrix");
  const [matrixViewMode, setMatrixViewMode] =
    useState<MatrixViewMode>("DASHBOARD");
  const [drillDownStatus, setDrillDownStatus] = useState<
    PickupStatus | "ALL" | "ESCALATED" | null
  >(null);

  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);
  const [selectedCaseForDetail, setSelectedCaseForDetail] =
    useState<PickupRequest | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // -----------------------
  // Users modal (simple)
  // -----------------------
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState<Partial<User>>({
    name: "",
    username: "",
    role: UserRole.SELLER,
    email: "",
    password: "",
  });

  // -----------------------
  // Edit Case modal
  // -----------------------
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PickupRequest | null>(
    null,
  );
  const [currentStep, setCurrentStep] = useState<FormStep>("CLIENT");

  // form para API (reasonId + items itemCode/requestedQuantity)
  const [formData, setFormData] = useState<{
    clientCode: string;
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    pickupAddress: string;

    invoiceNumber: string;
    invoiceDate: string; // YYYY-MM-DD
    reasonId: number | null;

    items: Array<{ itemCode: string; requestedQuantity: number }>;
  }>({
    clientCode: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    pickupAddress: "",
    invoiceNumber: "",
    invoiceDate: "",
    reasonId: null,
    items: [],
  });

  // -----------------------
  // Effects
  // -----------------------
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!selectedCaseForDetail) return;

    const updated = requests.find((r) => r.id === selectedCaseForDetail.id);
    if (updated) setSelectedCaseForDetail(updated);
  }, [requests]); // ✅ cuando App recarga, el modal se actualiza solo

  // Auto results on mobile if searching
  useEffect(() => {
    if (
      isMobile &&
      searchQuery.trim().length > 0 &&
      activeTab === "matrix" &&
      matrixViewMode === "DASHBOARD"
    ) {
      setMatrixViewMode("RESULTS");
    }
  }, [searchQuery, isMobile, activeTab, matrixViewMode]);

  // -----------------------
  // Computed
  // -----------------------
  const counts = useMemo(() => {
    const c = {} as Record<PickupStatus, number>;
    Object.values(PickupStatus).forEach((s) => (c[s] = 0));
    requests.forEach((r) => c[r.status]++);
    return c;
  }, [requests]);

  const escalatedCount = useMemo(() => {
    return requests.filter(
      (r) => r.isEscalated && r.status !== PickupStatus.CLOSED,
    ).length;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    let base = requests;

    if (drillDownStatus === "ESCALATED") {
      base = requests.filter((r) => r.isEscalated);
    } else if (drillDownStatus && drillDownStatus !== "ALL") {
      base = requests.filter((r) => r.status === drillDownStatus);
    }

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

  const safeReasons = useMemo<ReturnReasonOption[]>(() => {
    return Array.isArray(reasonsOptions) ? reasonsOptions : [];
  }, [reasonsOptions]);

  // -----------------------
  // Matrix handlers
  // -----------------------
  const handleStatusSelect = (s: PickupStatus | "ALL" | "ESCALATED") => {
    setDrillDownStatus(s);
    if (isMobile) setMatrixViewMode("RESULTS");
  };

  const handleGoBackMatrix = () => {
    setMatrixViewMode("DASHBOARD");
    setDrillDownStatus(null);
    setSearchQuery("");
  };

  // -----------------------
  // Users handlers
  // -----------------------
  const handleOpenUserModal = (u?: User) => {
    if (u) {
      setEditingUser(u);
      setUserFormData({ ...u });
    } else {
      setEditingUser(null);
      setUserFormData({
        name: "",
        username: "",
        role: UserRole.SELLER,
        email: "",
        password: "123",
      });
    }
    setIsUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingUser) {
      const updatedList = users.map((x) =>
        x.id === editingUser.id ? ({ ...x, ...userFormData } as User) : x,
      );
      onUpdateUsers(updatedList);
    } else {
      const newUser: User = {
        ...(userFormData as any),
        id: `U-${Date.now()}`,
      } as User;
      onUpdateUsers([...users, newUser]);
    }

    setIsUserModalOpen(false);
    setEditingUser(null);
  };

  const handleDeleteUser = (id: string) => {
    const confirmed = window.confirm(
      "¿Desea eliminar este usuario de forma permanente?",
    );
    if (!confirmed) return;
    onUpdateUsers(users.filter((u) => u.id !== id));
    setIsUserModalOpen(false);
    setEditingUser(null);
  };

  // -----------------------
  // EDIT CASE (ADMIN)
  // -----------------------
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
      reasonId: req.reasonId ?? null,

      items: normalizedItems.length
        ? normalizedItems
        : [{ itemCode: "", requestedQuantity: 1 }],
    });

    setIsFormOpen(true);
    setCurrentStep("CLIENT");
    setSelectedCaseForDetail(null); // opcional, pero recomendado
  };

  const closeEditModal = () => {
    setIsFormOpen(false);
    setEditingRequest(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest || !onForceUpdate) return;

    const cleanItems = (formData.items ?? [])
      .filter((x) => x.itemCode && x.itemCode.trim())
      .map((x) => ({
        code: x.itemCode.trim().toUpperCase(),
        requestedQuantity:
          Number(x.requestedQuantity) <= 0 ? 1 : Number(x.requestedQuantity),
        quantity: 0,
      }));

    onForceUpdate(editingRequest.id, {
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

      // ✅ si quedó vacío, NO lo mandes (para no borrar en backend)
      items: cleanItems.length ? (cleanItems as any) : undefined,
    });

    // cerrar modal editar
    closeEditModal();
  };

  // Admin/AuxVentas sube factura y pasa a Pending Approval (statusId=2)
  const handleAdminAddInvoicePhoto = (reqId: string, photoUrl: string) => {
    if (!onForceUpdate) return;
    onForceUpdate(reqId, {
      invoicePhotoUrl: photoUrl,
      statusId: 2,
    });
    setSelectedCaseForDetail(null);
  };

  // -----------------------
  // RENDERS
  // -----------------------
  const renderMatrixDashboard = () => (
    <div className="flex flex-col h-full animate-in fade-in duration-300 overflow-y-auto px-4 pb-10">
      <div className="max-w-[1600px] mx-auto w-full space-y-6">
        <div className="pt-6 relative group">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por cliente, factura o código..."
            className="w-full pl-10 pr-4 py-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm outline-none focus:border-carbone-teal transition-all font-bold text-xs"
          />
          <svg
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-300 mt-3"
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
            Estado Global de Solicitudes
          </p>
          <StatusSummary
            counts={counts}
            escalatedCount={escalatedCount}
            onSelect={handleStatusSelect}
            selectedStatus={drillDownStatus || "ALL"}
            variant="grid"
          />
        </div>
      </div>
    </div>
  );

  const renderMatrixResults = () => (
    <div className="flex flex-col h-full animate-in slide-in-from-right duration-300">
      <header className="shrink-0 px-4 py-4 bg-white dark:bg-zinc-900 border-b flex items-center gap-4">
        <button
          onClick={handleGoBackMatrix}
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

        <div className="flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Refinar listado..."
            className="w-full pl-4 pr-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-[10px] font-black uppercase outline-none focus:border-carbone-teal transition-all"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {filteredRequests.length === 0 ? (
          <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
            No hay registros coincidentes
          </div>
        ) : (
          filteredRequests.map((req) => (
            <div
              key={req.id}
              onClick={() => setSelectedCaseForDetail(req)}
              className={`bg-white dark:bg-zinc-900 p-5 rounded-[2rem] border transition-all active:scale-[0.98] group shadow-md ${
                req.isEscalated
                  ? "border-red-500"
                  : "border-zinc-200 dark:border-white/5"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                  {req.requestCode ?? req.id}
                </span>
                <Badge status={req.status} />
                {req.isEscalated && (
                  <span className="bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded-md uppercase italic">
                    Escalado
                  </span>
                )}
              </div>

              <h3 className="text-sm font-black text-carbone-charcoal dark:text-white uppercase truncate italic tracking-tighter leading-none">
                {req.clientName}
              </h3>
              <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">
                Factura: {req.invoiceNumber} •{" "}
                {req.sellerName?.split(" ")[0] ?? ""}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderDesktopMatrix = () => (
    <div className="flex-1 flex flex-col h-full overflow-hidden animate-in fade-in duration-300 p-4">
      <div className="flex flex-col h-full max-w-[1600px] mx-auto w-full">
        <StatusSummary
          counts={counts}
          escalatedCount={escalatedCount}
          onSelect={handleStatusSelect}
          selectedStatus={drillDownStatus || "ALL"}
          variant="horizontal"
        />

        <div className="flex items-center gap-3 mt-6 mb-4 px-1">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por cliente, factura o código..."
              className="w-full pl-10 pr-4 py-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm outline-none focus:border-carbone-teal transition-all font-bold text-xs"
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
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="space-y-3 px-1 pb-10">
            {filteredRequests.map((req) => (
              <div
                key={req.id}
                onClick={() => setSelectedCaseForDetail(req)}
                className={`bg-white dark:bg-zinc-800/80 p-5 rounded-3xl border transition-all cursor-pointer active:scale-[0.98] hover:border-carbone-teal group shadow-md ${
                  req.isEscalated
                    ? "border-red-500 ring-2 ring-red-500/20"
                    : "border-zinc-200 dark:border-white/5"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                    {req.requestCode ?? req.id}
                  </span>
                  <Badge status={req.status} />
                  {req.isEscalated && (
                    <span className="bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded-md uppercase italic">
                      Escalado
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-black text-carbone-charcoal dark:text-white uppercase truncate italic leading-none">
                  {req.clientName}
                </h3>
                <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">
                  Factura: {req.invoiceNumber} • {req.sellerName}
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
  );

  const renderSettings = () => (
    <div className="h-full flex flex-col max-w-[1400px] mx-auto w-full animate-in fade-in duration-300 p-6">
      <div className="bg-white dark:bg-zinc-900 rounded-[2rem] border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.3em] italic">
              Ajustes
            </p>
            <h2 className="text-lg font-black italic uppercase leading-none">
              Usuarios
            </h2>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleOpenUserModal()}
              className="px-4 py-3 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px]"
            >
              Nuevo Usuario
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="p-4 rounded-2xl border bg-zinc-50 dark:bg-zinc-950 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-black uppercase italic">{u.name}</p>
                <p className="text-[10px] font-bold text-zinc-500">
                  @{u.username} • <span className="font-black">{u.role}</span>
                </p>
              </div>
              <button
                onClick={() => handleOpenUserModal(u)}
                className="px-3 py-2 bg-white dark:bg-zinc-900 rounded-xl border text-[10px] font-black uppercase"
              >
                Editar
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t pt-6">
          <p className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.3em] italic">
            Motivos (BD)
          </p>

          {safeReasons.length === 0 ? (
            <p className="text-[10px] font-bold text-zinc-500 mt-2 italic">
              No hay catálogo cargado (o aún no llegó del API).
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {safeReasons.map((r) => (
                <span
                  key={r.id}
                  className="text-[9px] font-black uppercase bg-zinc-100 dark:bg-white/5 px-3 py-1 rounded-xl border"
                >
                  {r.id} • {r.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // -------------------------
  // JSX FINAL
  // -------------------------
  return (
    <div className="flex flex-col h-full overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
      {/* Tabs */}
      <div className="shrink-0 px-6 py-4 bg-white dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 shadow-sm z-10">
        <div className="max-w-[1600px] mx-auto">
          <div className="flex bg-zinc-100 dark:bg-zinc-950 p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-inner">
            <button
              onClick={() => {
                setActiveTab("matrix");
                setMatrixViewMode("DASHBOARD");
              }}
              className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-200 ${
                activeTab === "matrix"
                  ? "bg-white dark:bg-zinc-800 text-carbone-teal shadow-md border border-zinc-100 dark:border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-600"
              }`}
            >
              Gestión
            </button>

            <button
              onClick={() => setActiveTab("reports")}
              className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-200 ${
                activeTab === "reports"
                  ? "bg-white dark:bg-zinc-800 text-carbone-teal shadow-md border border-zinc-100 dark:border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-600"
              }`}
            >
              Reportes
            </button>

            <button
              onClick={() => setActiveTab("settings")}
              className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-200 ${
                activeTab === "settings"
                  ? "bg-white dark:bg-zinc-800 text-carbone-teal shadow-md border border-zinc-100 dark:border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-600"
              }`}
            >
              Ajustes
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "matrix" &&
          (isMobile
            ? matrixViewMode === "DASHBOARD"
              ? renderMatrixDashboard()
              : renderMatrixResults()
            : renderDesktopMatrix())}

        {activeTab === "reports" && <ReportsDashboard requests={requests} />}

        {activeTab === "settings" && renderSettings()}
      </div>

      {/* User modal */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <header className="p-8 border-b flex justify-between items-center bg-zinc-50 dark:bg-zinc-950/50">
              <h2 className="text-xl font-black italic uppercase leading-none">
                {editingUser ? "Detalle de Usuario" : "Nuevo Usuario"}
              </h2>
              <button
                onClick={() => setIsUserModalOpen(false)}
                className="p-2.5 text-zinc-400 hover:text-carbone-red transition-all"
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

            <form onSubmit={handleSaveUser} className="p-8 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                  Nombre Completo
                </label>
                <input
                  required
                  type="text"
                  value={userFormData.name ?? ""}
                  onChange={(e) =>
                    setUserFormData({ ...userFormData, name: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                    Usuario
                  </label>
                  <input
                    required
                    type="text"
                    value={userFormData.username ?? ""}
                    onChange={(e) =>
                      setUserFormData({
                        ...userFormData,
                        username: e.target.value.toLowerCase().trim(),
                      })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                    Contraseña
                  </label>
                  <input
                    required
                    type="text"
                    value={userFormData.password ?? ""}
                    onChange={(e) =>
                      setUserFormData({
                        ...userFormData,
                        password: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                  Rol
                </label>
                <select
                  value={userFormData.role ?? UserRole.SELLER}
                  onChange={(e) =>
                    setUserFormData({
                      ...userFormData,
                      role: e.target.value as any,
                    })
                  }
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none"
                >
                  {Object.values(UserRole).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-95 transition-all"
              >
                Guardar
              </button>

              {editingUser && (
                <button
                  type="button"
                  onClick={() => handleDeleteUser(editingUser.id)}
                  className="w-full py-2 text-carbone-red font-black uppercase text-[8px]"
                >
                  Eliminar Acceso
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {selectedCaseForDetail && (
        <CaseDetail
          request={selectedCaseForDetail}
          onClose={() => setSelectedCaseForDetail(null)}
          users={users}
          isAdmin={true}
          onEdit={() => openEdit(selectedCaseForDetail)}
          onApprove={() => {
            onApprove(selectedCaseForDetail.id);
            setSelectedCaseForDetail(null);
          }}
          onReject={(reason) => {
            onReject(selectedCaseForDetail.id, reason);
            setSelectedCaseForDetail(null);
          }}
          onFinalClose={(obs, sol, photo, num) => {
            onClose(selectedCaseForDetail.id, obs, sol, photo, num);
            setSelectedCaseForDetail(null);
          }}
          onAdminFinalize={(comment) => {
            if (onAdminFinalize) {
              onAdminFinalize(selectedCaseForDetail.id, comment);
            }
            setSelectedCaseForDetail(null);
          }}
          onAddInvoicePhoto={(photoUrl) =>
            handleAdminAddInvoicePhoto(selectedCaseForDetail.id, photoUrl)
          }
          onAddPickupPhoto={(photoUrl) => {
            if (onForceUpdate) {
              onForceUpdate(selectedCaseForDetail.id, {
                pickupPhotoUrl: photoUrl,
              } as any);
            }
          }}
          onMarkPickedUp={() => {
            if (onForceUpdate) {
              onForceUpdate(selectedCaseForDetail.id, {
                statusId: 6,
              } as any);
            }
            setSelectedCaseForDetail(null);
          }}
          onCoordinatorValidate={(obs) => {
            if (onForceUpdate) {
              onForceUpdate(selectedCaseForDetail.id, {
                statusId: 9,
                coordinatorObservations: obs,
              } as any);
            }
            setSelectedCaseForDetail(null);
          }}
          onSendToWorkshop={() => {
            if (onForceUpdate) {
              onForceUpdate(selectedCaseForDetail.id, {
                statusId: 8,
              } as any);
            }
            setSelectedCaseForDetail(null);
          }}
          onSendToCashierDirect={() => {
            if (onForceUpdate) {
              onForceUpdate(selectedCaseForDetail.id, {
                statusId: 10,
              } as any);
            }
            setSelectedCaseForDetail(null);
          }}
        />
      )}

      {/* MODAL EDITAR */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[400] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={closeEditModal}
        >
          <div
            className="bg-white dark:bg-zinc-900 w-full max-w-3xl max-h-[95vh] rounded-[2.5rem] shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="p-6 border-b bg-zinc-50 dark:bg-zinc-950/40 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-400 italic">
                  Editar Solicitud
                </p>
                <h2 className="text-lg font-black italic uppercase leading-none">
                  {editingRequest?.requestCode ?? editingRequest?.id}
                </h2>
              </div>

              <button
                onClick={closeEditModal}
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

            {/* Tabs */}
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
              onSubmit={handleEditSubmit}
              className="p-6 overflow-y-auto max-h-[70vh] space-y-5"
            >
              {/* CLIENT */}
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
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Teléfono
                    </label>
                    <input
                      value={formData.clientPhone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          clientPhone: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                      placeholder="0000-0000"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">
                      Dirección de recolección
                    </label>
                    <input
                      value={formData.pickupAddress}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          pickupAddress: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black outline-none focus:border-carbone-teal"
                    />
                  </div>
                </div>
              )}

              {/* INVOICE */}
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
                      Motivo (ReasonId)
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

                      {(reasonsOptions ?? []).map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>

                    <p className="text-[9px] font-bold text-zinc-500 italic mt-2">
                      Nota: la foto de factura se adjunta desde el detalle
                      (Adjuntar Factura).
                    </p>
                  </div>
                </div>
              )}

              {/* ITEMS */}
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
                              uid: crypto.randomUUID(),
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
                          key={it.uid} // ✅ key estable: NO depende del código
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
                  onClick={closeEditModal}
                  className="flex-1 py-4 text-[10px] font-black uppercase text-zinc-500"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="flex-1 py-4 text-[10px] font-black uppercase rounded-2xl text-white bg-carbone-teal shadow-lg"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
