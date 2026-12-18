import type { Metadata } from "next";
import Link from "next/link";
import { leerConfig } from "@/lib/config";
import { pesos } from "@/lib/precios";
import { textoZonaSinMinimo, zonaSinMinimo } from "@/lib/minimo-zona";
import { Prosa } from "@/components/Prosa";
import { DatosContacto } from "@/components/Contacto";
import { Titulo } from "@/components/Tienda";

export const metadata: Metadata = { title: "Términos y condiciones", description: "Condiciones de compra en Acopio Saludable: precios, medios de pago, compra mínima, entregas y responsabilidad.", alternates: { canonical: "/terminos" } };

export default async function Pagina() {
  const cfg = await leerConfig();
  void cfg; void pesos; void Link; void DatosContacto;
  return (
    <div>
      <Titulo sobre="Legales">Términos y condiciones</Titulo>
      <Prosa>
        <p>Estas condiciones rigen las compras hechas en acopiosaludable.com. Al confirmar un pedido las aceptás.</p>
        <h2>Quiénes somos</h2>
        <p>Acopio Saludable es una tienda online de productos alimenticios con base en Villa Carlos Paz, Córdoba, Argentina. No tiene local de atención al público. Titular: Santiago Agustín Ramírez, CUIT 20-37092832-1, responsable monotributo.</p>
        <h2>Precios</h2>
        <p>Están en pesos argentinos e incluyen impuestos. Pueden cambiar sin aviso, pero el precio de tu pedido queda fijo en el momento en que lo confirmás.</p>
        <h2>Compra mínima y medios de pago</h2>
        <p>{zonaSinMinimo(cfg) ? `${textoZonaSinMinimo(cfg)} Para envíos al resto del país la compra mínima es de ${pesos(cfg.compraMinima)}` : `La compra mínima es de ${pesos(cfg.compraMinima)}${cfg.compraMinimaPropia < cfg.compraMinima ? ` (${pesos(cfg.compraMinimaPropia)} en la zona de reparto propio)` : ""}`}. Se puede pagar por transferencia bancaria, con {cfg.descuentoTransferenciaPct}% de descuento, o con tarjeta y dinero en cuenta a través de Mercado Pago. En Villa Carlos Paz, la zona de reparto propio y Córdoba Capital también podés pagar al recibir, en efectivo o por transferencia. En los envíos al resto del país el pedido se abona antes del despacho, y el flete del transporte lo paga quien recibe.</p>
        <h2>Disponibilidad</h2>
        <p>Trabajamos con stock propio de los productos más pedidos y compramos el resto a nuestros proveedores después de cada pedido. Si un producto no está disponible, te avisamos y elegís entre un reemplazo o el reintegro.</p>
        <h2>Entregas, cambios y devoluciones</h2>
        <p>Se rigen por lo publicado en <Link href="/envios">Envíos</Link> y en <Link href="/cambios-y-devoluciones">Cambios y devoluciones</Link>.</p>
        <h2>Información de los productos</h2>
        <p>Las fotos son ilustrativas. La información válida sobre ingredientes, alérgenos y aptitud sin TACC es la del rótulo del envase: revisala siempre antes de consumir. Los suplementos dietarios no reemplazan una dieta variada; consultá a tu médico.</p>
        <h2>Precio sugerido de reventa</h2>
        <p>Es una referencia. Cada comercio fija sus propios precios.</p>
        <h2>Compras para reventa</h2>
        <p>Las compras de la lista mayorista y del kit para revender son compras para reventa: no les corresponde el derecho de arrepentimiento de la Ley 24.240. Quien revende es responsable de habilitar su comercio y de cumplir las normas de alimentos en lo que vende.</p>
        <h2>Ley aplicable</h2>
        <p>Rigen las leyes de la República Argentina, incluida la Ley 24.240 de Defensa del Consumidor.</p>
        <h2>Contacto</h2>
        <DatosContacto />
        <p>Última actualización: 18 de diciembre de 2026.</p>
      </Prosa>
    </div>
  );
}
