import { useEffect, useState } from "react";
import { Beef, ChevronRight, Dumbbell, Flame, Lock, Moon, Scale, Sparkles } from "lucide-react";
import { API_URL } from "../config";
import { diaDeHoje, dicaDoDia } from "./dicasDoRadar";

// =========================================================
// ✨ RADAR DA INTELIGÊNCIA ARTIFICIAL (conteúdo do cartão da home)
// - Plano pago: análise feita pela IA uma vez por dia (o servidor gera e guarda)
// - Plano grátis: dica pronta em rodízio diário + convite para o plano
// - Se a análise não chegar, o plano pago também mostra a dica pronta do dia
// =========================================================

const TEMPO_LIMITE_MS = 45000; // a 1ª abertura do dia espera a IA escrever

const TextoRadar = ({ perfil, foco }) => (
    <p className="text-base font-medium text-neutral-300 leading-relaxed">
        "<span className="text-neutral-50 font-bold">{perfil.nome}</span>, seus parâmetros atuais indicam que o nosso foco principal deve ser <span className="text-emerald-400 font-bold">{foco.destaque}</span>. Já calibrei os algoritmos para {foco.extra}."
    </p>
);

const ICONES = { treino: Dumbbell, proteina: Beef, peso: Scale, calorias: Flame };

const Sinais = ({ sinais }) => (
    <ul aria-label="Dados usados na análise" className="relative grid grid-cols-2 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none gap-2 mb-3">
        {sinais.map(({ tipo, rotulo, valor }) => {
            const Icone = valor === "Descanso" ? Moon : ICONES[tipo] || Sparkles;
            return (
                <li key={tipo} className={`min-w-0 rounded-2xl bg-neutral-950/40 border border-white/5 px-3.5 py-3 ${tipo === "treino" ? "col-span-2 sm:col-span-1" : ""}`}>
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
                        <Icone size={13} className="shrink-0 text-emerald-400" /> <span className="min-w-0 leading-tight">{rotulo}</span>
                    </p>
                    <p className="mt-1 text-sm font-semibold text-neutral-50 leading-tight tabular-nums line-clamp-2 break-words">{valor}</p>
                </li>
            );
        })}
    </ul>
);

const Carregando = () => (
    <div role="status" className="relative rounded-2xl bg-neutral-950/40 border border-emerald-500/15 p-4 mb-3">
        <p className="text-xs font-medium text-emerald-300 mb-3">Analisando seu dia...</p>
        <div className="animate-pulse motion-reduce:animate-none space-y-2.5" aria-hidden="true">
            <div className="h-5 w-3/4 rounded-lg bg-neutral-800"></div>
            <div className="h-3.5 w-full rounded-md bg-neutral-800"></div>
            <div className="h-3.5 w-2/3 rounded-md bg-neutral-800"></div>
        </div>
    </div>
);

const Cabecalho = ({ subtitulo, comIA }) => (
    <div className="relative flex items-center gap-3 mb-4">
        <div className="relative w-10 h-10 shrink-0 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Sparkles size={20} />
            {comIA && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-neutral-900"></span>
                </span>
            )}
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-neutral-50 leading-tight">Radar da Inteligência Artificial</p>
            <p className="text-xs text-neutral-400 leading-snug mt-0.5">{subtitulo}</p>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full">Hoje</span>
    </div>
);

const Foco = ({ foco, dica, comIA }) => (
    <div className={`relative rounded-2xl p-4 mb-3 border ${comIA ? "bg-gradient-to-br from-emerald-500/15 to-neutral-950/40 border-emerald-500/25" : "bg-neutral-950/40 border-white/5"}`}>
        <p className="text-xs font-medium text-neutral-400 mb-1">Foco de hoje</p>
        <p className={`font-semibold text-emerald-400 leading-snug text-balance break-words first-letter:uppercase ${comIA ? "text-xl" : "text-lg"}`}>{foco}</p>
        <p className="text-sm text-neutral-300 mt-2 leading-relaxed break-words"><span className="text-neutral-500">Dica:</span> {dica}</p>
    </div>
);

const Analise = ({ children }) => (
    <details className="relative mb-3 group/analise">
        <summary className="cursor-pointer min-h-11 text-sm font-medium text-neutral-400 hover:text-neutral-50 list-none [&::-webkit-details-marker]:hidden flex items-center gap-1.5 transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-500/80">
            <ChevronRight size={16} className="transition-transform group-open/analise:rotate-90" /> Ver análise completa
        </summary>
        <div className="mt-2">{children}</div>
    </details>
);

