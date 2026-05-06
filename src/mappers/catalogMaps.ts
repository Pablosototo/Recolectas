// src/mappers/catalogMaps.ts

// IMPORTANTE:
// Estos IDs deben coincidir con lo que hay en tu DB (tabla app.Statuses y app.ReturnReasons).
// Si corriste mi script, normalmente quedan así por el orden de INSERT/MERGE,
// pero confirmalo con un SELECT.

export const STATUS_ID: Record<string, number> = {
  PENDING_INVOICE: 1,
  PENDING_APPROVAL: 2,
  REJECTED: 3,
  PENDING_ASSIGNMENT: 4,
  ASSIGNED: 5,
  PICKED_UP: 6,
  FAILED_PICKUP: 7,
  IN_WORKSHOP: 8,
  VALIDATED: 9,
  PENDING_CASHIER: 10,
  READY_TO_CLOSE: 11,
  CLOSED: 12,
};

// Reasons por código "01".."11"
export const REASON_ID: Record<string, number> = {
  "01": 1,
  "02": 2,
  "03": 3,
  "04": 4,
  "05": 5,
  "06": 6,
  "07": 7,
  "08": 8,
  "09": 9,
  "10": 10,
  "11": 11,
};

// Helpers
export const mapStatusToId = (statusCode: keyof typeof STATUS_ID) => STATUS_ID[statusCode];

export const mapReasonTextToCode = (reasonText: string) => {
  // "05.- ERROR DE INVENTARIO" => "05"
  const m = reasonText.match(/^(\d{2})\./);
  return m ? m[1] : "01";
};

export const mapReasonToIdFromText = (reasonText: string) => {
  const code = mapReasonTextToCode(reasonText);
  return REASON_ID[code] ?? 1;
};
