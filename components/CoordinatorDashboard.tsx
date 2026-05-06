import React, { useState, useMemo, useEffect } from "react";
import { PickupRequest, PickupStatus, PickupItem } from "../types";
import { Badge } from "./Badge";
import { CaseDetail } from "./CaseDetail";
import { DRIVERS, ROUTES } from "../constants";

interface CoordinatorDashboardProps {
  requests: PickupRequest[];
  onAssignToRoute: (id: string, routeId: number) => void;
  onAssignDriverToRoute: (routeId: number, driverUserId: string) => void;
  onUnassignFromRoute: (id: string) => void;
  onValidate: (id: string, obs: string) => void;
  onReschedule?: (id: string) => void;
  onEscalateToAdmin?: (id: string, obs: string) => void;
  onCoordinatorCreate?: (data: any) => void;

  // ✅ NUEVOS
  onAddPickupPhoto?: (id: string, photoUrl: string) => void;
  onMarkPickedUp?: (id: string) => void;
}

const LOGISTICS_DOMAIN = [
  PickupStatus.PENDING_ASSIGNMENT,
  PickupStatus.ASSIGNED,
  PickupStatus.PICKED_UP,
  PickupStatus.FAILED_PICKUP,
];

const CLIENT_DATABASE: Record<string, { name: string; address: string }> = {
  "CL-88": { name: "Ferretería Brenes", address: "Heredia Centro, 200m Norte de la UNA" },
  "CL-99": { name: "Materiales El Lagar", address: "Pozos de Santa Ana, frente a la Iglesia" },
  "CL-102": { name: "Suministros Industriales S.A", address: "San José, Calle Blancos" },
};

