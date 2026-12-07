// Dev-only: automatische Anmeldung mit festen Testkonten.
// Wirksam ausschließlich bei localhost + NEXT_PUBLIC_DEV_MODE=true.
export interface DevAccount {
  key: string;
  label: string;
  email: string;
  password: string;
}

export const DEV_USER_KEY = "schichtplan_devUser";

export function isDevMode(): boolean {
  return (
    process.env.NEXT_PUBLIC_DEV_MODE === "true" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
  );
}

export function getDevAccounts(): DevAccount[] {
  if (!isDevMode()) return [];
  const raw = process.env.NEXT_PUBLIC_DEV_ACCOUNTS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DevAccount[]) : [];
  } catch {
    console.error("NEXT_PUBLIC_DEV_ACCOUNTS ist kein gültiges JSON.");
    return [];
  }
}
