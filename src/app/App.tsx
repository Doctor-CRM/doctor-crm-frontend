import { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProtectedRoute } from "@/core/auth/ProtectedRoute";
import HomePage from "@/features/home/pages/HomePage";
import LoginPage from "@/features/auth/pages/LoginPage";
import SignupPage from "@/features/auth/pages/SignupPage";

const DoctorDashboard = lazy(() => import("@/features/doctor/pages/DoctorDashboard"));
const PatientDashboard = lazy(() => import("@/features/patient/pages/PatientDashboard"));
const AdminDashboard = lazy(() => import("@/features/admin/pages/AdminDashboard"));
const ReceptionistDashboard = lazy(
  () => import("@/features/receptionist/pages/ReceptionistDashboard")
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5,
    },
  },
});

const PageFallback = (
  <div style={{ padding: "32px", textAlign: "center", color: "#64748b", fontSize: "15px" }}>
    Loading portal...
  </div>
);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Suspense fallback={PageFallback}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={["doctor"]}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient"
              element={
                <ProtectedRoute allowedRoles={["patient"]}>
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/receptionist"
              element={
                <ProtectedRoute allowedRoles={["receptionist", "reception", "recipient"]}>
                  <ReceptionistDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
