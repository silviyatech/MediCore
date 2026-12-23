
import type { UserProfile } from "../types/auth";

export const USER_ROLES = {
  SUPER_ADMIN: "Super Administrator",
  RECEPTIONIST: "Receptionist",
  DOCTOR: "Doctor",
  NURSE: "Nurse",
  LABORATORY_TECHNICIAN: "Laboratory Technician",
  PHARMACIST: "Pharmacist",
  ACCOUNTANT: "Accountant",
  PATIENT: "Patient",
} as const;

export type UserRole =
  (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const hasRole = (
  user: UserProfile | null,
  role: UserRole
): boolean => {
  return user?.roles?.includes(role) ?? false;
};

export const hasAnyRole = (
  user: UserProfile | null,
  roles: UserRole[]
): boolean => {
  if (!user) return false;

  return roles.some((role) => user.roles.includes(role));
};

export const isSuperAdmin = (
  user: UserProfile | null
): boolean => {
  return hasRole(user, USER_ROLES.SUPER_ADMIN);
};
