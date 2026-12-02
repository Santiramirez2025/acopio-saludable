// Cómo se nombra el sitio que mandó la visita (Referer). Puro: se prueba sin navegador.
// Search Central, «Identify traffic from Google Search» (act. 1/12/2026): la app de Google en Android manda
// android-app://com.google.android.googlequicksearchbox/https/www.google.com; la web y la app de iOS, https://www.google.com/
// (o un dominio local). Imágenes y Discover mandan lo mismo: no se pueden separar por Referer.
// 2/12: la app de Android se contaba aparte («com.google.android.googlequicksearchbox») y Gmail en Android
// («com.google.android.gm») entraba como «google (orgánico)» por contener «google.».

/** Host normalizado del Referer: la app de Google cuenta como www.google.com; otras apps Android, como «app:<paquete>». */
export function hostReferer(referrer: string): string | null {
  try {
    const u = new URL(referrer);
    if (u.protocol === "android-app:") {
      const paquete = u.hostname;
      if (paquete === "com.google.android.googlequicksearchbox") return "www.google.com";
      return `app:${paquete}`.slice(0, 60);
    }
    return u.hostname.slice(0, 60) || null;
  } catch {
    return null;
  }
}

/** Es el buscador de Google (web, local o app), no Gmail ni otra app o servicio con «google» en el nombre. */
export function esBuscadorGoogle(host: string): boolean {
  return /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host);
}
