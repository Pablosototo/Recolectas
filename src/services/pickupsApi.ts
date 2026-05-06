// src/services/pickupsApi.ts
import { apiFetch } from "./apiClient";
import type { PickupRequest, PickupItem, ReturnReasonOption } from "../../types";
import { PickupStatus } from "../../types";

/* ============================
   API DTOs (Backend shape)
============================ */

type ApiPickupItem = {
  itemCode: string;
  requestedQuantity: number;
  quantity: number;
  validated?: boolean;
};

type ApiPickupRequest = {
  pickupRequestId: string;
  requestCode: string;

  clientCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  pickupAddress: string;

  invoiceNumber: string;
  invoiceDate: string; // o ISO
  createdAt: string;

  statusId: number;
  reasonId?: number | null;

  sellerUserId: string;
  sellerName?: string | null;

  // ✅ LOGÍSTICA (ESTO DEBE VENIR EN EL GET)
  routeId?: number | null;        // int?
  routeName?: string | null;      // opcional si lo guardas
  driverUserId?: string | null;   // GUID string

  cashierUserId?: string | null;
  isEscalated?: boolean;

  invoicePhotoUrl?: string | null;
  pickupPhotoUrl?: string | null;
  creditNotePhotoUrl?: string | null;
  creditNoteNumber?: string | null;

  rejectionReason?: string | null;

  // si luego agregas estos, aquí quedan listos:
  adminObservations?: string | null;
  coordinatorObservations?: string | null;
  workshopCaseNumber?: string | null;
  solutionType?: string | null;

  approvedAt?: string | null;
  assignedAt?: string | null;
  pickedUpAt?: string | null;
  validatedAt?: string | null;
  cashierProcessedAt?: string | null;
  closedAt?: string | null;

  items: ApiPickupItem[];
};

/* ============================
   UPDATE DTO (API)
============================ */

type ApiUpdatePickupItemDto = {
  itemCode: string;
  requestedQuantity: number;
};

type ApiUpdatePickupRequestDto = {
  clientCode?: string | null;
  clientEmail?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  pickupAddress?: string | null;

  invoiceDate?: string | null;
  invoiceNumber?: string | null;

  invoicePhotoUrl?: string | null;

  reasonId?: number | null;
  statusId?: number | null;

  // ✅ LOGÍSTICA
  routeName?: string | null; // si lo usas en backend
  routeId?: number | null;   // int?
  driverUserId?: string | null; // GUID string

  items?: ApiUpdatePickupItemDto[] | null;
};

/* ============================
   STATUS MAP (ID -> UI enum)
============================ */

function mapStatusIdToUi(statusId: number): PickupStatus {
  switch (statusId) {
    case 1:
      return PickupStatus.PENDING_INVOICE;
    case 2:
      return PickupStatus.PENDING_APPROVAL;
    case 3:
      return PickupStatus.REJECTED;
    case 4:
      return PickupStatus.PENDING_ASSIGNMENT;
    case 5:
      return PickupStatus.ASSIGNED;
    case 6:
      return PickupStatus.PICKED_UP;
    case 7:
      return PickupStatus.FAILED_PICKUP;
    case 8:
      return PickupStatus.IN_WORKSHOP;
    case 9:
      return PickupStatus.VALIDATED;
    case 10:
      return PickupStatus.PENDING_CASHIER;
    case 11:
      return PickupStatus.READY_TO_CLOSE;
    case 12:
      return PickupStatus.CLOSED;
    default:
      return PickupStatus.PENDING_INVOICE;
  }
}

/* ============================
   MAPPERS
============================ */

// API -> UI
function mapApiToUi(api: ApiPickupRequest): PickupRequest {
  return {
    id: api.pickupRequestId,
    requestCode: api.requestCode,

    clientCode: api.clientCode ?? "",
    clientName: api.clientName ?? "",
    clientEmail: api.clientEmail ?? "",
    clientPhone: api.clientPhone ?? "",
    pickupAddress: api.pickupAddress ?? "",

    invoiceNumber: api.invoiceNumber ?? "",
    invoiceDate: (api.invoiceDate ?? "") as any,

    invoicePhotoUrl: api.invoicePhotoUrl ?? null,
    pickupPhotoUrl: api.pickupPhotoUrl ?? null,
    creditNotePhotoUrl: api.creditNotePhotoUrl ?? null,
    creditNoteNumber: api.creditNoteNumber ?? null,

    // ✅ LOGÍSTICA (AQUÍ ESTABA EL BUG: usabas r.routeId)
    routeId: api.routeId == null ? null : Number(api.routeId),
    routeName: api.routeName ?? null,
    driverUserId: api.driverUserId ?? null,

    // compat (si tu UI aún los usa)
    driverId: api.driverUserId ?? undefined,
    cashierId: api.cashierUserId ?? undefined,

    // compat base64 antiguos
    invoicePhoto: "",
    pickupPhoto: "",
    creditNotePhoto: "",

    // reason
    returnReason: "",
    reasonId: api.reasonId ?? null,

    items: (api.items ?? []).map((it) => ({
      code: it.itemCode ?? "",
      requestedQuantity: it.requestedQuantity ?? 1,
      quantity: it.quantity ?? 0,
      validated: it.validated ?? false,
    })),

    sellerName: api.sellerName ?? "",
    sellerId: api.sellerUserId ?? "",

    status: mapStatusIdToUi(api.statusId),

    rejectionReason: api.rejectionReason ?? undefined,
    isEscalated: api.isEscalated ?? false,

    adminObservations: api.adminObservations ?? undefined,
    coordinatorObservations: api.coordinatorObservations ?? undefined,
    workshopCaseNumber: api.workshopCaseNumber ?? undefined,
    solutionType: api.solutionType ?? undefined,

    createdAt: api.createdAt,
    approvedAt: api.approvedAt ?? undefined,
    assignedAt: api.assignedAt ?? undefined,
    pickedUpAt: api.pickedUpAt ?? undefined,
    validatedAt: api.validatedAt ?? undefined,
    cashierProcessedAt: api.cashierProcessedAt ?? undefined,
    closedAt: api.closedAt ?? undefined,
  };
}

