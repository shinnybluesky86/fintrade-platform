import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

/**
 * Hook to protect routes that require master access
 * Redirects to master gateway if access not granted
 */
export function useMasterAccessGuard(side: "user" | "admin") {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const masterToken = localStorage.getItem(`masterAccessToken_${side}`);

    // If accessing a protected route without token, redirect to gateway
    if (!masterToken) {
      if (side === "user" && location.pathname.startsWith("/user")) {
        navigate("/user/master-gateway", { replace: true });
      } else if (side === "admin" && location.pathname.startsWith("/admin")) {
        navigate("/admin/master-gateway", { replace: true });
      }
    }
  }, [navigate, location.pathname, side]);
}

/**
 * Clear master access token on logout
 */
export function clearMasterAccess(side: "user" | "admin") {
  localStorage.removeItem(`masterAccessToken_${side}`);
}

/**
 * Check if master access is granted
 */
export function hasMasterAccess(side: "user" | "admin"): boolean {
  return !!localStorage.getItem(`masterAccessToken_${side}`);
}
