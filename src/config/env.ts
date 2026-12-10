/**
 * Centralized runtime configuration derived from Vite environment variables.
 */
export const env = {
  apiBaseUrl: (
    import.meta.env.VITE_API_BASE_URL || "https://doctor-crm-backend.vercel.app"
  ).replace(/\/+$/, ""),
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  clinicUpiId: "hospitalcrm@icici",
  helplineNumber: "1800-123-9999",
} as const;
