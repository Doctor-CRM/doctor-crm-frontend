import type { UserRole } from "../types/auth";

export const getRoleDashboardPath = (role?: UserRole | string): string => {
  if (!role) return "/";
  const normalizedRole = role.toLowerCase().trim();

  switch (normalizedRole) {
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
  const normalizedRole = role.toLowerCase().trim();
  switch (normalizedRole) {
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
 * Extract active username reliably from User object, stored auth, or fallback
 */
export const getEffectiveUsername = (
  user?: { username?: string; name?: string; role?: string } | null
): string => {
  if (user?.username && user.username.trim()) {
    return user.username.trim();
  }
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("logged_in_username");
    if (stored && stored.trim()) {
      return stored.trim();
    }
  }
  if (user?.name && user.name.trim()) {
    return user.name.trim();
  }
  return "";
};

/**
 * Extract active display name reliably from User object, stored auth, or username fallback
 */
export const getEffectiveDisplayName = (
  user?: { username?: string; name?: string; role?: string } | null
): string => {
  if (user?.name && user.name.trim()) {
    return user.name.trim();
  }
  if (typeof window !== "undefined") {
    const storedName = localStorage.getItem("logged_in_name");
    if (storedName && storedName.trim()) {
      return storedName.trim();
    }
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
 * Safely parse base64 JWT payload in browser environment
 */
export function decodeJwtPayload(token: string): JwtPayloadData | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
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

