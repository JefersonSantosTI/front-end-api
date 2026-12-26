import { useMemo, useState } from 'react';
import { nomeExercicio } from './nomeExercicio';

// =========================================================================
// 📈 GRÁFICO DE EVOLUÇÃO DE CARGA (SVG puro, sem biblioteca nova)
// Recebe a lista de registros { data, exercicio, carga, esforco } de UM
// exercício e desenha a maior carga de cada dia. Toque/passe o mouse num
// ponto para ver a data e a carga.
// =========================================================================

const NOME_ESFORCO = { facil: 'Fácil', ideal: 'Ideal', dificil: 'Difícil' };

// Agrupa por dia e fica com a maior carga do dia (é a que mostra a evolução).
function agruparCargasPorDia(historico = []) {
    const porDia = new Map();
    historico.forEach((h) => {
        const carga = Number(h?.carga);
        if (!Number.isFinite(carga)) return;
        const data = h?.data ? new Date(h.data) : new Date();
        if (Number.isNaN(data.getTime())) return;
        const chave = data.toLocaleDateString('pt-BR');
        const atual = porDia.get(chave);
        if (!atual || carga >= atual.carga) {
            porDia.set(chave, { chave, data, carga, esforco: h?.esforco });
        }
    });
    return [...porDia.values()].sort((a, b) => a.data - b.data);
}

const formatarKg = (n) => `${Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}kg`;
const dataCurta = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

