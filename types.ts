export enum UserRole {
  SELLER = "SELLER",
  ADMIN = "ADMIN",
  COORDINATOR = "COORDINATOR",
  DRIVER = "DRIVER",
  DESPACHO = "DESPACHO",
  SERVICE_TECH = "SERVICE_TECH",
  CASHIER = "CASHIER",
  AUX_VENTAS = "AUX_VENTAS",
}

export const UserRoleLabel: Record<UserRole, string> = {
  [UserRole.SELLER]: "Vendedor",
  [UserRole.ADMIN]: "Administrador",
  [UserRole.COORDINATOR]: "Coordinador de Rutas",
  [UserRole.DRIVER]: "Chofer",
  [UserRole.DESPACHO]: "Despacho",
  [UserRole.SERVICE_TECH]: "Servicio Técnico",
  [UserRole.CASHIER]: "Caja",
  [UserRole.AUX_VENTAS]: "Auxiliar de Ventas",
};

export enum PickupStatus {
  PENDING_INVOICE = "Pendiente de Factura",
  PENDING_APPROVAL = "Pendiente Aprobación",
  REJECTED = "Rechazada",
  PENDING_ASSIGNMENT = "Pendiente Asignación",
  ASSIGNED = "Asignada a Chofer",
  PICKED_UP = "Recolectado",
  FAILED_PICKUP = "Intento Fallido",
  IN_WORKSHOP = "En Taller",
  VALIDATED = "Validado por Logística",
  PENDING_CASHIER = "Pendiente Caja",
  READY_TO_CLOSE = "Listo para Cierre",
  CLOSED = "Cerrado",
}

export interface ReturnReasonOption {
  id: number;
  name: string;
  code?: string;
  isMandatory?: boolean;
  isTech?: boolean;
}

export interface PickupItem {
  code: string;
  quantity: number; // Cantidad actual/recolectada
  requestedQuantity?: number; // Cantidad original solicitada
  validated?: boolean;
}

export interface PickupRequest {
  id: string; // GUID string desde backend
  requestCode: string;

  clientCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  pickupAddress: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoicePhotoUrl?: string | null;
  pickupPhotoUrl?: string | null;
  creditNotePhotoUrl?: string | null;
  creditNoteNumber?: string | null;
  // compat si antes base64:
  invoicePhoto?: string;
  pickupPhoto?: string;
  creditNotePhoto?: string;
  returnReason: string;
  reasonId?: number | null;
  items: PickupItem[];
  sellerName: string;
  sellerId: string;
  status: PickupStatus;
  rejectionReason?: string;
  isEscalated?: boolean;
  driverId?: string;
  cashierId?: string;
  routeName?: string;
  adminObservations?: string;
  coordinatorObservations?: string;
  workshopCaseNumber?: string;
  solutionType?: string;
  createdAt: string;
  approvedAt?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  validatedAt?: string;
  cashierProcessedAt?: string;
  closedAt?: string;
  routeId?: number | null;
  driverUserId?: string | null;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  email?: string;
  password?: string;
}
