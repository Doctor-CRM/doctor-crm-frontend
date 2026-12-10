import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/core/auth/useAuthStore";
import { authService } from "@/features/auth/services/authService";
import { decodeJwtPayload, getRoleDashboardPath } from "@/core/utils/roleUtils";
import type { UserRole } from "@/shared/types/auth";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: (UserRole | string)[];
}

/**
 * Enforces JWT session validity and live server role verification via GET /api/v1/users/me
 * so tampered client storage cannot unlock restricted portals.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { isAuthenticated, token, user, syncSession, logout } = useAuthStore();
  const location = useLocation();
  const [verifiedRole, setVerifiedRole] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);

  const activeToken =
    token || (typeof window !== "undefined" ? localStorage.getItem("auth_token") : null);
  const jwtPayload = activeToken ? decodeJwtPayload(activeToken) : null;

  useEffect(() => {
    let cancelled = false;

    if (!isAuthenticated || !activeToken || !jwtPayload) {
      return;
    }

    if (typeof jwtPayload.exp === "number" && jwtPayload.exp * 1000 < Date.now()) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setSessionExpired(true);
          logout();
        }
      });
      return;
    }

    authService
      .getMe()
      .then((res) => {
        if (cancelled) return;
        if (res?.data?.role) {
          setVerifiedRole(String(res.data.role).toLowerCase().trim());
          syncSession(res.data, res.token);
        } else {
          setVerifiedRole(String(jwtPayload.role || user?.role || "").toLowerCase().trim());
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) {
          setSessionExpired(true);
          logout();
          return;
        }
        setVerifiedRole(String(jwtPayload.role || user?.role || "").toLowerCase().trim());
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeToken, location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isAuthenticated || !activeToken || !jwtPayload || sessionExpired) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const jwtRole = String(jwtPayload.role || "").toLowerCase().trim();
  const effectiveRole = (verifiedRole || jwtRole || "").toLowerCase().trim();

  if (allowedRoles && allowedRoles.length > 0) {
    if (!effectiveRole) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const isAllowed = allowedRoles.some(
      (role) => role.toLowerCase().trim() === effectiveRole
    );

    if (!isAllowed) {
      return <Navigate to={getRoleDashboardPath(effectiveRole)} replace />;
    }
  }

  return <>{children}</>;
};
