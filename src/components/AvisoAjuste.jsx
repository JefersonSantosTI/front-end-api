import { Info } from "lucide-react";

// Aviso discreto: o objetivo do cadastro foi mantido, mas a IA ajustou a estratégia
// (ex.: hipertrofia com IMC alto vira recomposição corporal). O texto vem pronto do servidor.
export default function AvisoAjuste({ ajuste, className = "" }) {
    if (!ajuste?.texto) return null;
    return (
        <details className={`bg-sky-500/5 border border-sky-500/20 rounded-xl group/ajuste ${className}`}>
            <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden min-h-11 px-3 py-2 flex items-center gap-2 text-xs font-medium text-sky-200">
                <Info size={14} className="shrink-0 text-sky-400" />
                <span className="min-w-0 flex-1">{ajuste.titulo}</span>
                <span className="shrink-0 text-sky-400 group-open/ajuste:hidden">Por quê?</span>
            </summary>
            <p className="px-3 pb-3 text-xs text-neutral-300 leading-relaxed">{ajuste.texto}</p>
        </details>
    );
}
