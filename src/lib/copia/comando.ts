/** La línea que se pega en Terminal. Reintenta porque Vercel a veces frena con 403 el primer pedido que no es de un navegador. */
export function comandoMac(sitio: string, codigo: string): string {
  return `curl -fsSL --retry 10 --retry-all-errors --retry-delay 5 ${sitio}/copia-mac.sh | bash -s -- ${codigo}`;
}
