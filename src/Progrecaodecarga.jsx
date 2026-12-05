import { useState } from 'react';

// ✅ ADICIONAMOS O 'alunoId' AQUI NAS PROPS
// ✅ ADICIONAMOS A API_URL AQUI NAS PROPS!
export default function ControleDeCarga({ exercicioNome, cargaUltimoTreino, alunoId, API_URL }) {
    const [cargaAtual, setCargaAtual] = useState(cargaUltimoTreino || 0);
    const [esforco, setEsforco] = useState(null);
    const [salvo, setSalvo] = useState(false);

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

            <p className="text-neutral-400 text-xs font-semibold uppercase tracking-wide mb-2">Como foi o esforço?</p>
            <div className="flex gap-2 mb-4">
                <button onClick={() => setEsforco('facil')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'facil' ? 'bg-emerald-500/15 text-emerald-400 border-2 border-emerald-500' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🟢 Fácil</button>
                <button onClick={() => setEsforco('ideal')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'ideal' ? 'bg-amber-400/15 text-amber-400 border-2 border-amber-400' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🟡 Ideal</button>
                <button onClick={() => setEsforco('dificil')} className={`flex-1 h-12 rounded-xl text-sm font-semibold transition-all active:scale-95 ${esforco === 'dificil' ? 'bg-red-500/15 text-red-400 border-2 border-red-500' : 'bg-neutral-800 text-neutral-400 border-2 border-transparent hover:border-white/10'}`}>🔴 Difícil</button>
            </div>

            <button onClick={salvarProgresso} disabled={esforco === null} className={`w-full h-12 rounded-xl font-semibold uppercase tracking-wide transition-all active:scale-95 ${salvo ? 'bg-emerald-400 text-neutral-950' : esforco !== null ? 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400' : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'}`}>
                {salvo ? '✓ Salvo!' : 'Confirmar Série'}
            </button>
        </div>
    );
}