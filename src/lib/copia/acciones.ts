"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { crearCodigoCopia, quitarEquipoCopia } from "./equipos";
import { comandoMac } from "./comando";
import { urlSitio } from "@/lib/sitio";

export async function prepararInstalacion(): Promise<string> {
  await requireAdmin();
  return comandoMac(urlSitio(), await crearCodigoCopia());
}

export async function quitarEquipo(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (Number.isInteger(id) && id > 0) await quitarEquipoCopia(id);
  revalidatePath("/admin/copia");
}