// UI -> API (ITEMS)
function mapUiItemsToApi(items: PickupItem[] | undefined): ApiUpdatePickupItemDto[] {
  return (items ?? [])
    .filter((it) => (it.code ?? "").trim().length > 0)
    .map((it) => ({
      itemCode: it.code.trim().toUpperCase(),
      requestedQuantity: Number(it.requestedQuantity ?? it.quantity ?? 1) || 1,
    }));
}

/* ============================
   API CALLS
============================ */

export async function createPickup(payload: {
  clientCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  pickupAddress: string;
  invoiceNumber: string;
  invoiceDate: string; // "YYYY-MM-DD" o ISO
  reasonId?: number | null;
  items?: { code: string; requestedQuantity: number }[];
}) {
  const dto = {
    clientCode: payload.clientCode,
    clientName: payload.clientName,
    clientEmail: payload.clientEmail,
    clientPhone: payload.clientPhone,
    pickupAddress: payload.pickupAddress,
    invoiceNumber: payload.invoiceNumber,
    invoiceDate: payload.invoiceDate.includes("T")
      ? payload.invoiceDate
      : `${payload.invoiceDate}T00:00:00`,
    reasonId: payload.reasonId ?? null,
    items: (payload.items ?? []).map((it) => ({
      itemCode: it.code.trim().toUpperCase(),
      requestedQuantity: Number(it.requestedQuantity) || 1,
    })),
  };

  return apiFetch("/api/pickups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
}

export async function getPickups(): Promise<PickupRequest[]> {
  const data = await apiFetch("/api/pickups");
  return (data ?? []).map(mapApiToUi);
}

export async function updatePickup(
  id: string,
  updates: Partial<PickupRequest> & {
    statusId?: number;
    reasonId?: number | null;
    routeId?: number | null;
    routeName?: string | null;
    driverUserId?: string | null;
  },
) {
  const dto: ApiUpdatePickupRequestDto = {};

  // ✅ solo agregar si viene definido en "updates"
  if ("clientCode" in updates) dto.clientCode = updates.clientCode ?? null;
  if ("clientName" in updates) dto.clientName = updates.clientName ?? null;
  if ("clientEmail" in updates) dto.clientEmail = updates.clientEmail ?? null;
  if ("clientPhone" in updates) dto.clientPhone = updates.clientPhone ?? null;
  if ("pickupAddress" in updates) dto.pickupAddress = updates.pickupAddress ?? null;

  if ("invoiceNumber" in updates) dto.invoiceNumber = updates.invoiceNumber ?? null;

  if ("invoiceDate" in updates) {
    dto.invoiceDate = updates.invoiceDate
      ? String(updates.invoiceDate).includes("T")
        ? String(updates.invoiceDate)
        : `${updates.invoiceDate}T00:00:00`
      : null;
  }

  if ("invoicePhotoUrl" in updates) dto.invoicePhotoUrl = updates.invoicePhotoUrl ?? null;

  if ("reasonId" in updates) dto.reasonId = updates.reasonId ?? null;
  if ("statusId" in updates) dto.statusId = updates.statusId ?? null;

  // ✅ LOGÍSTICA
  if ("routeId" in updates) dto.routeId = updates.routeId ?? null;
  if ("routeName" in updates) dto.routeName = updates.routeName ?? null;
  if ("driverUserId" in updates) dto.driverUserId = updates.driverUserId ?? null;

  // ✅ items solo si vienen definidos (si mandás [] borra)
  if ("items" in updates) dto.items = updates.items ? mapUiItemsToApi(updates.items) : [];

  return apiFetch(`/api/pickups/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
}

/* ============================
   CATALOG (Return Reasons)
============================ */

export async function getReturnReasons(): Promise<ReturnReasonOption[]> {
  const data = await apiFetch("/api/return-reasons");
  return (data ?? []).map((x: any) => ({
    id: Number(x.id),
    name: String(x.name),
    code: x.code,
    isMandatory: x.isMandatory,
    isTech: x.isTech,
  }));
}

/* ============================
   DOCUMENT UPLOAD
============================ */

export async function uploadPickupDocument(
  pickupRequestId: string,
  type: "INVOICE" | "CREDIT_NOTE" | "PICKUP",
  file: File,
): Promise<{
  photoUrl: string;
  fileName?: string;
  contentType?: string;
  sizeBytes?: number;
}> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(
    `http://localhost:5000/api/pickups/${pickupRequestId}/documents?type=${type}`,
    {
      method: "POST",
      body: formData,
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`,
      },
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Error subiendo documento");
  }

  return res.json();
}

export function resolvePhotoUrl(url: string) {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `http://localhost:5000${url}`;
}