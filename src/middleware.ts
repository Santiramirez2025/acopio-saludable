import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { decidirAgente, hashEdge, leerClavesAgentes } from "@/lib/agente-permisos";
import { AGENTE_ADMIN, CABECERA_AGENTE_ADMIN, CABECERA_RUTA_AGENTE, claveAdminCargada, claveAgenteAdmin } from "@/lib/agente-admin";

const panel = withAuth({ pages: { signIn: "/admin/login" } });

let hashAdmin: { de: string; hash: string } | null = null;
async function hashClaveAdmin(): Promise<string | null> {
  const c = claveAdminCargada(process.env.AGENTE_ADMIN_KEY);
  if (!c) return null;
  if (hashAdmin?.de !== c) hashAdmin = { de: c, hash: await hashEdge(c) };
  return hashAdmin.hash;
}

// /api/admin: la sesión y la clave las sigue validando cada ruta (esAdmin). Acá solo se aplica el permiso
// de las claves por agente y queda registro de qué agente hizo qué (sin query: puede traer teléfonos).
async function permisoAgente(req: NextRequest) {
  // Las cabeceras del acceso de agente las pone solo este middleware: si vienen de afuera, se borran.
  const cabeceras = new Headers(req.headers);
  cabeceras.delete(CABECERA_AGENTE_ADMIN);
  cabeceras.delete(CABECERA_RUTA_AGENTE);
  const seguir = () => NextResponse.next({ request: { headers: cabeceras } });
  const clave = req.headers.get("x-agente-clave");
  if (!clave) return seguir();
  const admin = claveAgenteAdmin(await hashClaveAdmin());
  const claves = [...leerClavesAgentes(process.env.AGENTES_CLAVES_JSON), ...(admin ? [admin] : [])];
  if (!claves.length) return seguir();
  const decision = decidirAgente(claves, await hashEdge(clave), req.method, req.nextUrl.pathname);
  if (!decision) return seguir();
  console.log(JSON.stringify({ ev: "api-agente", agente: decision.agente, metodo: req.method, ruta: req.nextUrl.pathname, permitido: decision.permitido }));
  if (!decision.permitido) {
    const motivo = decision.agente === AGENTE_ADMIN ? "Los mensajes a clientes los manda Santiago." : "Pedíselo a Rodri (seguridad).";
    return NextResponse.json({ error: `El agente ${decision.agente} no tiene permiso para ${req.method} en esta ruta. ${motivo}` }, { status: 403 });
  }
  if (decision.agente === AGENTE_ADMIN) {
    cabeceras.set(CABECERA_AGENTE_ADMIN, "1");
    cabeceras.set(CABECERA_RUTA_AGENTE, `${req.method} ${req.nextUrl.pathname}`);
  }
  return seguir();
}

export default function middleware(req: NextRequest, ev: NextFetchEvent) {
  if (req.nextUrl.pathname.startsWith("/api/admin")) return permisoAgente(req);
  return panel(req as NextRequestWithAuth, ev);
}

// El panel entero pide sesión, menos el login y el manifest: el navegador pide el manifest
// sin credenciales para ofrecer la instalación, y si lo mandamos al login no instala nada.
export const config = { matcher: ["/admin", "/admin/((?!login|manifest.webmanifest).+)", "/api/admin/:path*"] };