export default function GraficoCarga({ historico = [], maxPontos = 12 }) {
    const pontos = useMemo(() => agruparCargasPorDia(historico).slice(-maxPontos), [historico, maxPontos]);
    const [ativo, setAtivo] = useState(null);

    if (pontos.length < 2) {
        return (
            <p className="text-xs text-neutral-500 italic">
                {pontos.length === 0
                    ? 'Ainda não há cargas registradas neste exercício.'
                    : 'O gráfico aparece a partir do 2º dia de treino com este exercício.'}
            </p>
        );
    }

    // Área de desenho (o SVG estica na largura do cartão)
    const L = 320, A = 140;
    const m = { top: 16, right: 14, bottom: 22, left: 34 };
    const w = L - m.left - m.right;
    const h = A - m.top - m.bottom;

    const cargas = pontos.map((p) => p.carga);
    let min = Math.min(...cargas);
    let max = Math.max(...cargas);
    if (min === max) { min = Math.max(0, min - 5); max = max + 5; }
    const folga = (max - min) * 0.12;
    min = Math.max(0, min - folga);
    max = max + folga;

    const x = (i) => m.left + (pontos.length === 1 ? w / 2 : (i / (pontos.length - 1)) * w);
    const y = (c) => m.top + h - ((c - min) / (max - min)) * h;

    const linha = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.carga).toFixed(1)}`).join(' ');
    const area = `${linha} L${x(pontos.length - 1).toFixed(1)},${m.top + h} L${x(0).toFixed(1)},${m.top + h} Z`;
    const marcasY = [min, (min + max) / 2, max];

    const primeiro = pontos[0];
    const ultimo = pontos[pontos.length - 1];
    const diferenca = ultimo.carga - primeiro.carga;
    const recorde = Math.max(...cargas);
    const selecionado = ativo !== null ? pontos[ativo] : null;

    return (
        <div>
            {/* Resumo em números (também serve de leitura para quem não vê o gráfico) */}
            <div className="flex items-end justify-between gap-3 mb-2">
                <div>
                    <p className="text-neutral-50 font-bold text-lg tabular-nums leading-none">{formatarKg(ultimo.carga)}</p>
                    <p className="text-neutral-500 text-xs mt-1">Último treino • recorde {formatarKg(recorde)}</p>
                </div>
                <span className={`text-xs font-semibold tabular-nums px-2 py-1 rounded-lg border ${diferenca > 0 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : diferenca < 0 ? 'text-neutral-300 bg-neutral-800 border-white/5' : 'text-neutral-400 bg-neutral-800 border-white/5'}`}>
                    {diferenca > 0 ? '▲ +' : diferenca < 0 ? '▼ ' : ''}{formatarKg(diferenca)} desde {dataCurta(primeiro.data)}
                </span>
            </div>

            <div className="relative">
                <svg
                    viewBox={`0 0 ${L} ${A}`}
                    className="w-full h-auto select-none"
                    role="img"
                    aria-label={`Evolução de carga: de ${formatarKg(primeiro.carga)} em ${dataCurta(primeiro.data)} para ${formatarKg(ultimo.carga)} em ${dataCurta(ultimo.data)}`}
                    onMouseLeave={() => setAtivo(null)}
                >
                    <defs>
                        <linearGradient id="tf-grad-carga" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    {/* Grade discreta + valores do eixo */}
                    {marcasY.map((v, i) => (
                        <g key={i}>
                            <line x1={m.left} x2={L - m.right} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                            <text x={m.left - 6} y={y(v)} textAnchor="end" dominantBaseline="middle" fill="#737373" fontSize="9" className="tabular-nums">
                                {Math.round(v)}
                            </text>
                        </g>
                    ))}

                    {/* Datas: primeira e última */}
                    <text x={x(0)} y={A - 6} textAnchor="start" fill="#737373" fontSize="9">{dataCurta(primeiro.data)}</text>
                    <text x={x(pontos.length - 1)} y={A - 6} textAnchor="end" fill="#737373" fontSize="9">{dataCurta(ultimo.data)}</text>

                    <path d={area} fill="url(#tf-grad-carga)" />
                    <path d={linha} fill="none" stroke="#10b981" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

                    {selecionado && (
                        <line x1={x(ativo)} x2={x(ativo)} y1={m.top} y2={m.top + h} stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="3 3" />
                    )}

                    {pontos.map((p, i) => (
                        <g key={p.chave}>
                            <circle
                                cx={x(i)} cy={y(p.carga)}
                                r={ativo === i || i === pontos.length - 1 ? 4.5 : 3.5}
                                fill={i === pontos.length - 1 || ativo === i ? '#34d399' : '#10b981'}
                                stroke="#171717" strokeWidth="2"
                            />
                            {/* Área de toque maior que o ponto (bom no celular) */}
                            <rect
                                x={x(i) - w / (pontos.length - 1) / 2} y={m.top} width={w / (pontos.length - 1)} height={h}
                                fill="transparent"
                                onMouseEnter={() => setAtivo(i)}
                                onClick={() => setAtivo(ativo === i ? null : i)}
                            />
                        </g>
                    ))}
                </svg>

                {selecionado && (
                    <div
                        className={`pointer-events-none absolute ${y(selecionado.carga) < A / 2 ? 'bottom-7' : 'top-0'} -translate-x-1/2 bg-neutral-950 border border-white/10 rounded-lg px-2 py-1 text-center shadow-lg`}
                        style={{ left: `${Math.min(Math.max((x(ativo) / L) * 100, 14), 86)}%` }}
                    >
                        <p className="text-neutral-50 text-xs font-bold tabular-nums">{formatarKg(selecionado.carga)}</p>
                        <p className="text-neutral-500 text-[10px] whitespace-nowrap">
                            {dataCurta(selecionado.data)}{selecionado.esforco ? ` • ${NOME_ESFORCO[selecionado.esforco] || selecionado.esforco}` : ''}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

// =========================================================================
// 📊 VERSÃO DO PERSONAL: escolhe o exercício e mostra o gráfico dele.
// Começa no exercício registrado mais recentemente.
// =========================================================================
export function GraficoCargaPorExercicio({ historico = [] }) {
    const exercicios = useMemo(() => {
        const ultimaData = new Map();
        historico.forEach((h) => {
            if (!h?.exercicio) return;
            const t = h.data ? new Date(h.data).getTime() : 0;
            if (!ultimaData.has(h.exercicio) || t >= ultimaData.get(h.exercicio)) ultimaData.set(h.exercicio, t);
        });
        return [...ultimaData.entries()].sort((a, b) => b[1] - a[1]).map(([nome]) => nome);
    }, [historico]);

    const [escolhido, setEscolhido] = useState(null);
    const atual = escolhido && exercicios.includes(escolhido) ? escolhido : exercicios[0];
    const doExercicio = useMemo(() => historico.filter((h) => h?.exercicio === atual), [historico, atual]);

    if (exercicios.length === 0) return null;

    return (
        <div className="bg-neutral-900 border border-white/5 rounded-2xl p-3 mb-3">
            <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 mb-2 -mx-1 px-1">
                {exercicios.map((nome) => (
                    <button
                        key={nome}
                        type="button"
                        onClick={() => setEscolhido(nome)}
                        className={`shrink-0 h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${nome === atual ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40' : 'bg-neutral-800 text-neutral-400 border border-transparent hover:border-white/10'}`}
                    >
                        {nomeExercicio(nome)}
                    </button>
                ))}
            </div>
            <GraficoCarga historico={doExercicio} />
        </div>
    );
}
