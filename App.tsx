import React, { useEffect, useState, useCallback } from "react";
import { Layout } from "./components/Layout";
import LoginView from "./components/LoginView";
import SellerDashboard from "./components/SellerDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { AuxVentasDashboard } from "./components/AuxVentasDashboard";
import { CoordinatorDashboard } from "./components/CoordinatorDashboard";
import { DriverDashboard } from "./components/DriverDashboard";
import ServiceTechDashboard from "./components/ServiceTechDashboard";
import { CashierDashboard } from "./components/CashierDashboard";
import { getStoredUser, clearAuth } from "./src/services/authStore";
import { mapRoleCodeToUserRole } from "./src/mappers/roleMapper";
import {
  getPickups,
  updatePickup,
  getReturnReasons,
  createPickup,
  uploadPickupDocument,
} from "./src/services/pickupsApi";
import type {
  User,
  PickupRequest,
  ReturnReasonOption,
  PickupItem,
} from "./types";
import { UserRole, PickupStatus } from "./types";

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<PickupRequest[]>([]);
  const [reasonsOptions, setReasonsOptions] = useState<ReturnReasonOption[]>(
    [],
  );
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const handler = () => {
      setUser(null);
      setRequests([]);
      setReasonsOptions([]);
    };
    window.addEventListener("auth:logout", handler);
    return () => window.removeEventListener("auth:logout", handler);
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      setUser({
        id: u.id,
        username: u.username,
        name: u.name,
        role: mapRoleCodeToUserRole(u.role),
      });
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const data = await getPickups();
      setRequests(data);
    } catch (err) {
      console.error("Error cargando pickups:", err);
      setRequests([]);
    }
  }, []);

  const loadCatalogs = useCallback(async () => {
    try {
      const rr = await getReturnReasons();
      setReasonsOptions(rr);
    } catch (err) {
      console.error("Error cargando catálogo de motivos:", err);
      setReasonsOptions([]);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadCatalogs();
      loadRequests();
    }
  }, [user, loadCatalogs, loadRequests]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;

    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const handleUpdateRequest = useCallback(
    async (
      id: string,
      updates: Partial<PickupRequest> & {
        statusId?: number;
        reasonId?: number | null;
        routeId?: number | null;
        driverUserId?: string | null;
        invoiceFile?: File;
      },
    ) => {
      try {
        const { invoiceFile, ...safeUpdates } = updates as any;

        await updatePickup(id, safeUpdates);

        if (invoiceFile) {
          await uploadPickupDocument(id, "INVOICE", invoiceFile);
        }

        await loadRequests();
      } catch (err) {
        console.error("Error actualizando pickup:", err);
      }
    },
    [loadRequests],
  );

  const handleSellerSubmit = useCallback(
    async (payload: any) => {
      try {
        const { invoiceFile, ...pickupData } = payload;

        const created = await createPickup(pickupData);
        const pickupRequestId = created?.pickupRequestId;

        if (invoiceFile && pickupRequestId) {
          await uploadPickupDocument(pickupRequestId, "INVOICE", invoiceFile);
        }

        await loadRequests();
      } catch (err) {
        console.error("Error creando pickup con factura:", err);
      }
    },
    [loadRequests],
  );

  const handleApprove = useCallback(
    async (id: string) => {
      await handleUpdateRequest(id, { statusId: 4 });
    },
    [handleUpdateRequest],
  );

  const handleReject = useCallback(
    async (id: string, reason: string) => {
      await handleUpdateRequest(id, {
        statusId: 3,
      } as any);
    },
    [handleUpdateRequest],
  );

  const handleClose = useCallback(
    (
      id: string,
      obs: string,
      solution: string,
      creditNotePhotoUrl?: string,
      creditNoteNumber?: string,
    ) => {
      console.log("Close (stub):", {
        id,
        obs,
        solution,
        creditNotePhotoUrl,
        creditNoteNumber,
      });
    },
    [],
  );

  const handleUpdateUsers = useCallback((users: User[]) => {
    console.log("UpdateUsers (stub):", users);
  }, []);

  const handleConfirmPickup = useCallback(
    async (id: string, items: PickupItem[], evidenceFile: File) => {
      try {
        await uploadPickupDocument(id, "PICKUP", evidenceFile);
        await handleUpdateRequest(id, { statusId: 6 } as any);
        await loadRequests();
      } catch (err) {
        console.error("Error confirmando recolecta:", err);
      }
    },
    [handleUpdateRequest, loadRequests],
  );

  const handleReportIncident = useCallback(
    async (id: string, reason: string) => {
      await handleUpdateRequest(id, {
        statusId: 7,
      } as any);

      await loadRequests();
    },
    [handleUpdateRequest, loadRequests],
  );

  const renderDashboard = () => {
    if (!user) return <LoginView onLogin={setUser} />;

    switch (user.role) {
      case UserRole.ADMIN:
        return (
          <AdminDashboard
            requests={requests}
            reasonsOptions={reasonsOptions}
            users={[]}
            onUpdateUsers={handleUpdateUsers}
            onApprove={handleApprove}
            onReject={handleReject}
            onClose={handleClose}
            onForceUpdate={handleUpdateRequest}
          />
        );

      case UserRole.SELLER:
      case UserRole.DESPACHO:
        return (
          <SellerDashboard
            user={user}
            requests={requests.filter(
              (r) => (r.sellerId ?? "").toLowerCase() === user.id.toLowerCase(),
            )}
            reasonsOptions={reasonsOptions}
            onSubmit={handleSellerSubmit}
            onEdit={handleUpdateRequest}
          />
        );

      case UserRole.AUX_VENTAS:
        return (
          <AuxVentasDashboard
            user={user}
            requests={requests}
            onAddInvoicePhoto={(id, photoUrl) =>
              handleUpdateRequest(id, {
                invoicePhotoUrl: photoUrl,
                statusId: 2,
              } as any)
            }
            onReject={(id, reason) => console.log("Reject:", id, reason)}
          />
        );

      case UserRole.COORDINATOR:
        return (
          <CoordinatorDashboard
            requests={requests}
            onAssignToRoute={(id, routeId) =>
              handleUpdateRequest(id, { routeId, statusId: 4 } as any)
            }
            onAssignDriverToRoute={async (routeId, driverUserId) => {
              const inRoute = requests.filter(
                (r) =>
                  Number(r.routeId) === Number(routeId) &&
                  r.status === PickupStatus.PENDING_ASSIGNMENT,
              );

              if (inRoute.length === 0) return;

              await Promise.all(
                inRoute.map((r) =>
                  updatePickup(r.id, { driverUserId, statusId: 5 } as any),
                ),
              );

              await loadRequests();
            }}
            onUnassignFromRoute={(id) =>
              handleUpdateRequest(id, { routeId: null, statusId: 4 } as any)
            }
            onValidate={(id, obs) =>
              handleUpdateRequest(id, {
                statusId: 9,
                coordinatorObservations: obs,
              } as any)
            }
            onReschedule={(id) =>
              handleUpdateRequest(id, { statusId: 4 } as any)
            }
            onEscalateToAdmin={(id, obs) =>
              handleUpdateRequest(id, {
                isEscalated: true,
                coordinatorObservations: obs,
              } as any)
            }
            onCoordinatorCreate={(data) => {
              console.log("Coordinator create (pendiente):", data);
            }}
            onAddPickupPhoto={(id, photoUrl) => {
              loadRequests();
            }}
            onMarkPickedUp={(id) =>
              handleUpdateRequest(id, { statusId: 6 } as any)
            }
          />
        );

      case UserRole.DRIVER:
        return (
          <DriverDashboard
            user={user}
            requests={requests.filter(
              (r) =>
                (r.driverUserId ?? "").toLowerCase() ===
                  user.id.toLowerCase() && r.status === PickupStatus.ASSIGNED,
            )}
            onConfirmPickup={handleConfirmPickup}
            onReportIncident={handleReportIncident}
          />
        );

      case UserRole.SERVICE_TECH:
        return <ServiceTechDashboard user={user} requests={requests} />;

      case UserRole.CASHIER:
        return <CashierDashboard user={user} requests={requests} />;

      default:
        return (
          <div className="p-10 text-center font-black uppercase italic opacity-20">
            Rol no implementado
          </div>
        );
    }
  };

  return (
    <Layout
      user={user}
      onLogout={() => {
        clearAuth();
        setUser(null);
        setRequests([]);
        setReasonsOptions([]);
      }}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      {renderDashboard()}
    </Layout>
  );
};

export default App;
