// src/mappers/roleMapper.ts
import { UserRole } from "../../types";

// RoleCode del API -> UserRole del Front
export function mapRoleCodeToUserRole(roleCode: string): UserRole {
  const code = (roleCode || "").toUpperCase().trim();

  switch (code) {
    case "SELLER":
      return UserRole.SELLER;
    case "ADMIN":
      return UserRole.ADMIN;
    case "COORDINATOR":
      return UserRole.COORDINATOR;
    case "DRIVER":
      return UserRole.DRIVER;
    case "DESPACHO":
      return UserRole.DESPACHO;
    case "SERVICE_TECH":
      return UserRole.SERVICE_TECH;
    case "CASHIER":
      return UserRole.CASHIER;
    case "AUX_VENTAS":
      return UserRole.AUX_VENTAS;

    default:
      // fallback seguro
      return UserRole.SELLER;
  }
}