export const CoordinatorDashboard: React.FC<CoordinatorDashboardProps> = ({
  requests,
  onAssignToRoute,
  onAssignDriverToRoute,
  onUnassignFromRoute,
  onValidate,
  onReschedule,
  onEscalateToAdmin,
  onCoordinatorCreate,
  onAddPickupPhoto,
  onMarkPickedUp,
}) => {
  const [viewMode, setViewMode] = useState<"DASHBOARD" | "LIST">("DASHBOARD");
  const [selectedCaseForDetail, setSelectedCaseForDetail] = useState<PickupRequest | null>(null);
  const [selectedRouteForList, setSelectedRouteForList] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"PENDING" | "VALIDATE">("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ✅ refresca el caso abierto si App recarga requests
  useEffect(() => {
    if (!selectedCaseForDetail) return;
    const updated = requests.find((r) => r.id === selectedCaseForDetail.id);
    if (updated) setSelectedCaseForDetail(updated);
  }, [requests, selectedCaseForDetail]);

  const logisticsRequests = useMemo(() => {
    return requests.filter((r) => LOGISTICS_DOMAIN.includes(r.status));
  }, [requests]);

  const sidebarRequests = useMemo(() => {
    return logisticsRequests
      .filter((r) => {
        if (activeTab === "PENDING") {
          return !r.routeId && r.status === PickupStatus.PENDING_ASSIGNMENT;
        }
        return r.status === PickupStatus.PICKED_UP || r.status === PickupStatus.FAILED_PICKUP;
      })
      .filter((r) => {
        const q = searchQuery.toLowerCase();
        return (
          (r.clientName ?? "").toLowerCase().includes(q) ||
          (r.id ?? "").toLowerCase().includes(q) ||
          (r.pickupAddress ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [logisticsRequests, activeTab, searchQuery]);

  useEffect(() => {
    if (isMobile && searchQuery.trim().length > 0 && viewMode === "DASHBOARD") {
      setViewMode("LIST");
    }
  }, [searchQuery, isMobile, viewMode]);

  const routeGroups = useMemo(() => {
    const groups: Record<number, PickupRequest[]> = {};
    ROUTES.forEach((route) => (groups[route.id] = []));

    logisticsRequests.forEach((r) => {
      const rid = r.routeId;
      if (rid != null && groups[Number(rid)]) {
        groups[Number(rid)].push(r);
      }
    });

    return groups;
  }, [logisticsRequests]);

  const [createFormData, setCreateFormData] = useState({
    clientCode: "",
    clientName: "",
    pickupAddress: "",
    invoiceNumber: "",
    invoiceDate: "",
    returnReason: "11.- DEVOLUCION CONTRA ENTREGA",
    items: [{ code: "", quantity: 1 }] as PickupItem[],
  });

  const handleClientCodeChange = (code: string) => {
    const upperCode = code.toUpperCase();
    setCreateFormData((prev) => {
      const newState = { ...prev, clientCode: upperCode };
      if (CLIENT_DATABASE[upperCode]) {
        return {
          ...newState,
          clientName: CLIENT_DATABASE[upperCode].name,
          pickupAddress: CLIENT_DATABASE[upperCode].address,
        };
      }
      return newState;
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCoordinatorCreate) return;

    onCoordinatorCreate({
      ...createFormData,
      clientEmail: "no-reply@carbonecr.com",
      clientPhone: "2200-0000",
      invoiceDate: createFormData.invoiceDate || new Date().toISOString().split("T")[0],
    });

    setIsCreateModalOpen(false);
    setCreateFormData({
      clientCode: "",
      clientName: "",
      pickupAddress: "",
      invoiceNumber: "",
      invoiceDate: "",
      returnReason: "11.- DEVOLUCION CONTRA ENTREGA",
      items: [{ code: "", quantity: 1 }],
    });
  };

  const pendingCount = logisticsRequests.filter(
    (r) => !r.routeId && r.status === PickupStatus.PENDING_ASSIGNMENT,
  ).length;

  const toValidateCount = logisticsRequests.filter(
    (r) => r.status === PickupStatus.PICKED_UP || r.status === PickupStatus.FAILED_PICKUP,
  ).length;

  const selectedRouteName =
    selectedRouteForList == null
      ? ""
      : ROUTES.find((r) => r.id === selectedRouteForList)?.name ?? `Ruta ${selectedRouteForList}`;

  // -----------------------
  // MOBILE
  // -----------------------
  const renderMobileDashboard = () => (
    <div className="flex flex-col h-full overflow-y-auto px-4 pb-10 space-y-4 animate-in fade-in duration-300">
      <header className="pt-4 flex items-center justify-between gap-4 shrink-0">
        <h1 className="text-xl font-black italic uppercase text-carbone-charcoal dark:text-white leading-none">
          Logística
        </h1>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-3 py-2 bg-carbone-teal text-carbone-charcoal rounded-xl text-[8px] font-black uppercase tracking-widest shadow-md border-b-2 border-teal-800 active:scale-95 transition-all"
        >
          + Contra Entrega
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => {
            setActiveTab("PENDING");
            setViewMode("LIST");
          }}
          className="relative bg-white dark:bg-zinc-900 py-3 px-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-md flex items-center justify-center gap-3 active:scale-95 transition-all"
        >
          <span className="text-xl font-black text-carbone-teal italic">{pendingCount}</span>
          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Tickets</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("VALIDATE");
            setViewMode("LIST");
          }}
          className="relative bg-white dark:bg-zinc-900 py-3 px-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-md flex items-center justify-center gap-3 active:scale-95 transition-all"
        >
          <span className="text-xl font-black text-carbone-red italic">{toValidateCount}</span>
          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Validar</span>
        </button>
      </div>

      <div className="relative group shrink-0">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar cliente, ID o dirección..."
          className="w-full pl-4 pr-4 py-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm outline-none font-bold text-[11px]"
        />
      </div>

      <div>
        <p className="text-[8px] font-black text-zinc-400 uppercase tracking-[0.2em] mb-2 italic pl-1">
          Matriz de Rutas
        </p>

        <div className="grid grid-cols-2 gap-2">
          {ROUTES.map((route) => {
            const tickets = routeGroups[route.id] ?? [];
            const hasLoad = tickets.length > 0;

            const currentDriverUserId = tickets.find((t) => t.driverUserId)?.driverUserId ?? "";

            return (
              <div
                key={route.id}
                onClick={() => hasLoad && setSelectedRouteForList(route.id)}
                className={`p-2 rounded-2xl border-2 flex flex-col justify-between aspect-[2.4/1] transition-all shadow-sm ${
                  hasLoad
                    ? "bg-white dark:bg-zinc-900 border-carbone-teal/30"
                    : "bg-zinc-50 dark:bg-zinc-950 border-zinc-100 dark:border-zinc-800 opacity-60"
                }`}
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-[7.5px] font-black uppercase italic text-zinc-500 leading-none truncate pr-2">
                    {route.name}
                  </h3>
                  {hasLoad && (
                    <span className="text-[10px] font-black italic text-carbone-teal">
                      {tickets.length}
                    </span>
                  )}
                </div>

                <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={currentDriverUserId}
                    onChange={(e) => onAssignDriverToRoute(route.id, e.target.value)}
                    className="w-full py-1 px-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 rounded-lg text-[7px] font-black uppercase outline-none appearance-none"
                  >
                    <option value="">CHOFER</option>
                    {DRIVERS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name.split(" ")[0]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderMobileList = () => (
    <div className="flex flex-col h-full animate-in slide-in-from-right duration-300">
      <header className="shrink-0 px-4 py-4 bg-white dark:bg-zinc-900 border-b flex items-center gap-4">
        <button
          onClick={() => {
            setViewMode("DASHBOARD");
            setSearchQuery("");
          }}
          className="p-3 bg-zinc-100 dark:bg-white/5 rounded-2xl text-carbone-charcoal dark:text-white active:scale-90 transition-all"
        >
          ←
        </button>

        <div className="flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Refinar listado..."
            className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-[10px] font-black uppercase outline-none focus:border-carbone-teal"
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {sidebarRequests.length === 0 ? (
          <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">
            No hay registros
          </div>
        ) : (
          sidebarRequests.map((req) => (
            <div
              key={req.id}
              className={`p-5 rounded-[2rem] border transition-all active:scale-[0.98] shadow-md bg-white dark:bg-zinc-900 ${
                req.status === PickupStatus.FAILED_PICKUP ? "border-rose-300" : "border-zinc-200 dark:border-white/5"
              }`}
            >
              <div
                className="flex justify-between items-start gap-4"
                onClick={() => setSelectedCaseForDetail(req)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">
                      {req.id}
                    </span>
                    <Badge status={req.status} />
                  </div>
                  <h3 className="text-sm font-black text-carbone-charcoal dark:text-white uppercase truncate italic leading-none">
                    {req.clientName}
                  </h3>
                  <p className="text-[10px] font-bold text-zinc-400 mt-2 uppercase italic leading-tight">
                    {req.pickupAddress}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-zinc-50 dark:border-zinc-800">
                {activeTab === "PENDING" ? (
                  <select
                    onChange={(e) => onAssignToRoute(req.id, Number(e.target.value))}
                    defaultValue=""
                    className="w-full px-4 py-2 bg-zinc-100 dark:bg-zinc-900 border rounded-lg text-[9px] font-black uppercase italic outline-none"
                  >
                    <option value="" disabled>
                      Asignar Ruta...
                    </option>
                    {ROUTES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <button
                    onClick={() => setSelectedCaseForDetail(req)}
                    className="w-full py-3 bg-carbone-teal text-carbone-charcoal rounded-xl text-[10px] font-black uppercase shadow-lg border-b-4 border-teal-800"
                  >
                    Procesar Validación
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // -----------------------
  // DESKTOP
  // -----------------------
  const renderDesktop = () => (
    <div className="flex h-full w-full overflow-hidden">
      <aside className="w-96 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col shrink-0 z-20 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 space-y-4 shrink-0">
          <div className="flex justify-between items-center">
            <h2 className="text-[11px] font-black text-carbone-charcoal dark:text-white uppercase tracking-widest italic leading-none opacity-50">
              Logística / Dispatch
            </h2>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-carbone-teal text-carbone-charcoal px-3 py-1.5 rounded-lg text-[9px] font-black uppercase shadow-lg"
            >
              + Contra Entrega
            </button>
          </div>

          <div className="flex p-1 bg-zinc-100 dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => setActiveTab("PENDING")}
              className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2 ${
                activeTab === "PENDING"
                  ? "bg-white dark:bg-zinc-800 text-carbone-teal shadow-md"
                  : "text-zinc-400"
              }`}
            >
              Tickets
              {pendingCount > 0 && (
                <span className="bg-carbone-teal text-white px-1.5 py-0.5 rounded text-[8px]">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("VALIDATE")}
              className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2 ${
                activeTab === "VALIDATE"
                  ? "bg-white dark:bg-zinc-800 text-carbone-red shadow-md"
                  : "text-zinc-400"
              }`}
            >
              Validar
              {toValidateCount > 0 && (
                <span className="bg-carbone-red text-white px-1.5 py-0.5 rounded text-[8px]">
                  {toValidateCount}
                </span>
              )}
            </button>
          </div>

          <div className="relative group">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="w-full pl-4 pr-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl text-xs font-bold outline-none focus:border-carbone-teal transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {sidebarRequests.map((req) => (
            <div
              key={req.id}
              className={`p-4 rounded-2xl border bg-white dark:bg-zinc-950 shadow-sm transition-all hover:shadow-md ${
                req.status === PickupStatus.FAILED_PICKUP
                  ? "border-rose-300"
                  : "border-zinc-100 dark:border-zinc-800 hover:border-carbone-teal"
              }`}
            >
              <div
                className="flex justify-between items-start gap-2 mb-3 cursor-pointer"
                onClick={() => setSelectedCaseForDetail(req)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded-md border italic text-carbone-teal bg-carbone-teal/5 border-carbone-teal/10">
                      {req.requestCode}
                    </span>
                    <Badge status={req.status} />
                  </div>
                  <h3 className="text-xs font-black uppercase truncate italic leading-tight text-carbone-charcoal dark:text-white">
                    {req.clientName}
                  </h3>
                </div>
              </div>

              {activeTab === "PENDING" ? (
                <select
                  onChange={(e) => onAssignToRoute(req.id, Number(e.target.value))}
                  defaultValue=""
                  className="w-full px-4 py-2 bg-zinc-100 dark:bg-zinc-900 border rounded-lg text-[9px] font-black uppercase italic outline-none"
                >
                  <option value="" disabled>
                    Asignar Ruta...
                  </option>
                  {ROUTES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  onClick={() => setSelectedCaseForDetail(req)}
                  className="w-full py-2 rounded-lg text-[10px] font-black uppercase bg-carbone-teal text-carbone-charcoal"
                >
                  Validar
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
        <header className="px-8 pt-8 pb-4 shrink-0">
          <h1 className="text-2xl font-black italic uppercase text-carbone-charcoal dark:text-white">
            Matriz de Rutas
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto px-8 pb-8 custom-scrollbar">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {ROUTES.map((route) => {
              const tickets = routeGroups[route.id] ?? [];
              const hasLoad = tickets.length > 0;
              const currentDriverUserId = tickets.find((t) => t.driverUserId)?.driverUserId ?? "";

              return (
                <div
                  key={route.id}
                  className={`bg-white dark:bg-zinc-900 rounded-[2rem] border-2 p-4 shadow-lg transition-all duration-300 ${
                    hasLoad
                      ? "border-carbone-teal/30 ring-4 ring-carbone-teal/5"
                      : "border-zinc-100 opacity-60"
                  }`}
                >
                  <h3 className="text-[9px] font-black uppercase italic text-zinc-400 mb-4">
                    {route.name}
                  </h3>

                  <div
                    onClick={() => hasLoad && setSelectedRouteForList(route.id)}
                    className="flex-1 flex flex-col items-center justify-center py-4 cursor-pointer"
                  >
                    <div className="text-3xl font-black italic">{tickets.length}</div>
                    <span className="text-[8px] font-black uppercase text-zinc-400">Tickets</span>
                  </div>

                  <div className="pt-3 border-t">
                    <select
                      value={currentDriverUserId}
                      onChange={(e) => onAssignDriverToRoute(route.id, e.target.value)}
                      className="w-full py-2 px-3 rounded-lg text-[9px] font-black uppercase bg-zinc-50 dark:bg-zinc-950 border outline-none"
                    >
                      <option value="">-- CHOFER --</option>
                      {DRIVERS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );

  return (
    <div className="h-full bg-zinc-50 dark:bg-carbone-charcoal overflow-hidden">
      {isMobile ? (viewMode === "DASHBOARD" ? renderMobileDashboard() : renderMobileList()) : renderDesktop()}

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
            <header className="p-8 border-b bg-zinc-50 dark:bg-zinc-950/50 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-black italic uppercase leading-none">
                  Nueva Devolución Contra Entrega
                </h2>
                <p className="text-[10px] text-carbone-teal font-black uppercase mt-1">
                  Ingreso Directo a Validación
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-zinc-400 hover:text-carbone-red"
              >
                ✕
              </button>
            </header>

            <form onSubmit={handleCreateSubmit} className="p-8 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-zinc-400 uppercase">Cód. Cliente</label>
                  <input
                    type="text"
                    value={createFormData.clientCode}
                    onChange={(e) => handleClientCodeChange(e.target.value)}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black text-xs outline-none focus:border-carbone-teal"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-zinc-400 uppercase">Nombre</label>
                  <input
                    type="text"
                    value={createFormData.clientName}
                    onChange={(e) => setCreateFormData({ ...createFormData, clientName: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black text-xs outline-none focus:border-carbone-teal"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-zinc-400 uppercase">Dirección / Observación</label>
                <textarea
                  value={createFormData.pickupAddress}
                  onChange={(e) => setCreateFormData({ ...createFormData, pickupAddress: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border rounded-xl font-black text-xs outline-none h-20"
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800 active:scale-95 transition-all"
              >
                Crear Solicitud Validada
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedRouteForList != null && (
        <div
          className="fixed inset-0 z-[150] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedRouteForList(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 w-full max-w-xl max-h-[80vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="p-6 border-b flex justify-between items-center bg-zinc-50 dark:bg-zinc-950">
              <h2 className="text-xl font-black uppercase italic tracking-tighter">
                {selectedRouteName}
              </h2>
              <button
                onClick={() => setSelectedRouteForList(null)}
                className="p-2 text-zinc-400 hover:text-carbone-red"
              >
                ✕
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5 bg-zinc-50 dark:bg-carbone-charcoal custom-scrollbar">
              {(routeGroups[selectedRouteForList] ?? []).map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl border-2 flex items-center justify-between bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800"
                >
                  <div className="flex-1 cursor-pointer" onClick={() => setSelectedCaseForDetail(req)}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[8px] font-black text-carbone-teal bg-carbone-teal/5 px-2 py-0.5 rounded-md border">
                        {req.requestCode}
                      </span>
                      <Badge status={req.status} />
                    </div>
                    <h3 className="text-xs font-black uppercase italic text-carbone-charcoal dark:text-white leading-none">
                      {req.clientName}
                    </h3>
                  </div>

                  <button
                    onClick={() => onUnassignFromRoute(req.id)}
                    className="p-2.5 text-carbone-red bg-carbone-red/5 rounded-lg hover:bg-carbone-red hover:text-white transition-all"
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedCaseForDetail && (
        <CaseDetail
          request={selectedCaseForDetail}
          onClose={() => setSelectedCaseForDetail(null)}
          isCoordinator={true}
          onCoordinatorValidate={(obs) => {
            onValidate(selectedCaseForDetail.id, obs);
            setSelectedCaseForDetail(null);
          }}
          onCoordinatorReschedule={() => {
            onReschedule && onReschedule(selectedCaseForDetail.id);
            setSelectedCaseForDetail(null);
          }}
          onCoordinatorEscalate={(obs) => {
            onEscalateToAdmin && onEscalateToAdmin(selectedCaseForDetail.id, obs);
            setSelectedCaseForDetail(null);
          }}

          // ✅ NUEVO: subir evidencia
          onAddPickupPhoto={(photoUrl) => {
            onAddPickupPhoto && onAddPickupPhoto(selectedCaseForDetail.id, photoUrl);
          }}

          // ✅ NUEVO: marcar recolectado
          onMarkPickedUp={() => {
            onMarkPickedUp && onMarkPickedUp(selectedCaseForDetail.id);
            setSelectedCaseForDetail(null);
          }}
        />
      )}
    </div>
  );
};