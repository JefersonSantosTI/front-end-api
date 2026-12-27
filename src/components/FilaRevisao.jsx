import { Check, Pencil, X } from "lucide-react";
import AvisoAjuste from "./AvisoAjuste";
import { planoParaRevisar } from "./rascunhoPlano";

const numero = (v, casas = 0) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas });

// "Antes → depois" de um valor. Sem o valor antigo (cadastro novo), mostra só o atual.
const Mudanca = ({ rotulo, antes, depois, unidade, casas = 0 }) => {
    if (depois == null) return null;
    const mudou = antes != null && Number(antes) !== Number(depois);
    return (
        <div className="min-w-0 bg-neutral-800/60 border border-white/5 rounded-xl px-3 py-2">
            <p className="text-[11px] font-medium text-neutral-400">{rotulo}</p>
            <p className="text-sm font-bold tabular-nums text-neutral-50">
                {mudou && <span className="font-medium text-neutral-500">{numero(antes, casas)} → </span>}
                {numero(depois, casas)}{unidade}
            </p>
        </div>
    );
};

// Fila de revisão: planos que a IA preparou e que esperam o personal
export default function FilaRevisao({ alunos, ocupadoId, onAprovar, onRevisar, onRejeitar }) {
    const fila = alunos
        .filter(a => a.statusTreino === "Rascunho IA" && a.statusConta !== "Off")
        .map(aluno => {
            const resumo = planoParaRevisar(aluno).resumoIA;
            return { aluno, resumo, alertas: [...(resumo?.alertas || []), ...(resumo?.avisosIA || [])] };
        })
        .sort((a, b) => b.alertas.length - a.alertas.length);
    if (!fila.length) return null;

    return (
        <section aria-label="Planos para revisar">
            <h3 className="text-xl font-bold tracking-tight text-neutral-50">Planos para revisar ({fila.length})</h3>
            <p className="text-sm text-neutral-400 mt-1 mb-4">A IA já preparou. O aluno só vê o plano novo depois que você aprovar.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {fila.map(({ aluno, resumo, alertas }) => {
                    const id = aluno.id || aluno._id;
                    const rascunho = aluno.planoRascunho;
                    const ocupado = ocupadoId === id;
                    const antes = rascunho?.antes;
                    return (
                        <article key={id} className="bg-neutral-900 border border-amber-400/20 p-4 rounded-2xl flex flex-col gap-3">
                            <div className="min-w-0">
                                <p className="font-bold text-neutral-50 text-base truncate">{aluno.nome}</p>
                                <p className="text-xs text-neutral-400 mt-0.5">
                                    {!rascunho ? "Plano antigo, já visível para o aluno"
                                        : rascunho.origem === "cadastro" ? "Cadastro novo, ainda sem plano" : "Plano recalculado"}
                                    {rascunho?.geradoEm ? ` · ${new Date(rascunho.geradoEm).toLocaleDateString("pt-BR")}` : ""}
                                </p>
                            </div>
                            {resumo?.calorias > 0 && (
                                <div className="grid grid-cols-2 gap-2">
                                    <Mudanca rotulo="Calorias" antes={antes?.calorias} depois={resumo.calorias} unidade=" kcal" />
                                    <Mudanca rotulo="Proteína" antes={antes?.proteinas} depois={resumo.macros?.proteinas} unidade=" g" />
                                    <Mudanca rotulo="Peso" antes={antes?.peso} depois={resumo.peso} unidade=" kg" casas={1} />
                                    <Mudanca rotulo="Gordura corporal" antes={antes?.percentualGordura} depois={resumo.percentualGordura} unidade="%" casas={1} />
                                </div>
                            )}
                            {resumo?.enfaseTreino && (
                                <p className="text-xs text-neutral-400">
                                    <strong className="text-neutral-200">Treino ({resumo.enfaseTreino.genero}):</strong> {resumo.enfaseTreino.percentualInferiores}% inferiores · {resumo.enfaseTreino.percentualSuperiores}% superiores
                                </p>
                            )}
                            {alertas.length > 0 && (
                                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                                    <p className="text-xs font-bold text-amber-400 mb-1">Confira antes de aprovar</p>
                                    <ul className="text-xs text-amber-100/90 space-y-1 list-disc ml-4">
                                        {alertas.slice(0, 3).map((a, i) => <li key={i}>{a}</li>)}
                                        {alertas.length > 3 && <li>Mais {alertas.length - 3} em "Ver e editar"</li>}
                                    </ul>
                                </div>
                            )}
                            <AvisoAjuste ajuste={resumo?.ajusteObjetivo} />
                            <div className="grid grid-cols-2 gap-2 mt-auto">
                                <button type="button" disabled={ocupado} onClick={() => onRevisar(aluno)} className="h-12 bg-neutral-800 hover:bg-neutral-700 border border-white/5 text-neutral-50 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
                                    <Pencil size={16} /> Ver e editar
                                </button>
                                <button type="button" disabled={ocupado} onClick={() => onAprovar(aluno)} className="h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
                                    <Check size={16} /> {ocupado ? "Salvando..." : "Aprovar"}
                                </button>
                                {rascunho && (
                                    <button type="button" disabled={ocupado} onClick={() => onRejeitar(aluno)} className="col-span-2 h-11 text-red-400 hover:bg-red-500/10 text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
                                        <X size={16} /> Rejeitar
                                    </button>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
