import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { normalizeRole, type AuthProfile } from "./auth-shared";

function requiredEnv(...keys: string[]): string {
  for (const key of keys) {
    const value = process.env[key];
    if (value) return value;
  }
  throw new Error(`Falta la variable de entorno ${keys[0]}.`);
}

export const supabaseUrl = requiredEnv("SUPABASE_URL", "VITE_SUPABASE_URL");
export const supabasePublishableKey = requiredEnv(
  "SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
);

export const hasServiceRole = Boolean(process.env["SUPABASE_SERVICE_ROLE_KEY"]);

type DbClient = SupabaseClient<Database>;

export function userClient(accessToken: string): DbClient {
  return createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

function isOpaqueKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

/** Las claves nuevas de Supabase no son JWT: no deben viajar como Bearer. */
function serviceFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isOpaqueKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

let adminClient: DbClient | undefined;

/** Cliente con service role. Solo para operaciones administrativas del servidor. */
export async function serviceClient(): Promise<DbClient> {
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!serviceRoleKey) {
    throw new Error(
      "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor. Agrégala al .env local y a las variables del hosting para crear cuentas y administrar datos.",
    );
  }
  if (!adminClient) {
    adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
      global: { fetch: serviceFetch(serviceRoleKey) },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}

export async function verifyAccessToken(accessToken: string) {
  if (!accessToken) throw new Error("Sesión no válida.");
  const client = createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(accessToken);
  if (error || !data.user) throw new Error("La sesión expiró. Vuelve a iniciar sesión.");
  return data.user;
}

async function readProfile(client: DbClient, userId: string): Promise<AuthProfile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
  return (data as AuthProfile | null) ?? null;
}

export async function getProfileForToken(accessToken: string): Promise<AuthProfile | null> {
  const user = await verifyAccessToken(accessToken);
  const client = hasServiceRole ? await serviceClient() : userClient(accessToken);
  return readProfile(client, user.id);
}

export async function requireAdmin(accessToken: string) {
  const user = await verifyAccessToken(accessToken);
  const client = await serviceClient();
  const profile = await readProfile(client, user.id);
  if (!profile || !profile.active || normalizeRole(profile.role) !== "admin") {
    throw new Error("No tienes permiso de administrador.");
  }
  return { user, profile, client };
}

export async function requireOfficial(accessToken: string) {
  const user = await verifyAccessToken(accessToken);
  const client = hasServiceRole ? await serviceClient() : userClient(accessToken);
  const profile = await readProfile(client, user.id);
  if (!profile || !profile.active) throw new Error("Tu cuenta está desactivada.");
  const role = normalizeRole(profile.role);
  if (role !== "official" && role !== "admin") {
    throw new Error("No tienes acceso a la zona de árbitros.");
  }
  return { user, profile, client, role };
}