const RadarPronto = ({ perfil, children }) => {
    const dica = dicaDoDia(perfil.meta, undefined, Boolean(perfil.ajusteObjetivo));
    return (
        <>
            <Foco foco={dica.destaque} dica={`${dica.extra}.`} />
            <Analise><TextoRadar perfil={perfil} foco={dica} /></Analise>
            {children}
        </>
    );
};

const RadarGratis = ({ perfil, aoPedirUpgrade }) => (
    <>
        <Cabecalho subtitulo={`Dica do dia para ${perfil.meta || "Emagrecimento"}`} />
        <RadarPronto perfil={perfil}>
            <button
                type="button"
                onClick={aoPedirUpgrade}
                className="relative w-full min-h-14 mb-3 px-4 py-3 rounded-2xl text-left flex items-center gap-3 bg-amber-400/5 hover:bg-amber-400/10 border border-amber-400/20 active:scale-[0.98] transition-all"
            >
                <Lock size={16} className="shrink-0 text-amber-400" />
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-neutral-50 leading-tight">Radar inteligente no Premium</span>
                    <span className="block text-xs text-neutral-400 mt-0.5 leading-snug">A IA analisa seu treino e suas metas todo dia</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-neutral-400" />
            </button>
        </RadarPronto>
    </>
);

// Devolve { dados, semPlano } ou null quando a tela já saiu e a resposta não interessa mais
const buscarRadar = async (whatsapp, sinal) => {
    try {
        const r = await fetch(`${API_URL}/usuarios/${String(whatsapp).replace(/\D/g, "")}/radar`, {
            signal: AbortSignal.any ? AbortSignal.any([sinal, AbortSignal.timeout(TEMPO_LIMITE_MS)]) : sinal
        });
        return { dados: r.ok ? await r.json() : null, semPlano: r.status === 403 };
    } catch {
        return sinal.aborted ? null : { dados: null };
    }
};

const RadarInteligente = ({ perfil, whatsapp, aoPerderPlano }) => {
    const [dados, setDados] = useState(null); // { data, radar, sinais, chave }
    const [carregando, setCarregando] = useState(true);
    const [dia, setDia] = useState(diaDeHoje);

    // Mudou peso, objetivo ou outro dado (reavaliação): a análise na tela ficou velha e é buscada de novo
    const chave = [
        perfil.peso, perfil.altura, perfil.idade, perfil.meta, perfil.genero, perfil.nivel, perfil.diasTreino,
        perfil.horarioTreino, perfil.rotinaDia, perfil.restricoes, perfil.lesoes
    ].join("|");

    // Busca ao abrir, quando vira o dia e quando os dados da pessoa mudam
    useEffect(() => {
        const controle = new AbortController();
        buscarRadar(whatsapp, controle.signal).then((resposta) => {
            if (!resposta) return;
            if (resposta.semPlano) aoPerderPlano(); // plano venceu: o painel relê a conta e volta para as dicas prontas
            setDados({ ...resposta.dados, chave });
            setCarregando(false);
        });
        return () => controle.abort();
    }, [whatsapp, aoPerderPlano, chave, dia]);

    // App ficou aberto e virou o dia: ao voltar para ele, busca a análise nova
    useEffect(() => {
        const aoVoltar = () => {
            if (document.visibilityState !== "visible" || dia === diaDeHoje()) return;
            setCarregando(true);
            setDia(diaDeHoje());
        };
        document.addEventListener("visibilitychange", aoVoltar);
        return () => document.removeEventListener("visibilitychange", aoVoltar);
    }, [dia]);

    const radar = dados?.radar;
    return (
        <>
            <Cabecalho subtitulo={`Personalizado para ${perfil.meta || "Emagrecimento"}`} comIA />
            {carregando || dados?.chave !== chave ? <Carregando /> : radar ? (
                <>
                    <Foco foco={radar.foco} dica={radar.dica} comIA />
                    {dados.sinais?.length > 0 && <Sinais sinais={dados.sinais} />}
                    <Analise>
                        <p className="text-base font-medium text-neutral-300 leading-relaxed break-words">{radar.analise}</p>
                    </Analise>
                </>
            ) : <RadarPronto perfil={perfil} />}
        </>
    );
};

export default function RadarIA({ perfil, whatsapp, isVip, aoPedirUpgrade, aoPerderPlano }) {
    return isVip
        ? <RadarInteligente perfil={perfil} whatsapp={whatsapp} aoPerderPlano={aoPerderPlano} />
        : <RadarGratis perfil={perfil} aoPedirUpgrade={aoPedirUpgrade} />;
}
