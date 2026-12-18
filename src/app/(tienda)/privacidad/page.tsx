import type { Metadata } from "next";
import Link from "next/link";
import { leerConfig } from "@/lib/config";
import { pesos } from "@/lib/precios";
import { Prosa } from "@/components/Prosa";
import { DatosContacto } from "@/components/Contacto";
import { Titulo } from "@/components/Tienda";

export const metadata: Metadata = { title: "Política de privacidad", description: "Qué datos pide Acopio Saludable para procesar un pedido, para qué se usan y cómo pedir que se corrijan o eliminen.", alternates: { canonical: "/privacidad" } };

export default async function Pagina() {
  const cfg = await leerConfig();
  void cfg; void pesos; void Link; void DatosContacto;
  return (
    <div>
      <Titulo sobre="Legales">Política de privacidad</Titulo>
      <Prosa>
        <h2>Quién es responsable de tus datos</h2>
        <p>Santiago Agustín Ramírez, CUIT 20-37092832-1, titular de Acopio Saludable, Villa Carlos Paz, Córdoba. Para cualquier pedido sobre tus datos usá los contactos de abajo.</p>
        <h2>Qué datos pedimos</h2>
        <p>Para procesar un pedido pedimos nombre, teléfono, email y dirección de entrega. Si nos escribís por WhatsApp o Instagram, guardamos la charla para poder atenderte y seguir tu pedido. No guardamos datos de tarjetas: el pago con tarjeta lo procesa Mercado Pago en su propio sitio.</p>
        <h2>Para qué los usamos</h2>
        <ul>
          <li>Preparar y entregar tu pedido.</li>
          <li>Avisarte sobre el estado del pedido o resolver un problema.</li>
          <li>Mandarte, por WhatsApp, alguna promo o una pregunta después de tu compra.</li>
          <li>Cumplir con obligaciones fiscales.</li>
        </ul>
        <h2>Cómo dejar de recibir promos</h2>
        <p>Respondé <strong>BAJA</strong> (o «no me manden promos») a cualquier mensaje nuestro, o tocá el botón «No me manden promos». Desde ese momento no te mandamos más promociones; si nos escribís, te atendemos igual.</p>
        <h2>Con quién se comparten</h2>
        <p>No vendemos ni cedemos tus datos. Solo los usan los servicios que hacen funcionar la tienda: Meta (WhatsApp e Instagram) para los mensajes, Mercado Pago para el cobro, el transporte que lleva el envío, Vercel y Neon para alojar la web y la base de datos, y Anthropic y OpenAI, que procesan el texto y los audios de los chats para que nuestro asistente pueda contestarte. Algunos de estos servicios guardan los datos fuera de la Argentina.</p>
        <h2>Cuánto tiempo los guardamos</h2>
        <p>Los datos de pedidos y facturas, el tiempo que pide la ley fiscal. Las charlas, mientras seas cliente o hasta que nos pidas borrarlas.</p>
        <h2>Medición</h2>
        <p>El sitio usa Google Analytics y puede usar el píxel de Meta para saber cuántas visitas y compras hay y medir anuncios. Estas herramientas guardan cookies en tu navegador; podés bloquearlas desde la configuración del navegador sin que eso te impida comprar.</p>
        <h2>Tus derechos</h2>
        <p>Podés pedir en cualquier momento ver, corregir o eliminar tus datos, según la Ley 25.326 de Protección de Datos Personales. Te respondemos dentro de los 10 días corridos si pedís verlos y de los 5 días hábiles si pedís corregirlos o borrarlos. Escribinos:</p>
        <DatosContacto />
        <p>La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.</p>
        <p>Última actualización: 18 de diciembre de 2026.</p>
      </Prosa>
    </div>
  );
}
