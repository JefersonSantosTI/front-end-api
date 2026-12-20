import { useState } from 'react';
import { sugerirCarga } from './components/sugestaoCarga';
import GraficoCarga from './components/GraficoCarga';

// ✅ ADICIONAMOS O 'alunoId' AQUI NAS PROPS
// ✅ ADICIONAMOS A API_URL AQUI NAS PROPS!
// ✅ 'historico' (opcional): registros anteriores DESTE exercício { data, carga, esforco }
export default function ControleDeCarga({ exercicioNome, cargaUltimoTreino, alunoId, API_URL, historico = [] }) {
    const [cargaAtual, setCargaAtual] = useState(cargaUltimoTreino || 0);
    const [esforco, setEsforco] = useState(null);
    const [salvo, setSalvo] = useState(false);
    // 💡 Séries confirmadas agora (o histórico do aluno só atualiza no próximo login)
    const [registrosSessao, setRegistrosSessao] = useState([]);
    // 💡 Sugestão que o aluno dispensou (guarda o texto para não mostrar de novo a mesma)
    const [sugestaoDispensada, setSugestaoDispensada] = useState(null);
    // 📈 Gráfico de evolução (fechado por padrão para o cartão continuar enxuto)
    const [mostrarGrafico, setMostrarGrafico] = useState(false);
    // 🔥 Comemoração quando o aluno sobe a carga em relação à última registrada
    const [novaCarga, setNovaCarga] = useState(null);

    const historicoCompleto = [...(historico || []), ...registrosSessao];
    const sugestao = sugerirCarga(historicoCompleto);
    const mostrarSugestao = sugestao && sugestaoDispensada !== sugestao.texto;

    const alterarCarga = (valor) => {
        setCargaAtual((prev) => (prev + valor > 0 ? prev + valor : 0));
    };

    // 🔥 AGORA A ROTA VAI PARA O SERVIDOR CERTO (Render)
    const salvarProgresso = async () => {
        if (salvo) return; // evita clique duplo
        setSalvo(true);

        try {
            const response = await fetch(`${API_URL}/aluno/progressao-carga`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    alunoId: alunoId,
                    exercicioNome: exercicioNome,
                    carga: cargaAtual,
                    esforco: esforco
                })
            });

            const dados = await response.json();
            if (response.ok) {
                console.log("Sucesso! Gravado no MongoDB:", dados);
                // 🔥 Subiu a carga em relação à última registrada? Comemora (discreto, some sozinho)
                const ultimoRegistro = historicoCompleto[historicoCompleto.length - 1];
                const cargaAnterior = Number(ultimoRegistro?.carga ?? cargaUltimoTreino) || 0;
                if (cargaAnterior > 0 && cargaAtual > cargaAnterior) {
                    setNovaCarga(Number((cargaAtual - cargaAnterior).toFixed(1)));
                    setTimeout(() => setNovaCarga(null), 2600);
                }
                setRegistrosSessao((prev) => [...prev, { data: new Date().toISOString(), exercicio: exercicioNome, carga: cargaAtual, esforco }]);
                // ✅ Libera o botão de novo para a próxima série (antes ficava travado em "Salvo!")
                setTimeout(() => { setSalvo(false); setEsforco(null); }, 1500);
            } else {
                setSalvo(false);
                alert(dados.erro || "Não foi possível salvar a carga.");
            }
        } catch (error) {
            console.error("Erro na requisição:", error);
            setSalvo(false);
        }
    };

    return (
        <div className="bg-neutral-900 border border-white/5 p-4 rounded-2xl mt-3">
            <div className="flex items-center justify-between mb-5">
                <div>
                    <p className="text-neutral-400 text-xs font-semibold uppercase tracking-wide mb-1">Carga (kg)</p>
                    {cargaUltimoTreino > 0 && (
                        <p className="text-neutral-400 text-xs tabular-nums">Última: {cargaUltimoTreino}kg</p>
                    )}
                </div>

                <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-2xl border border-white/5">
                    <button onClick={() => alterarCarga(-1)} className="w-12 h-12 flex items-center justify-center bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-50 rounded-xl font-bold text-xl transition-all">-</button>
                    <input type="number" inputMode="decimal" value={cargaAtual} onChange={(e) => setCargaAtual(Math.max(Number(String(e.target.value).replace(',', '.')) || 0, 0))} className={`w-20 h-12 bg-transparent text-center font-bold text-2xl tabular-nums outline-none rounded-xl focus:ring-2 focus:ring-emerald-500 ${cargaUltimoTreino > 0 && cargaAtual > cargaUltimoTreino ? 'text-emerald-400' : 'text-neutral-50'}`} />
                    <button onClick={() => alterarCarga(1)} className="w-12 h-12 flex items-center justify-center bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-50 rounded-xl font-bold text-xl transition-all">+</button>
                </div>
            </div>

            {/* 💡 SUGESTÃO AUTOMÁTICA (só um convite, o aluno decide) */}
            {mostrarSugestao && (
                <div role="status" className={`mb-4 p-3 rounded-xl border flex items-start gap-3 animate-fade-in ${sugestao.tipo === 'subir' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-400/10 border-amber-400/20'}`}>
                    <span className="text-lg leading-none mt-0.5" aria-hidden="true">{sugestao.tipo === 'subir' ? '💪' : '🧘'}</span>
                    <div className="flex-1 min-w-0">
                        <p className={`text-xs font-semibold uppercase tracking-wide ${sugestao.tipo === 'subir' ? 'text-emerald-400' : 'text-amber-400'}`}>{sugestao.titulo}</p>
                        <p className="text-neutral-300 text-sm leading-snug mt-0.5">{sugestao.texto}</p>
                        <div className="flex gap-2 mt-2">
                            {cargaAtual !== sugestao.cargaSugerida && (
                                <button type="button" onClick={() => setCargaAtual(sugestao.cargaSugerida)} className="h-9 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-50 text-xs font-semibold active:scale-95 transition-all tabular-nums">
                                    Usar {sugestao.cargaSugerida}kg
                                </button>
                            )}
                            <button type="button" onClick={() => setSugestaoDispensada(sugestao.texto)} className="h-9 px-3 rounded-lg text-neutral-400 hover:text-neutral-200 text-xs font-semibold">
                                Agora não
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <p className="text-neutral-400 text-xs font-semibold uppercase tracking-wide mb-2">Como foi o esforço?</p>
            <div className="flex gap-2 mb-4">
                <button onClick={() => setEsforco('facil')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'facil' ? 'bg-emerald-500/15 text-emerald-400 border-2 border-emerald-500' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🟢 Fácil</button>
                <button onClick={() => setEsforco('ideal')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'ideal' ? 'bg-amber-400/15 text-amber-400 border-2 border-amber-400' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🟡 Ideal</button>
                <button onClick={() => setEsforco('dificil')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'dificil' ? 'bg-red-500/15 text-red-400 border-2 border-red-500' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🔴 Difícil</button>
            </div>

            <button onClick={salvarProgresso} disabled={esforco === null} className={`w-full h-12 rounded-xl font-semibold uppercase tracking-wide transition-all active:scale-95 ${salvo ? 'bg-emerald-400 text-neutral-950' : esforco !== null ? 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400' : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'}`}>
                {salvo ? '✓ Salvo!' : 'Confirmar Série'}
            </button>

            {/* 🔥 NOVA CARGA! (respeita "reduzir movimento": aparece sem animar) */}
            {novaCarga !== null && (
                <div role="status" className="mt-3 flex justify-center">
                    <span className="animate-nova-carga inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm font-bold tabular-nums shadow-[0_0_24px_-6px_rgba(16,185,129,0.6)]">
                        Nova carga! +{novaCarga.toLocaleString('pt-BR')}kg <span aria-hidden="true">🔥</span>
                    </span>
                </div>
            )}

            {/* 📈 EVOLUÇÃO DESTE EXERCÍCIO */}
            {historicoCompleto.length > 0 && (
                <div className="mt-3 border-t border-white/5 pt-3">
                    <button type="button" onClick={() => setMostrarGrafico((v) => !v)} aria-expanded={mostrarGrafico} className="w-full h-10 flex items-center justify-between text-neutral-400 hover:text-neutral-200 text-xs font-semibold uppercase tracking-wide">
                        <span>📈 Ver evolução</span>
                        <span className={`transition-transform ${mostrarGrafico ? 'rotate-180' : ''}`} aria-hidden="true">▾</span>
                    </button>
                    {mostrarGrafico && (
                        <div className="mt-2 animate-fade-in">
                            <GraficoCarga historico={historicoCompleto} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}