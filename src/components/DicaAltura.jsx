import { alturaValida, parseAltura, AVISO_ALTURA } from "./altura";

// Mostra como o app entendeu a altura digitada ("160" -> "1,60 m")
export default function DicaAltura({ altura }) {
    const digitado = String(altura ?? "").trim();
    if (digitado.length < 3) return null; // ainda está digitando
    return alturaValida(digitado)
        ? <p className="text-xs text-neutral-400 ml-1">Altura considerada: <span className="font-semibold text-neutral-200 tabular-nums">{parseAltura(digitado).toFixed(2).replace(".", ",")} m</span></p>
        : <p className="text-xs text-amber-400 ml-1">{AVISO_ALTURA}</p>;
}
