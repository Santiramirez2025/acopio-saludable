// Bot de WhatsApp: probar los casos que más fallaron, editar los textos clave y la espera, y ver qué hizo el acceso de
// agente (15/12, Santiago). Nada de esta pantalla le escribe a un cliente.
import { PanelBot } from "./panel-bot";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bot" };

export default function Bot() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🤖 Bot de WhatsApp</h1>
      <PanelBot />
    </div>
  );
}
