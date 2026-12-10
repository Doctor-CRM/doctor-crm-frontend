import type { UserRole } from "@/shared/types/auth";

export const getRoleDashboardPath = (role?: UserRole | string): string => {
  if (!role) return "/";
  switch (role.toLowerCase().trim()) {
    case "doctor":
      return "/doctor";
    case "patient":
      return "/patient";
    case "admin":
      return "/admin";
    case "receptionist":
    case "reception":
    case "recipient":
      return "/receptionist";
    default:
      return "/";
  }
};

export const formatRoleName = (role?: UserRole | string): string => {
  if (!role) return "User";
  switch (role.toLowerCase().trim()) {
    case "doctor":
      return "Doctor";
    case "patient":
      return "Patient";
    case "admin":
      return "Admin";
    case "receptionist":
    case "reception":
    case "recipient":
      return "Receptionist";
    default:
      return role;
  }
};

/**
 * Resolves the active username from memory, persisted auth storage, or fallback display name.
 */
export const getEffectiveUsername = (
  user?: { username?: string; name?: string; role?: string } | null
): string => {
  if (user?.username?.trim()) return user.username.trim();
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("logged_in_username");
    if (stored?.trim()) return stored.trim();
  }
  if (user?.name?.trim()) return user.name.trim();
  return "";
};

/**
 * Resolves the active display name for UI headers with username fallback.
 */
export const getEffectiveDisplayName = (
  user?: { username?: string; name?: string; role?: string } | null
): string => {
  if (user?.name?.trim()) return user.name.trim();
  if (typeof window !== "undefined") {
    const storedName = localStorage.getItem("logged_in_name");
    if (storedName?.trim()) return storedName.trim();
  }
  return getEffectiveUsername(user);
};

export interface JwtPayloadData {
  username?: string;
  preferred_username?: string;
  sub?: string;
  role?: string;
  roles?: string[];
  name?: string;
  email?: string;
  id?: number | string;
  userId?: number | string;
  exp?: number;
  iat?: number;
  user?: {
    username?: string;
    role?: string;
    name?: string;
  };
}

/**
 * Decodes the Base64URL payload of a JWT without external dependencies.
 */
export function decodeJwtPayload(token: string): JwtPayloadData | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload) as JwtPayloadData;
  } catch {
    return null;
  }
}
