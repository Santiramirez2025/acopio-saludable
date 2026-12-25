import type { Metadata } from "next";
import Link from "next/link";
import { leerConfig } from "@/lib/config";
import { zonaPagaDe } from "@/lib/envios/tabla";
import { pesos } from "@/lib/precios";
import { textoEntregaZona, textoCompraMinima } from "@/lib/minimo-zona";
import { textoComoPagar } from "@/lib/como-pagar";
import { Prosa } from "@/components/Prosa";
import { DatosContacto } from "@/components/Contacto";
import { Titulo } from "@/components/Tienda";

export const metadata: Metadata = { title: "Envíos y entregas", description: "Entrega a domicilio en Córdoba Capital y Villa Carlos Paz ($5.000), Gran Córdoba, envíos por correo al resto del país, plazos y costos.", alternates: { canonical: "/envios" } };

export default async function Pagina() {
  const cfg = await leerConfig();
  const zonaPaga = zonaPagaDe(cfg.tabla);
  void Link; void DatosContacto;
  return (
    <div>
      <Titulo sobre="Envíos" bajada="Compramos la mercadería para cada pedido, por eso siempre hay un plazo de preparación antes de la entrega.">Envíos y entregas</Titulo>
      <Prosa>
        <h2>Entrega propia en Córdoba y Carlos Paz</h2>
        <p>Llevamos el pedido a tu casa o a tu negocio en Córdoba Capital y en Villa Carlos Paz, con envío de $5.000. A Gran Córdoba (La Calera, Villa Allende, Unquillo, Río Ceballos, Alta Gracia y alrededores) también llegamos, con un envío de $10.000 a $20.000 según la distancia. {textoEntregaZona(cfg)} Te lo llevamos en {cfg.plazoEntregaPropia} y coordinamos el horario por WhatsApp. Los domingos no entregamos: lo que pidas el domingo se entrega a partir del lunes.</p>
        {zonaPaga && (
          <>
            <h2>{zonaPaga.nombre}, con cargo</h2>
            <p>También llegamos nosotros hasta {zonaPaga.nombre}: {pesos(zonaPaga.precio)} por pedido, en {zonaPaga.plazo || cfg.plazoEntregaPropia}, y coordinamos el horario por WhatsApp. Sale bastante menos que despacharlo por correo.</p>
          </>
        )}
        <h2>Resto del país, por correo</h2>
        <p>Despachamos en 24 a 48 hs hábiles y después corre el plazo del correo, que suele ser de 2 a 7 días hábiles según la zona. El costo se calcula en el carrito con tu código postal, antes de pagar, según el peso del pedido.</p>
        <h2>Día de corte</h2>
        <p>Los pedidos confirmados antes de las {cfg.corteHora} h entran en la compra de ese día. Los que entran después pasan a la siguiente.</p>
        <h2 id="como-pagar">Cómo se paga</h2>
        {/* Mateo 25/11: decía «desde que se confirma el pago» y «pedidos pagados», como si en la zona se pagara antes. Política 21/11: en la zona se paga al recibir. */}
        <p>{textoComoPagar()}</p>
        <h2>Productos congelados</h2>
        <p>Solo se entregan en la zona de entrega propia. No se envían por correo porque necesitan cadena de frío.</p>
        <h2>Compra mínima</h2>
        <p>{textoCompraMinima(cfg)}</p>
        <h2>Si no estás cuando llegamos</h2>
        <p>Te escribimos para coordinar una nueva entrega. En envíos por correo, el aviso de visita y el retiro en sucursal siguen las reglas de cada correo.</p>
      </Prosa>
    </div>
  );
}
