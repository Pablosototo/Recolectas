import { UserRole, User, PickupStatus, PickupRequest } from "./types";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// src/constants.ts
export const DRIVERS = [
  // ⚠️ IMPORTANTÍSIMO: estos IDs deben ser GUID reales (User.Id del backend)
  { id: "42EACDE1-77C0-4D9D-9189-AA6F718FF2C6", name: "Juan Pérez" },
  { id: "11111111-1111-1111-1111-111111111111", name: "Carlos Rodríguez" },
  { id: "22222222-2222-2222-2222-222222222222", name: "Mario Gómez" },
  { id: "33333333-3333-3333-3333-333333333333", name: "Luis Martínez" },
  { id: "44444444-4444-4444-4444-444444444444", name: "Pedro Sánchez" },
];

export const ROUTES = [
  { id: 1, name: "LUNES" },
  { id: 2, name: "MARTES" },
  { id: 3, name: "MIÉRCOLES" },
  { id: 4, name: "JUEVES" },
  { id: 5, name: "VIERNES" },
  { id: 6, name: "RUTA ESPECIAL A" },
  { id: 7, name: "RUTA ESPECIAL B" },
  { id: 8, name: "RUTA ESPECIAL C" },
];

export const MANDATORY_REASON = "05.- ERROR DE INVENTARIO";
export const TECH_REASONS = ["10.- GARANTIA"];

export const INITIAL_REASONS = [
  "01.- ERROR DE DESPACHO",
  "02.- ERROR DE CAJA / FACTURACION",
  "03.- ERROR DE VENTAS",
  "04.- DEFECTO DE FABRICA",
  MANDATORY_REASON,
  "06.- RETRACTO",
  "07.- MERCANCIA NO DESEADA",
  "08.- MERCANCIA FALTANTE",
  "09.- MERCANCIA SOBRANTE",
  "10.- GARANTIA",
  "11.- DEVOLUCION CONTRA ENTREGA",
];

export const MOCK_USERS: User[] = [
  {
    id: "B05F4CAE-8D9C-4084-AC82-DF861A1DB89E",
    username: "vendedor",
    name: "Vendedor Demo",
    role: UserRole.SELLER,
    email: "vendedor@carbonecr.com",
    password: "123",
  },
  {
    id: "ED354DFE-7E9F-4ABA-AF2D-E75EEFEB404E",
    username: "admin",
    name: "Admin Carbone",
    role: UserRole.ADMIN,
    email: "admin@carbonecr.com",
    password: "admin",
  },
  {
    id: "25828F21-8452-4177-BAD5-070F40671174",
    username: "logistica",
    name: "Coord. Logística",
    role: UserRole.COORDINATOR,
    email: "logistica@carbonecr.com",
    password: "123",
  },
  {
    id: "42EACDE1-77C0-4D9D-9189-AA6F718FF2C6",
    username: "chofer1",
    name: "Chofer Juan",
    role: UserRole.DRIVER,
    email: "juan@carbonecr.com",
    password: "123",
  },
  {
    id: "3E1E2BDE-A3F6-4DC2-89CB-C462F8C15A6D",
    username: "despacho",
    name: "Aux. Despacho",
    role: UserRole.DESPACHO,
    email: "despacho@carbonecr.com",
    password: "123",
  },
  {
    id: "B2A68072-C299-4B28-AB6C-2C191BCE615E",
    username: "taller",
    name: "Taller Central",
    role: UserRole.SERVICE_TECH,
    email: "soporte@carbonecr.com",
    password: "123",
  },
  {
    id: "E529E00E-5B62-4A4A-A2C6-03651A523A95",
    username: "caja",
    name: "Caja 01",
    role: UserRole.CASHIER,
    email: "caja01@carbonecr.com",
    password: "123",
  },
  {
    id: "319745AB-AC90-4B77-A82F-56C962E9239F",
    username: "auxiliar",
    name: "Auxiliar Demo",
    role: UserRole.AUX_VENTAS,
    email: "auxiliar@carbonecr.com",
    password: "123",
  },
];

export const MOCK_REQUESTS: PickupRequest[] = [];