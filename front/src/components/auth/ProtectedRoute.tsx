import { Navigate } from "react-router-dom";
import { useUserStore } from "@/stores/userStore";

interface Props {
  allow: Array<"guest" | "student" | "admin">;
  redirectTo: string;
  children: React.ReactNode;
}

export default function ProtectedRoute({
  allow,
  redirectTo,
  children,
}: Props) {
  const { role, isLoggedIn } = useUserStore();
  const effectiveRole = isLoggedIn ? role : "guest";

  if (!allow.includes(effectiveRole)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
