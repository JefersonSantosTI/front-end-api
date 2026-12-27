import { MessageCircle, Dumbbell, House, Moon, CalendarDays, ListChecks, Flame, Scale, Ruler, Target, Sparkles, LogOut, ShoppingBasket, ChevronRight, ClipboardList, Droplets, Play, Pause, Check, Timer, Bell, X, Utensils } from 'lucide-react';
import { useState, useEffect, useCallback, useRef, createElement } from "react";
import HomeUsuario from './services/HomeUsuario';
import HomePersonal from './services/HomePersonal';
import ControleDeCarga from './Progrecaodecarga';
import { GraficoCargaPorExercicio } from './components/GraficoCarga';
import { CAMINHO_PRO, ehAreaPro, rodandoComoApp, aplicarIdentidadeDoApp, sincronizarUrlComEtapa } from './areaApp';
import './Home.css';
import { toBlob } from 'html-to-image';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from "jwt-decode";
import ListaExercicios from "./services/ListaExercicio";
import ChatReceitas from "./pages/ChatReceitas";
import Login from "./components/Login";
import TelaPlanos from "./components/TelaPlanos";

// ✅ IMPORT DO NOVO ONBOARDING ADICIONADO AQUI
import OnboardingNotificacao from "./components/OnboardingNotificacao";

// eslint-disable-next-line no-unused-vars
import { abrirExercicioVisual } from "./components/visual";
import { nomeExercicio } from "./components/nomeExercicio";
import { API_URL, VAPID_PUBLIC_KEY } from "./config";
import { urlBase64ToUint8Array, metaAguaEmMl, previaLembretes, litros } from "./components/lembreteAgua";
import CartaoAguaUsuario from "./components/CartaoAguaUsuario";
import FilaRevisao from "./components/FilaRevisao";
import AvisoAjuste from "./components/AvisoAjuste";
import DicaAltura from "./components/DicaAltura";
import { parseAltura, alturaValida, AVISO_ALTURA } from "./components/altura";
import { planoParaRevisar } from "./components/rascunhoPlano";
import RadarIA from "./components/RadarIA";
import { calcularProgressoMeta } from "./components/progressoMeta";

// =========================================================
// ⏱️ FETCH COM TEMPO-LIMITE + NOVA TENTATIVA
// O servidor gratuito "dorme" quando ninguém usa e leva até ~1 min para acordar.
// Antes o fetch podia ficar pendurado para sempre na tela "Sincronizando".
// Agora cada tentativa espera no máximo 30s e tenta 2x antes de desistir.
// =========================================================
const fetchComTempo = async (url, opcoes = {}, { tempoMs = 30000, tentativas = 2 } = {}) => {
    let ultimoErro;
    for (let t = 0; t < tentativas; t++) {
        const controle = new AbortController();
        const timer = setTimeout(() => controle.abort(), tempoMs);
        try {
            return await fetch(url, { ...opcoes, signal: controle.signal });
        } catch (err) {
            ultimoErro = err;
        } finally {
            clearTimeout(timer);
        }
    }
    throw ultimoErro;
};

// ⚡ Perfil salvo no aparelho: abre a home na hora e atualiza em segundo plano
const CHAVE_CACHE_PERFIL = "treino_fit_perfil_cache";

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

const parseNumeroSeguro = (val) => Number(String(val).replace(',', '.')) || 0;

const EstilosPremium = () => (

    <style>{`
        /* --- Entrada: um único movimento, em cascata (use style={{'--i': n}}) --- */
        @keyframes tf-entrada {
            from { opacity: 0; translate: 0 14px; }
            to   { opacity: 1; translate: 0 0; }
        }
        @keyframes tf-entrada-card {
            from { opacity: 0; translate: 0 18px; scale: .97; }
            to   { opacity: 1; translate: 0 0; scale: 1; }
        }
        .entrada {
            animation: tf-entrada .65s cubic-bezier(.22, 1, .36, 1) backwards;
            animation-delay: calc(var(--i, 0) * 70ms);
        }
        .entrada-card { animation: tf-entrada-card .6s cubic-bezier(.22, 1, .36, 1) backwards; }
        .entrada-passo { animation: tf-entrada .4s cubic-bezier(.22, 1, .36, 1) backwards; }

        /* --- Elementos reativos ao mouse --- */
        .reativo {
            position: relative;
            --mx: 50%; --my: 50%;      /* posição do cursor dentro do elemento */
            --sx: 0px; --sy: 12px;     /* deslocamento da sombra (oposto ao cursor) */
            --glow: 16, 185, 129;      /* cor do brilho (emerald por padrão) */
        }
        .glow-emerald { --glow: 16, 185, 129; }
        .glow-blue    { --glow: 59, 130, 246; }
        .glow-amber   { --glow: 245, 158, 11; }
        .glow-orange  { --glow: 249, 115, 22; }
        .glow-red     { --glow: 239, 68, 68; }
        .glow-white   { --glow: 255, 255, 255; }

        .reativo::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            opacity: 0;
            transition: opacity .3s ease;
            background: radial-gradient(220px circle at var(--mx) var(--my), rgba(var(--glow), .16), transparent 65%);
        }

        @media (hover: hover) {
            .reativo:hover {
                translate: 0 -2px;
                box-shadow:
                    var(--sx) var(--sy) 36px -10px rgba(var(--glow), .38),
                    0 16px 36px -12px rgba(0, 0, 0, .6);
            }
            .reativo:hover::before { opacity: 1; }
        }

        .reativo:focus-visible {
            outline: 2px solid rgba(var(--glow), .8);
            outline-offset: 3px;
        }

        /* --- Cartão padrão do app: mesma superfície e profundidade sutil --- */
        .cartao-app {
            background-color: #15161b;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04), 0 12px 32px -16px rgba(0, 0, 0, .75);
        }
        /* Sem o "flash" cinza do toque no iPhone; o retorno visual vem do active:scale */
        .reativo, nav button { -webkit-tap-highlight-color: transparent; }

        @media (prefers-reduced-motion: reduce) {
            .entrada, .entrada-card, .entrada-passo { animation: none; }
            .reativo:hover { translate: none; }
        }
    `}</style>
);
// eslint-disable-next-line no-unused-vars
const Reativo = ({
    as: Tag = "div",
    glow = "emerald",
    className = "",
    onMouseMove,
    onMouseLeave,
    children,
    ...rest
}) => {
    const mover = useCallback((e) => {
        const el = e.currentTarget;
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const nx = (x / r.width - 0.5) * 2;   // -1 .. 1
        const ny = (y / r.height - 0.5) * 2;  // -1 .. 1
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        el.style.setProperty("--sx", `${(-nx * 14).toFixed(1)}px`);
        el.style.setProperty("--sy", `${(-ny * 10 + 12).toFixed(1)}px`);
        onMouseMove && onMouseMove(e);
    }, [onMouseMove]);

    const sair = useCallback((e) => {
        const el = e.currentTarget;
        el.style.setProperty("--sx", "0px");
        el.style.setProperty("--sy", "12px");
        onMouseLeave && onMouseLeave(e);
    }, [onMouseLeave]);

    return createElement(
        Tag,
        {
            ...rest,
            onMouseMove: mover,
            onMouseLeave: sair,
            className: `reativo glow-${glow} transition-all duration-300 ${className}`,
        },
        children
    );
};


const calcularMetaCalorica = (perfil) => {
    // ✅ Usa o número calculado no servidor (o mesmo que a IA usa no chat)
    if (Number(perfil.caloriasIA) > 0) return perfil.caloriasIA;
    const tmb = Number(perfil.tmb) || 0;
    const meta = (perfil.meta || "").toLowerCase();
    // Hipertrofia com IMC >= 25: recomposição corporal, sem superávit (mesma política do servidor)
    const imc = Number(perfil.imc) || 0;
    if (meta.includes("hipertrofia") && imc >= 25 && Number(perfil.idade) >= 18) return Math.round(tmb * 1.425 * (imc >= 30 ? 0.85 : 0.9));
    if (meta.includes("hipertrofia")) return Math.round(tmb * 1.4 + 400);
    if (meta.includes("performance")) return Math.round(tmb * 1.45);
    return Math.round(tmb * 1.425 * 0.8); // mesma política do servidor (gasto conservador, déficit de 20%)
};
// O que a pessoa faz no resto do dia: entra na conta do gasto diário no servidor
const ROTINAS_DO_DIA = [
    { id: "sentado", nome: "Sentado a maior parte do dia" },
    { id: "em_pe", nome: "Em pé ou andando bastante" },
    { id: "pesado", nome: "Trabalho braçal pesado" },
];
const FAIXAS_IMC = [
    { largura: 14, cor: "bg-blue-500/60", nome: "Abaixo do peso", curto: "Abaixo", texto: "text-blue-400", marcador: "bg-blue-400", fundo: "bg-blue-500/10 border-blue-500/30", de: 0, ate: 18.5 },
    { largura: 26, cor: "bg-emerald-500/70", nome: "Peso normal", curto: "Normal", texto: "text-emerald-400", marcador: "bg-emerald-400", fundo: "bg-emerald-500/10 border-emerald-500/30", de: 18.5, ate: 25 },
    { largura: 20, cor: "bg-amber-400/60", nome: "Sobrepeso", curto: "Sobrepeso", texto: "text-amber-400", marcador: "bg-amber-400", fundo: "bg-amber-500/10 border-amber-500/30", de: 25, ate: 30 },
    { largura: 40, cor: "bg-red-500/50", nome: "Obesidade", curto: "Obesidade", texto: "text-red-400", marcador: "bg-red-400", fundo: "bg-red-500/10 border-red-500/30", de: 30, ate: Infinity },
];

// Escala do gráfico: IMC 15 (esquerda) até 40 (direita). Faixas e números usam
// a MESMA conta, então os rótulos ficam sempre alinhados com as cores.
const IMC_MIN = 15;
const IMC_MAX = 40;
const posicaoIMC = (v) => Math.min(Math.max(((v - IMC_MIN) / (IMC_MAX - IMC_MIN)) * 100, 0), 100);
const fmtBR = (n, casas = 1) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

const BarraIMC = ({ imc, altura }) => {
    const valor = Number(imc) || 0;
    const posicao = Math.min(Math.max(((valor - 15) / 25) * 100, 0), 100);
    const faixaAtual = valor > 0 ? FAIXAS_IMC.find(f => valor >= f.de && valor < f.ate) : null;
    // Peso saudável para a altura do aluno (IMC 18,5 a 24,9), só se a altura existir
    const alt = parseAltura(altura);
    const pesoMin = alt > 0 ? 18.5 * alt * alt : 0;
    const pesoMax = alt > 0 ? 24.9 * alt * alt : 0;
    const marcas = [15, 18.5, 25, 30, 40];
    return (
        <div className="mt-3">
            {faixaAtual && (
                <p className={`inline-flex items-center gap-2 text-sm font-semibold mb-3 px-3 py-1.5 rounded-full border ${faixaAtual.fundo} ${faixaAtual.texto}`}>
                    <span className={`w-2 h-2 rounded-full ${faixaAtual.marcador}`} />
                    Você está em: {faixaAtual.nome}
                </p>
            )}

            <div className={`relative ${valor > 0 ? "pt-9" : "pt-1"}`}>
                {/* Balão com o valor, sempre dentro do card mesmo nas pontas */}
                {valor > 0 && faixaAtual && (
                    <div
                        className="absolute top-0 -translate-x-1/2 transition-all duration-700"
                        style={{ left: `clamp(1.5rem, ${posicao}%, calc(100% - 1.5rem))` }}
                    >
                        <span className={`block text-xs font-bold tabular-nums text-neutral-950 px-2 py-0.5 rounded-md shadow-lg ${faixaAtual.marcador}`}>
                            {fmtBR(valor)}
                        </span>
                    </div>
                )}

                {/* Barra com as faixas proporcionais */}
                <div className="relative h-3">
                    {FAIXAS_IMC.map((f, i) => {
                        const ini = posicaoIMC(Math.max(f.de, IMC_MIN));
                        const fim = posicaoIMC(Math.min(f.ate, IMC_MAX));
                        const ativa = !faixaAtual || faixaAtual.nome === f.nome;
                        return (
                            <div
                                key={i}
                                className={`absolute inset-y-0 ${f.cor} ${i === 0 ? "rounded-l-full" : ""} ${i === FAIXAS_IMC.length - 1 ? "rounded-r-full" : ""} ${ativa ? "" : "opacity-35"} transition-opacity duration-500`}
                                style={{ left: `calc(${ini}% + ${i === 0 ? 0 : 1.5}px)`, width: `calc(${fim - ini}% - ${i === 0 || i === FAIXAS_IMC.length - 1 ? 1.5 : 3}px)` }}
                            />
                        );
                    })}
                    {/* Faixa saudável (18,5 a 24,9) contornada */}
                    <div
                        className="absolute -inset-y-1 rounded-md border border-dashed border-emerald-300/50 pointer-events-none"
                        style={{ left: `${posicaoIMC(18.5)}%`, width: `${posicaoIMC(25) - posicaoIMC(18.5)}%` }}
                    />
                    {valor > 0 && (
                        <>
                            {/* Ponteiro do balão até a barra */}
                            <span
                                className="absolute -top-3 w-px h-3 bg-neutral-50/70 -translate-x-1/2 transition-all duration-700"
                                style={{ left: `${posicao}%` }}
                            />
                            <span
                                className={`absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-neutral-900 ring-2 ring-neutral-50 shadow-[0_0_10px_rgba(255,255,255,0.5)] transition-all duration-700 ${faixaAtual ? faixaAtual.marcador : "bg-neutral-50"}`}
                                style={{ left: `${posicao}%` }}
                            />
                        </>
                    )}
                </div>

                {/* Números da escala, cada um exatamente no limite da faixa */}
                <div className="relative h-4 mt-2 text-[10px] text-neutral-500 tabular-nums">
                    {marcas.map((m, i) => (
                        <span
                            key={m}
                            className={`absolute top-0 ${i === 0 ? "" : i === marcas.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
                            style={{ left: `${posicaoIMC(m)}%` }}
                        >
                            {fmtBR(m, m % 1 ? 1 : 0)}
                        </span>
                    ))}
                </div>

                {/* Nome de cada faixa, centralizado na sua cor */}
                <div className="relative h-4 mt-1 text-[11px] font-medium">
                    {FAIXAS_IMC.map((f, i) => {
                        const ini = posicaoIMC(Math.max(f.de, IMC_MIN));
                        const fim = posicaoIMC(Math.min(f.ate, IMC_MAX));
                        const ativa = faixaAtual && faixaAtual.nome === f.nome;
                        return (
                            <span
                                key={i}
                                className={`absolute top-0 -translate-x-1/2 whitespace-nowrap ${ativa ? `${f.texto} font-semibold` : "text-neutral-400"}`}
                                style={{ left: `${(ini + fim) / 2}%` }}
                                title={f.nome}
                            >
                                {f.curto}
                            </span>
                        );
                    })}
                </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-2 rounded-xl bg-neutral-800/60 border border-white/5 px-3 py-2.5">
                    <span className="w-3 h-3 shrink-0 rounded-sm border border-dashed border-emerald-300/70" />
                    <p className="text-xs text-neutral-400">Faixa de referência: <span className="font-semibold text-neutral-200">18,5 a 24,9</span></p>
                </div>
                {pesoMax > 0 && (
                    <div className="flex items-center gap-2 rounded-xl bg-neutral-800/60 border border-white/5 px-3 py-2.5">
                        <Scale size={14} className="shrink-0 text-emerald-400" />
                        <p className="text-xs text-neutral-400">Peso saudável p/ sua altura: <span className="font-semibold text-neutral-200 tabular-nums">{fmtBR(pesoMin)} a {fmtBR(pesoMax)} kg</span></p>
                    </div>
                )}
            </div>
        </div>
    );
};

const inputBase =
    "w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 transition-all duration-300";

// ✅ Converte o descanso da IA ("60s", "1min", "90 seg") em segundos para o cronômetro
const descansoEmSegundos = (texto) => {
    const t = String(texto || "").toLowerCase();
    const n = parseFloat(t.replace(",", "."));
    if (!n) return 60;
    return Math.min(Math.round(t.includes("min") ? n * 60 : n), 300);
};

// ✅ Garante os 7 dias no editor do personal (a IA devolve só os dias de treino)
const montarSemanaCompleta = (treinoSemanal = []) =>
    DIAS_SEMANA.map(dia => {
        const existente = (treinoSemanal || []).find(d => d.dia === dia);
        return existente
            ? { ...existente, foco: existente.foco || "", exercicios: (existente.exercicios || []).map(ex => ({ ...ex })) }
            : { dia, foco: "", exercicios: [] };
    });

// ✅ Dieta: o banco/IA usam "opcoes" (lista). Planos antigos usavam "itens" (texto).
const opcoesDaRefeicao = (ref) => {
    if (Array.isArray(ref?.opcoes) && ref.opcoes.length > 0) return ref.opcoes;
    return ref?.itens ? [ref.itens] : [];
};

// ✅ Números calculados no servidor (os mesmos que a IA usa no chat e na dieta)
const numerosDoServidor = (dados) => dados?.plano
    ? { tmb: String(dados.plano.tmb), caloriasIA: dados.plano.calorias, ajusteObjetivo: dados.plano.ajusteObjetivo || null, cardapioPendente: Boolean(dados.cardapioPendente) }
    : {};

// 👋 Saudação do topo conforme a hora do aparelho
const saudacaoDoHorario = () => {
    const h = new Date().getHours();
    return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};



function App() {
    const [configAgua, setConfigAgua] = useState({ ativo: false, horaInicio: 8, horaFim: 22, intervaloHoras: 2, tipoFrequencia: 'Definitivo' });
    const [aguaHoje, setAguaHoje] = useState(null); // { ml, meta, falta, metaBatida }
    const [usuario, setUsuario] = useState(() => localStorage.getItem("usuario_whatsapp"));
    const [etapa, setEtapa] = useState("verificando");
    const [demoraSync, setDemoraSync] = useState(false); // ⏱️ mostra aviso "servidor acordando"
    const [erroSync, setErroSync] = useState(false);     // ⏱️ mostra botão "Tentar de novo"
    const [abaAtiva, setAbaAtiva] = useState(() => localStorage.getItem("treino_fit_aba") || "home");
    const [perguntaInicialChat, setPerguntaInicialChat] = useState("");
    const [isVip, setIsVip] = useState(false);
    const [vipExpiraEm, setVipExpiraEm] = useState(null); // ✅ data em que o Premium vence (para o aviso de renovação)
    const [treinoIAPescado, setTreinoIAPescado] = useState(null);
    const [bloqueado, setBloqueado] = useState(false);
    const [modalidadeAberta, setModalidadeAberta] = useState(null);

    const [seriesFeitas, setSeriesFeitas] = useState({});
    const [timerDescanso, setTimerDescanso] = useState(0);
    const [timerAtivo, setTimerAtivo] = useState(false);

    const [personalLogado, setPersonalLogado] = useState(() => {
        const salvo = localStorage.getItem("treino_fit_personal");
        return salvo ? JSON.parse(salvo) : null;
    });

    const [cref, setCref] = useState("");
    const [googleUser, setGoogleUser] = useState(null);
    const [alunoLogado, setAlunoLogado] = useState(null);
    const [codigoAcessoAluno, setCodigoAcessoAluno] = useState("");
    const [exerciciosConcluidos, setExerciciosConcluidos] = useState([]);
    const [alunosPersonal, setAlunosPersonal] = useState([]);

    const [alunoEmEdicao, setAlunoEmEdicao] = useState(null);



    // eslint-disable-next-line no-unused-vars
    const [modalGifAberto, setModalGifAberto] = useState(null);

    const [alunoEditandoPerfil, setAlunoEditandoPerfil] = useState(null);

    // eslint-disable-next-line no-unused-vars
    const [isRecalculando, setIsRecalculando] = useState(false);

    // eslint-disable-next-line no-unused-vars
    const [modoEdicaoBiometria, setModoEdicaoBiometria] = useState(false);

    const [modalFeedbackAberto, setModalFeedbackAberto] = useState(false);
    const [feedbackTreino, setFeedbackTreino] = useState({ intensidade: "Moderado 🟡", carga: "Na medida ✅", comentario: "" });
    const [alunoVerFeedback, setAlunoVerFeedback] = useState(null);
    const [respostasFeedback, setRespostasFeedback] = useState({});

    // eslint-disable-next-line no-unused-vars
    const [modalDobrasAberto, setModalDobrasAberto] = useState(false);
    const [revisandoPlanoId, setRevisandoPlanoId] = useState(null); // aluno com aprovação/rejeição em andamento

    // eslint-disable-next-line no-unused-vars
    const [dobrasForm, setDobrasForm] = useState({ triceps: '', torax: '', subescapular: '', axilar: '', iliaca: '', abdominal: '', coxa: '' });

    const [modalPlanosPersonal, setModalPlanosPersonal] = useState(false);

    const [modalAvaliacaoAluno, setModalAvaliacaoAluno] = useState(false);
    const [alunoVerAvaliacao, setAlunoVerAvaliacao] = useState(null);

    const [treinoForm, setTreinoForm] = useState([]);
    const [dietaForm, setDietaForm] = useState([]);
    const [aguaForm, setAguaForm] = useState("");
    const [diaAbaAluno, setDiaAbaAluno] = useState("Segunda");
    const [diaAbaPersonal, setDiaAbaPersonal] = useState("Segunda");

    // eslint-disable-next-line no-unused-vars
    const [modalNovoAluno, setModalNovoAluno] = useState(false);
    const [novoAlunoForm, setNovoAlunoForm] = useState({ nome: "", whatsapp: "", objetivo: "Emagrecimento" });

    const [perfil, setPerfil] = useState({
        nome: "Guerreiro(a)", peso: "", altura: "", idade: "", meta: "Emagrecimento",
        genero: "Masculino", nivel: "Intermediário", diasTreino: "5", horarioTreino: "", trabalhoInicio: "", trabalhoFim: "", rotinaDia: "", restricoes: "", lesoes: "",
        imc: "0", tmb: "0", faltam: "0"
    });

    const [quizStep, setQuizStep] = useState(1);
    const [alimentosFavoritos, setAlimentosFavoritos] = useState([]);

    // ESTADOS PARA O CARD DO INSTAGRAM
    const [modalShareAberto, setModalShareAberto] = useState(false);
    const [dadosShare, setDadosShare] = useState(null);

    const [mostrarOnboardingNotificacao, setMostrarOnboardingNotificacao] = useState(false);

    // ✅ API_URL agora vem de src/config.js (um endereço só para o app inteiro)
    const [enviandoMatricula, setEnviandoMatricula] = useState(false);
    const [observacoesIA, setObservacoesIA] = useState("");
    const verificandoRef = useRef(false);
    const KIWIFY_MENSAL = "https://pay.kiwify.com.br/O5ggnzX";
    const KIWIFY_ANUAL = "https://pay.kiwify.com.br/vbvKtGY";
    // ✅ Manda o ID do personal no link (?sck=ID): se ele pagar com um e-mail
    // diferente do Google, o servidor ainda acha a conta certa e libera a licença
    const linkKiwifyPersonal = (link) => personalLogado?._id ? `${link}?sck=${encodeURIComponent(personalLogado._id)}` : link;

    // =========================================================================
    // ✅ NOVO EFFECT DO ONBOARDING (Aparece ao entrar como aluno)
    // =========================================================================
    useEffect(() => {
        if (etapa === "aluno" && typeof Notification !== 'undefined' && Notification.permission === 'default') {
            setMostrarOnboardingNotificacao(true);
        }
    }, [etapa]);


    // =========================================================================
    // 2. LÓGICAS DE CRONÔMETRO, SÉRIES E EXERCÍCIOS
    // =========================================================================

    useEffect(() => {
        let intervalo;
        if (timerAtivo && timerDescanso > 0) {
            intervalo = setInterval(() => {
                setTimerDescanso((prev) => prev - 1);
            }, 1000);
        } else if (timerDescanso === 0) {
            setTimerAtivo(false);
            clearInterval(intervalo);
        }
        return () => clearInterval(intervalo);
    }, [timerAtivo, timerDescanso]);

    // eslint-disable-next-line no-unused-vars
    const marcarSerie = (exIndex, numSerie, totalSeries, descanso) => {
        const chaveSerie = `${diaAbaAluno}-${exIndex}-s${numSerie}`;
        const chaveUnicaExercicio = `${diaAbaAluno}-${exIndex}`;
        const jaFeito = seriesFeitas[chaveSerie];

        setSeriesFeitas(prev => {
            const newState = { ...prev, [chaveSerie]: !jaFeito };

            const todasFeitas = Array.from({ length: totalSeries }).every((_, sIdx) =>
                (sIdx + 1 === numSerie ? !jaFeito : newState[`${diaAbaAluno}-${exIndex}-s${sIdx + 1}`])
            );

            if (todasFeitas && !exerciciosConcluidos.includes(chaveUnicaExercicio)) {
                setExerciciosConcluidos([...exerciciosConcluidos, chaveUnicaExercicio]);
            } else if (!todasFeitas && exerciciosConcluidos.includes(chaveUnicaExercicio)) {
                setExerciciosConcluidos(exerciciosConcluidos.filter(id => id !== chaveUnicaExercicio));
            }

            return newState;
        });

        if (!jaFeito) {
            setTimerDescanso(descansoEmSegundos(descanso)); // ✅ usa o descanso prescrito (padrão 60s)
            setTimerAtivo(true);
        }
    };

    // eslint-disable-next-line no-unused-vars
    const alternarConclusaoExercicio = (chaveUnicaExercicio) => {
        if (exerciciosConcluidos.includes(chaveUnicaExercicio)) {
            setExerciciosConcluidos(exerciciosConcluidos.filter(id => id !== chaveUnicaExercicio));
            const novasSeries = { ...seriesFeitas };
            Object.keys(novasSeries).forEach(key => {
                if (key.startsWith(chaveUnicaExercicio)) {
                    novasSeries[key] = false;
                }
            });
            setSeriesFeitas(novasSeries);
        } else {
            setExerciciosConcluidos([...exerciciosConcluidos, chaveUnicaExercicio]);
        }
    };

    // =========================================================================
    // 3. EFEITOS GERAIS E SINCRONIZAÇÃO (API)
    // =========================================================================

    useEffect(() => {
        const diaAtualSistema = new Date().toLocaleDateString("pt-BR", { weekday: 'long' });
        const diaFormatado = DIAS_SEMANA.find(d => diaAtualSistema.toLowerCase().includes(d.toLowerCase().slice(0, 4))) || "Segunda";
        setDiaAbaAluno(diaFormatado);
    }, []);

    const carregarAlunosAssessoria = useCallback(async () => {
        if (!personalLogado || !personalLogado._id) return;
        try {
            const response = await fetch(`${API_URL}/personal/alunos?personalId=${personalLogado._id}&rascunho=1`);
            if (response.ok) {
                const dados = await response.json();
                setAlunosPersonal(dados);
            }
        } catch (err) { console.error("Erro ao carregar alunos:", err); }
    }, [API_URL, personalLogado]);

    useEffect(() => {
        if (etapa === "personal") carregarAlunosAssessoria();
    }, [etapa, carregarAlunosAssessoria]);

    const calcularSaude = useCallback((peso, altura, idade, genero) => {
        const p = parseFloat(String(peso).replace(',', '.')) || 0;
        const a = parseAltura(altura);
        const i = parseInt(idade) || 25;
        if (p > 0 && a > 0) {
            const imc = (p / (a * a)).toFixed(1);
            const tmb = (10 * p + (6.25 * (a * 100)) - (5 * i) + (/^f/i.test(genero || "") ? -161 : 5)).toFixed(0); // Mifflin-St Jeor
            const falta = (p * 0.1).toFixed(1);
            return { imc, tmb, falta };
        }
        return { imc: "0", tmb: "0", falta: "0" };
    }, []);

    const atualizarStatusVIP = useCallback(async () => {
        if (!usuario) return;
        try {
            const whatsLimpo = String(usuario).replace(/\D/g, "");
            if (!whatsLimpo) return; // Segurança contra chamadas vazias

            const response = await fetch(`${API_URL}/usuarios/${whatsLimpo}`);
            if (response.ok) {
                const dados = await response.json();
                setIsVip(dados.pago === true);
                setVipExpiraEm(dados.expiraEm || null);
                if (dados.treinoIA) setTreinoIAPescado(dados.treinoIA);
                if (dados.peso) {
                    const saude = calcularSaude(dados.peso, dados.altura, dados.idade, dados.genero);
                    // ✅ Depois de uma reavaliação, o painel já mostra peso, objetivo, dias, nível e lesões novos
                    setPerfil(prev => ({
                        ...prev, nome: dados.nome || prev.nome, peso: String(dados.peso), altura: String(dados.altura), meta: dados.meta || prev.meta,
                        nivel: dados.nivel || prev.nivel, diasTreino: dados.diasTreino || prev.diasTreino,
                        horarioTreino: dados.horarioTreino ?? prev.horarioTreino, trabalhoInicio: dados.trabalhoInicio ?? prev.trabalhoInicio, trabalhoFim: dados.trabalhoFim ?? prev.trabalhoFim, rotinaDia: dados.rotinaDia ?? prev.rotinaDia, lesoes: dados.lesoes ?? prev.lesoes,
                        ...saude, ...numerosDoServidor(dados)
                    }));
                    // ⚡ Sem isto, o app reabria com o peso antigo até o servidor responder
                    try {
                        localStorage.setItem(CHAVE_CACHE_PERFIL, JSON.stringify({ whats: whatsLimpo, dados }));
                    } catch { /* memória do navegador cheia: segue sem cache */ }
                }
            }
        } catch (err) { console.error("Erro ao sincronizar VIP:", err); }
    }, [usuario, API_URL, calcularSaude]);

    const sincronizarComBanco = useCallback(async (whatsappId) => {
        if (!whatsappId || verificandoRef.current) return;
        let abriuPeloCache = false; // ⚡ true = a home já abriu com o perfil salvo no aparelho
        try {
            verificandoRef.current = true;
            setErroSync(false);
            const whatsLimpo = String(whatsappId).replace(/\D/g, "");

            // ✅ PROTEÇÃO: Se não tiver ID válido, barra o 404 e vai pra triagem.
            if (!whatsLimpo) {
                setEtapa("triagem");
                return;
            }

            // Mesmo preenchimento de antes, agora reaproveitado pelo cache e pelo servidor
            const aplicarDadosDoPerfil = (dados) => {
                const saude = calcularSaude(dados.peso, dados.altura, dados.idade, dados.genero);
                setPerfil({
                    nome: dados.nome || "Guerreiro(a)", peso: String(dados.peso), altura: String(dados.altura), idade: String(dados.idade || 25),
                    meta: dados.meta || "Emagrecimento", genero: dados.genero || "Masculino", nivel: dados.nivel || "Intermediário",
                    diasTreino: dados.diasTreino || "5", horarioTreino: dados.horarioTreino || "", trabalhoInicio: dados.trabalhoInicio || "", trabalhoFim: dados.trabalhoFim || "", rotinaDia: dados.rotinaDia || "", restricoes: dados.restricoes || "", lesoes: dados.lesoes || "", ...saude, ...numerosDoServidor(dados)
                });
                setIsVip(dados.pago === true);
                setVipExpiraEm(dados.expiraEm || null);
                setTreinoIAPescado(dados.treinoIA || null);
            };

            // ⚡ 1) Abre NA HORA com o último perfil salvo neste aparelho (se for o mesmo WhatsApp)
            try {
                const cache = JSON.parse(localStorage.getItem(CHAVE_CACHE_PERFIL) || "null");
                if (cache && cache.whats === whatsLimpo && cache.dados && cache.dados.peso) {
                    aplicarDadosDoPerfil(cache.dados);
                    setEtapa("home");
                    abriuPeloCache = true;
                }
            } catch { /* cache corrompido: ignora e segue pelo servidor */ }

            // 🌐 2) Confere no servidor (com tempo-limite) e atualiza o que mudou
            const response = await fetchComTempo(`${API_URL}/usuarios/${whatsLimpo}`);
            if (response.ok) {
                const dados = await response.json();
                if (!dados.peso || dados.peso === 0) {
                    localStorage.removeItem(CHAVE_CACHE_PERFIL);
                    setEtapa("onboarding");
                } else {
                    aplicarDadosDoPerfil(dados);
                    try {
                        localStorage.setItem(CHAVE_CACHE_PERFIL, JSON.stringify({ whats: whatsLimpo, dados }));
                    } catch { /* memória do navegador cheia: segue sem cache */ }
                    // Se já abriu pelo cache, não tira o usuário da tela em que ele estiver agora
                    setEtapa(atual => (atual === "verificando" ? "home" : atual));
                }
            } else if (!abriuPeloCache || response.status === 404) {
                setEtapa("onboarding");
            }
        } catch {
            // ⏱️ Servidor demorou demais ou sem internet.
            // Antes ia para o onboarding (como se fosse usuário novo). Agora:
            // - se já abriu pelo cache, continua na home normalmente;
            // - se não, mostra "Tentar de novo" na própria tela de carregamento.
            if (!abriuPeloCache) setErroSync(true);
        }
        finally { verificandoRef.current = false; }
    }, [API_URL, calcularSaude]);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const refPersonal = urlParams.get('ref');

        if (refPersonal) {
            setEtapa("matricula_externa");
            return;
        }

        if (etapa === "verificando") {
            const personalSalvo = localStorage.getItem("treino_fit_personal");
            const usuarioSalvo = localStorage.getItem("usuario_whatsapp");
            const alunoSalvo = localStorage.getItem("treino_fit_aluno");

            // ✅ Cada área só abre a própria sessão:
            //    /pro -> personal ou aluno | /  -> usuário comum
            const abrirAreaPro = () => {
                if (personalSalvo) {
                    setPersonalLogado(JSON.parse(personalSalvo));
                    setEtapa("personal");
                } else if (alunoSalvo) {
                    // Aluno não precisa digitar o WhatsApp toda vez que abre o app (ou toca na notificação)
                    entrarComoAluno(alunoSalvo, { silencioso: true });
                } else {
                    // App PRO instalado e ainda sem login: vai direto ao Portal do Aluno
                    // (no iPhone o app instalado tem memória separada do Safari)
                    setEtapa(rodandoComoApp() ? "login_aluno" : "triagem");
                }
            };

            if (ehAreaPro()) {
                abrirAreaPro();
            } else if (usuarioSalvo) {
                sincronizarComBanco(usuarioSalvo);
            } else if (personalSalvo || alunoSalvo) {
                // Compatibilidade: apps instalados antes desta versão abrem em "/".
                // Quem tem sessão de personal/aluno é levado para /pro.
                window.history.replaceState({}, "", CAMINHO_PRO);
                aplicarIdentidadeDoApp(true);
                abrirAreaPro();
            } else {
                setEtapa("triagem");
            }
        }
    }, [etapa, sincronizarComBanco]);

    // ✅ URL, nome e manifest acompanham a tela aberta (aluno/personal ficam em /pro)
    useEffect(() => {
        if (etapa !== "verificando") sincronizarUrlComEtapa(etapa);
    }, [etapa]);

    // ☕ "Acorda" o servidor assim que o app abre (landing/login), para que o login já o encontre acordado
    useEffect(() => {
        fetch(`${API_URL.replace(/\/api$/, "")}/`, { mode: "no-cors", cache: "no-store" }).catch(() => {});
    }, []);

    // ⏱️ Depois de 6s na tela "Sincronizando", explica que o servidor está acordando
    useEffect(() => {
        if (etapa !== "verificando") { setDemoraSync(false); setErroSync(false); return; }
        const timer = setTimeout(() => setDemoraSync(true), 6000);
        return () => clearTimeout(timer);
    }, [etapa]);


    // =========================================================================
    // 💡 LÓGICA DO RADAR DE RETENÇÃO (CÁLCULO DE DIAS SEM TREINO)
    // =========================================================================
    const calcularDiasSemTreino = (checkins) => {
        if (!checkins || checkins.length === 0) return Infinity;
        const ultimoCheckinStr = checkins[0].data; // Formato "DD/MM"
        const [dia, mes] = ultimoCheckinStr.split('/');
        const hoje = new Date();
        const dataUltimoCheckin = new Date(hoje.getFullYear(), parseInt(mes) - 1, parseInt(dia));

        if (dataUltimoCheckin > hoje) dataUltimoCheckin.setFullYear(hoje.getFullYear() - 1);

        hoje.setHours(0, 0, 0, 0);
        dataUltimoCheckin.setHours(0, 0, 0, 0);
        return Math.round((hoje - dataUltimoCheckin) / (1000 * 60 * 60 * 24));
    };

    const enviarZapRetencao = (aluno, dias) => {
        const primeiroNome = aluno.nome.split(' ')[0];
        let diasTexto = dias === Infinity ? "ainda não registrou nenhum treino no app" : `não treina há ${dias} dias`;
        const mensagem = `Fala ${primeiroNome}, vi no Treino Fit que você ${diasTexto}. Aconteceu algo? Bora voltar pro foco! 💪🔥`;
        const zap = String(aluno.whatsapp).replace(/\D/g, '');
        const url = `https://wa.me/55${zap}?text=${encodeURIComponent(mensagem)}`;
        window.open(url, '_blank');
    };

    // =========================================================================
    // 4. FUNÇÕES GERAIS E DO PERSONAL
    // =========================================================================

    const handleLogin = (whatsapp) => {
        const limpo = String(whatsapp).replace(/\D/g, "");
        localStorage.removeItem("treino_fit_personal");
        localStorage.removeItem("treino_fit_aluno");
        setPersonalLogado(null);
        localStorage.setItem("usuario_whatsapp", limpo);
        setUsuario(limpo);
        setEtapa("verificando");
    };

    const handleSair = () => {
        localStorage.removeItem("treino_fit_personal");
        localStorage.removeItem("treino_fit_aba");
        localStorage.removeItem("usuario_whatsapp");
        localStorage.clear();
        setUsuario(null);
        setPersonalLogado(null);
        setEtapa("triagem");
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        const decoded = jwtDecode(credentialResponse.credential);
        const dadosGoogle = { nome: decoded.name, email: decoded.email, googleId: decoded.sub, foto: decoded.picture };
        setGoogleUser(dadosGoogle);
        localStorage.removeItem("usuario_whatsapp");
        setUsuario(null);

        try {
            const response = await fetch(`${API_URL}/personal/auth`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dadosGoogle)
            });
            const data = await response.json();
            if (response.ok && !data.requerCref) {
                setPersonalLogado(data);
                localStorage.setItem("treino_fit_personal", JSON.stringify(data));
                setEtapa("personal");
            } else if (data.requerCref) {
                // Aguarda CREF
            } else { alert(data.mensagem); }
        } catch (err) { console.error("Erro no banco:", err); }
    };

    const handleCadastrarCref = async (e) => {
        e.preventDefault();
        const regexCref = /^\d{4,6}-[GgPp]\/[A-Za-z]{2}$/;
        if (!regexCref.test(cref.trim())) {
            return alert("🚫 Formato de CREF inválido!\n\nO formato correto deve ter os números, a categoria (G) e a sigla do seu Estado.\n\nExemplo correto: 123456-G/SP");
        }
        try {
            const response = await fetch(`${API_URL}/personal/auth`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...googleUser, cref })
            });
            const data = await response.json();
            if (response.ok) {
                setPersonalLogado(data);
                localStorage.setItem("treino_fit_personal", JSON.stringify(data));
                setEtapa("personal");
            } else { alert(data.mensagem); }
        } catch (err) { console.error("Erro CREF:", err); }
    };

    // eslint-disable-next-line no-unused-vars
    const cadastrarNovoAluno = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...novoAlunoForm, personalId: personalLogado._id };
            const response = await fetch(`${API_URL}/aluno`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (response.ok) {
                setAlunosPersonal([data, ...alunosPersonal]);
                // 🔥 AVISO ATUALIZADO: Mostra o WhatsApp em vez do nome
                alert(`✅ Aluno Cadastrado!\n\nAvise o aluno que o login dele é o número do WhatsApp: ${data.whatsapp}`);
                setModalNovoAluno(false);
                setNovoAlunoForm({ nome: "", whatsapp: "", objetivo: "Emagrecimento" });
            } else { alert(data.mensagem || "Erro ao cadastrar."); }
        } catch { alert("Erro de conexão."); }
    };

    const alterStatusContaAluno = async (id, novoStatus) => {
        try {
            const response = await fetch(`${API_URL}/aluno/${id}/status`, {
                method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ statusConta: novoStatus })
            });
            if (response.ok) {
                setAlunosPersonal(prev => prev.map(a => a.id === id || a._id === id ? { ...a, statusConta: novoStatus } : a));
            }
        } catch { alert("Erro."); }
    };

    const atualizarBiometriaAluno = async (e) => {
        e.preventDefault();
        if (!alturaValida(alunoEditandoPerfil.altura)) return alert(AVISO_ALTURA);
        setIsRecalculando(true);
        const alunoId = alunoEditandoPerfil.id || alunoEditandoPerfil._id;

        try {
            // 1. PRIMEIRO: Salva a nova biometria e as 7 dobras no banco
            const responseUpdate = await fetch(`${API_URL}/aluno/${alunoId}/atualizar-biometria`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...alunoEditandoPerfil,
                    peso: parseNumeroSeguro(alunoEditandoPerfil.peso),
                    altura: parseAltura(alunoEditandoPerfil.altura),
                    idade: parseInt(alunoEditandoPerfil.idade) || 0,
                    meta: alunoEditandoPerfil.objetivo,
                    objetivo: alunoEditandoPerfil.objetivo,
                    genero: alunoEditandoPerfil.genero,
                    nivel: alunoEditandoPerfil.nivel,
                    diasTreino: alunoEditandoPerfil.diasTreino,
                    restricoes: alunoEditandoPerfil.restricoes,
                    lesoes: alunoEditandoPerfil.lesoes,
                    medidas: alunoEditandoPerfil.medidas || {}
                })
            });

            if (!responseUpdate.ok) {
                alert("Erro ao salvar os novos perímetros.");
                return;
            }

            // Histórico já com esta avaliação: é dele que sai o peso inicial da barra de progresso
            const { avaliacoes } = await responseUpdate.json().catch(() => ({}));

            // 2. SEGUNDO: Aciona a IA com os dados novos (+ observações opcionais do personal)
            const responseIA = await fetch(`${API_URL}/aluno/${alunoId}/gerar-plano-ia-personal`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ observacoes: observacoesIA })
            });

            if (responseIA.ok) {
                const dadosGerados = await responseIA.json();

                // 🔥 A CORREÇÃO ESTÁ AQUI: Atualiza TUDO na tela, incluindo o Peso e Altura!
                setAlunosPersonal(prev => prev.map(a => {
                    if (a.id === alunoId || a._id === alunoId) {
                        return {
                            ...a,
                            ...(avaliacoes ? { avaliacoes } : {}),
                            // Atualiza a Biometria Visível
                            peso: alunoEditandoPerfil.peso,
                            altura: parseAltura(alunoEditandoPerfil.altura),
                            idade: alunoEditandoPerfil.idade,
                            genero: alunoEditandoPerfil.genero,
                            objetivo: alunoEditandoPerfil.objetivo,
                            meta: alunoEditandoPerfil.objetivo,
                            nivel: alunoEditandoPerfil.nivel,
                            diasTreino: alunoEditandoPerfil.diasTreino,
                            horarioTreino: alunoEditandoPerfil.horarioTreino,
                            trabalhoInicio: alunoEditandoPerfil.trabalhoInicio,
                            trabalhoFim: alunoEditandoPerfil.trabalhoFim,
                            rotinaDia: alunoEditandoPerfil.rotinaDia,
                            restricoes: alunoEditandoPerfil.restricoes,
                            lesoes: alunoEditandoPerfil.lesoes,
                            // Atualiza os dados da IA
                            statusTreino: "Rascunho IA",
                            // O plano atual do aluno não muda: o novo espera na fila de revisão
                            ...(dadosGerados.planoRascunho ? { planoRascunho: dadosGerados.planoRascunho } : {
                                treinoSemanal: dadosGerados.treinoSemanal,
                                dietaPrescrita: dadosGerados.dietaPrescrita,
                                metaAgua: dadosGerados.metaAgua,
                                resumoIA: dadosGerados.resumoIA,
                            }),
                            medidas: alunoEditandoPerfil.medidas
                        };
                    }
                    return a;
                }));

                const alertas = dadosGerados.resumoIA?.alertas || [];
                alert(`✅ Sucesso Coach! A IA leu a nova biometria, calculou os macros e montou a estrutura do ${alunoEditandoPerfil.nome}.` +
                    (alertas.length ? `\n\n⚠️ Atenção:\n- ${alertas.join("\n- ")}` : "") +
                    `\n\nO plano está em "Planos para revisar". O aluno só vê depois que você aprovar.`);
                setObservacoesIA("");
                setAlunoEditandoPerfil(null); // Fecha o modal
            } else {
                alert("Biometria salva, mas houve um erro ao comunicar com a IA.");
            }
        } catch (err) {
            console.error(err);
            alert("Erro de conexão com o servidor.");
        } finally {
            setIsRecalculando(false);
        }
    };

    // Fila de revisão: aprovar publica o plano da IA para o aluno; rejeitar mantém o plano atual
    const decidirPlanoIA = async (aluno, acao) => {
        const alunoId = aluno.id || aluno._id;
        if (acao === "rejeitar" && !confirm(`Rejeitar o plano da IA para ${aluno.nome}? O plano atual do aluno não muda.`)) return;
        setRevisandoPlanoId(alunoId);
        try {
            const response = await fetch(`${API_URL}/aluno/${alunoId}/${acao}-plano`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ geradoEm: aluno.planoRascunho?.geradoEm })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                alert(data.mensagem || "Não foi possível salvar. Tente de novo.");
                if (response.status === 409) carregarAlunosAssessoria();
                return;
            }
            setAlunosPersonal(prev => prev.map(a => (a.id === alunoId || a._id === alunoId)
                ? { ...a, statusTreino: data.statusTreino, treinoSemanal: data.treinoSemanal, dietaPrescrita: data.dietaPrescrita, metaAgua: data.metaAgua, resumoIA: data.resumoIA, planoRascunho: null }
                : a));
        } catch { alert("Erro de conexão ao salvar a revisão."); }
        finally { setRevisandoPlanoId(null); }
    };

    const abrirGeradorTreino = (alunoDaLista) => {
        const aluno = planoParaRevisar(alunoDaLista); // com rascunho da IA, o editor abre o rascunho
        setAlunoEmEdicao(aluno);
        if (aluno.treinoSemanal && aluno.treinoSemanal.length > 0) {
            setTreinoForm(montarSemanaCompleta(aluno.treinoSemanal));
        } else {
            setTreinoForm(montarSemanaCompleta([{ dia: "Segunda", exercicios: aluno.treinoPrescrito || [] }]));
        }
        // ✅ Cada refeição vira { refeicao, opcoes: [...] } e o editor mostra uma opção por linha
        setDietaForm((aluno.dietaPrescrita || []).map(ref => ({ refeicao: ref.refeicao || "", opcoes: [...opcoesDaRefeicao(ref)], horarioFoco: ref.horarioFoco || "" })));
        setAguaForm(aluno.metaAgua || "");
        // Abre no primeiro dia que tem treino
        const primeiroDiaComTreino = (aluno.treinoSemanal || []).find(d => d.exercicios?.length)?.dia;
        setDiaAbaPersonal(primeiroDiaComTreino || "Segunda");
    };

    const adicionarExercicioForm = () => setTreinoForm(prev => prev.map(diaObj => diaObj.dia === diaAbaPersonal ? { ...diaObj, exercicios: [...diaObj.exercicios, { nome: "", series: 4, reps: "10", descanso: "60s", obs: "" }] } : diaObj));
    const removerExercicioForm = (indexExercicio) => setTreinoForm(prev => prev.map(diaObj => diaObj.dia === diaAbaPersonal ? { ...diaObj, exercicios: diaObj.exercicios.filter((_, i) => i !== indexExercicio) } : diaObj));
    const handleExercicioChange = (indexExercicio, campo, valor) => setTreinoForm(prev => prev.map(diaObj => diaObj.dia === diaAbaPersonal
        ? { ...diaObj, exercicios: diaObj.exercicios.map((ex, i) => i === indexExercicio ? { ...ex, [campo]: valor } : ex) }
        : diaObj));
    const handleFocoDiaChange = (valor) => setTreinoForm(prev => prev.map(diaObj => diaObj.dia === diaAbaPersonal ? { ...diaObj, foco: valor } : diaObj));

    const adicionarDietaForm = () => setDietaForm(prev => [...prev, { refeicao: "", opcoes: [""] }]);
    const removerDietaForm = (index) => setDietaForm(prev => prev.filter((_, i) => i !== index));
    const handleDietaChange = (index, campo, valor) => setDietaForm(prev => prev.map((ref, i) => i === index ? { ...ref, [campo]: valor } : ref));
    // Textarea: uma opção por linha
    const handleOpcoesTexto = (index, texto) => handleDietaChange(index, "opcoes", texto.split("\n"));

    const salvarTreinoPersonal = async (e) => {
        e.preventDefault();
        const alunoId = alunoEmEdicao.id || alunoEmEdicao._id;

        // ✅ Limpa linhas vazias e exercícios sem nome antes de mandar para o banco
        const dietaLimpa = dietaForm
            .map(ref => ({ refeicao: ref.refeicao.trim(), opcoes: (ref.opcoes || []).map(o => o.trim()).filter(Boolean), horarioFoco: ref.horarioFoco || "" }))
            .filter(ref => ref.refeicao && ref.opcoes.length);
        const treinoLimpo = treinoForm.map(d => ({
            ...d,
            exercicios: d.exercicios.filter(ex => String(ex.nome || "").trim()).map(ex => ({ ...ex, series: Number(ex.series) || 3 }))
        }));

        try {
            const response = await fetch(`${API_URL}/aluno/${alunoId}/prescrever`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ treinoSemanal: treinoLimpo, dietaPrescrita: dietaLimpa, metaAgua: aguaForm })
            });
            if (response.ok) {
                setAlunosPersonal(prev => prev.map(a => (a.id === alunoId || a._id === alunoId) ? { ...a, statusTreino: "Enviado", treinoSemanal: treinoLimpo, dietaPrescrita: dietaLimpa, metaAgua: aguaForm, resumoIA: alunoEmEdicao.resumoIA, planoRascunho: null } : a));
                alert(`Plano Semanal aplicado para ${alunoEmEdicao.nome}!`);
                setAlunoEmEdicao(null);
            } else {
                const data = await response.json().catch(() => ({}));
                alert(`Não foi possível salvar: ${data.erro || data.mensagem || "verifique os campos."}`);
            }
        } catch { alert("Erro de conexão ao salvar plano."); }
    };

    const deletarAluno = async (id) => {
        if (!confirm("Remover este aluno de forma permanente?")) return;
        try {
            const response = await fetch(`${API_URL}/aluno/${id}`, { method: "DELETE" });
            if (response.ok) setAlunosPersonal(prev => prev.filter(a => a.id !== id && a._id !== id));
        } catch { alert("Erro ao deletar aluno."); }
    };

    // eslint-disable-next-line no-unused-vars
    const calcularDobras = () => {
        const tr = parseFloat(String(dobrasForm.triceps).replace(',', '.')) || 0;
        const to = parseFloat(String(dobrasForm.torax).replace(',', '.')) || 0;
        const sub = parseFloat(String(dobrasForm.subescapular).replace(',', '.')) || 0;
        const ax = parseFloat(String(dobrasForm.axilar).replace(',', '.')) || 0;
        const il = parseFloat(String(dobrasForm.iliaca).replace(',', '.')) || 0;
        const ab = parseFloat(String(dobrasForm.abdominal).replace(',', '.')) || 0;
        const co = parseFloat(String(dobrasForm.coxa).replace(',', '.')) || 0;

        // As 7 dobras são obrigatórias: com alguma faltando, o % de gordura sai baixo demais
        // e a dieta fica com calorias a mais.
        const faltando = [["Tríceps", tr], ["Tórax", to], ["Subescapular", sub], ["Axilar Média", ax], ["Suprailíaca", il], ["Abdominal", ab], ["Coxa", co]]
            .filter(([, v]) => !(v > 0)).map(([nomeDobra]) => nomeDobra);
        if (faltando.length > 0 && faltando.length < 7) return alert(`Preencha as 7 dobras para o cálculo ficar certo.\n\nFaltando: ${faltando.join(", ")}`);

        const soma7 = tr + to + sub + ax + il + ab + co;
        const idade = parseInt(alunoEditandoPerfil?.idade || perfil.idade) || 25;
        const genero = alunoEditandoPerfil?.genero || perfil.genero || 'Masculino';

        if (soma7 === 0) return alert("Preencha ao menos uma dobra para calcular.");

        let densidade = 0;
        if (genero === 'Masculino') {
            densidade = 1.112 - (0.00043499 * soma7) + (0.00000055 * (soma7 * soma7)) - (0.00028826 * idade);
        } else {
            densidade = 1.097 - (0.00046971 * soma7) + (0.00000056 * (soma7 * soma7)) - (0.00012828 * idade);
        }

        const bf = ((4.95 / densidade) - 4.50) * 100;

        setAlunoEditandoPerfil(prev => prev ? {
            ...prev,
            medidas: { ...prev.medidas, percentualGordura: bf.toFixed(1) },
            dobras: { triceps: tr, torax: to, subescapular: sub, axilar: ax, iliaca: il, abdominal: ab, coxa: co } // vai para o histórico de avaliações
        } : prev);

        alert(`✅ Avaliação concluída!\n\nPercentual de Gordura Estimado: ${bf.toFixed(1)}%\n\nO valor foi adicionado à ficha do aluno. Clique em "Salvar" para confirmar.`);
        setModalDobrasAberto(false);
    };

    // =========================================================================
    // 5. FUNÇÕES DO ALUNO, CHECK-IN E MÉTODOS DE TELA
    // =========================================================================

    const handleLoginAluno = async (e) => {
        e.preventDefault();
        entrarComoAluno(codigoAcessoAluno.trim());
    };

    const sairDoAluno = () => {
        localStorage.removeItem("treino_fit_aluno");
        setAguaHoje(null);
        setAlunoLogado(null);
        setEtapa("triagem");
    };

    const entrarComoAluno = async (termoBusca, { silencioso = false } = {}) => {
        const falhar = (msg) => {
            localStorage.removeItem("treino_fit_aluno");
            if (silencioso) setEtapa("triagem"); else alert(msg);
        };
        try {
            const response = await fetchComTempo(`${API_URL}/aluno/login?whatsapp=${encodeURIComponent(termoBusca)}`);
            const dados = await response.json().catch(() => ({}));
            if (response.ok) {
                if (dados.statusConta === "Off") return falhar("Acesso suspenso! Entre em contato com seu Personal Trainer.");
                localStorage.setItem("treino_fit_aluno", termoBusca);
                setAlunoLogado(dados);
                carregarAguaHoje(dados._id || dados.id);
                // ✅ Carrega a configuração de água que o aluno já salvou (antes sempre voltava ao padrão)
                if (dados.lembreteAgua) {
                    const { ativo, horaInicio, horaFim, intervaloHoras, tipoFrequencia } = dados.lembreteAgua;
                    setConfigAgua({ ativo: !!ativo, horaInicio: horaInicio ?? 8, horaFim: horaFim ?? 22, intervaloHoras: intervaloHoras ?? 2, tipoFrequencia: tipoFrequencia || "Definitivo" });
                }
                setExerciciosConcluidos([]);
                setEtapa("aluno");
            } else { falhar(dados.mensagem || "Aluno não encontrado na assessoria."); }
        } catch {
            // sem internet: mantém o login salvo e volta para a tela inicial
            if (silencioso) setEtapa("triagem"); else alert("Erro ao conectar.");
        }
    };

    // =========================================================================
    // 💧 CONTADOR DE ÁGUA DO DIA ("✅ Bebi")
    // O servidor usa esse número para dividir o que FALTA pelos avisos que restam.
    // =========================================================================
    const carregarAguaHoje = async (id) => {
        if (!id) return;
        try {
            const r = await fetch(`${API_URL}/aluno/${id}/agua/hoje`);
            if (r.ok) setAguaHoje(await r.json());
        } catch { /* sem internet: tenta de novo quando o app voltar */ }
    };

    const registrarAgua = async (ml) => {
        const id = alunoLogado?._id || alunoLogado?.id;
        if (!id) return;
        // atualiza na hora (sem esperar o servidor) e confirma depois
        setAguaHoje(prev => prev ? { ...prev, ml: Math.max(prev.ml + ml, 0), falta: Math.max(prev.falta - ml, 0) } : prev);
        try {
            const r = await fetch(`${API_URL}/aluno/${id}/agua/bebi`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ml })
            });
            if (r.ok) setAguaHoje(await r.json());
            else carregarAguaHoje(id);
        } catch { carregarAguaHoje(id); }
    };

    // Atualiza o contador quando o aluno volta para o app ou marca "Bebi" na notificação
    useEffect(() => {
        const id = alunoLogado?._id || alunoLogado?.id;
        if (!id) return;
        const aoVoltar = () => { if (document.visibilityState === "visible") carregarAguaHoje(id); };
        const doServiceWorker = (ev) => { if (ev.data?.tipo === "agua-atualizada") setAguaHoje(ev.data.agua); };
        document.addEventListener("visibilitychange", aoVoltar);
        navigator.serviceWorker?.addEventListener("message", doServiceWorker);
        return () => {
            document.removeEventListener("visibilitychange", aoVoltar);
            navigator.serviceWorker?.removeEventListener("message", doServiceWorker);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [alunoLogado?._id, alunoLogado?.id]);

    // =========================================================================
    // ✅ LICENÇA PRO DO PERSONAL SEMPRE ATUALIZADA
    // Antes o painel usava só o que foi salvo no aparelho no login: depois de
    // pagar na Kiwify continuava em "Modo Teste" até sair e entrar de novo.
    // Agora relê do servidor ao abrir o painel, ao voltar para o app e, com a
    // tela de planos aberta, a cada 8 segundos (fecha sozinha quando liberar).
    // =========================================================================
    const atualizarLicencaPersonal = useCallback(async () => {
        const atual = personalLogado;
        if (!atual?.email || !atual?.googleId) return;
        try {
            const response = await fetch(`${API_URL}/personal/auth`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nome: atual.nome, email: atual.email, googleId: atual.googleId, foto: atual.foto })
            });
            if (!response.ok) return;
            const data = await response.json();
            if (!data || data.requerCref || !data._id) return;
            if (data.assinaturaAtiva !== atual.assinaturaAtiva || data.assinaturaExpiraEm !== atual.assinaturaExpiraEm) {
                setPersonalLogado(data);
                localStorage.setItem("treino_fit_personal", JSON.stringify(data));
            }
            if (data.assinaturaAtiva) setModalPlanosPersonal(false);
        } catch (err) { console.error("Erro ao atualizar licença do personal:", err); }
    }, [personalLogado]);

    useEffect(() => {
        if (etapa !== "personal") return;
        atualizarLicencaPersonal();
        const aoVoltar = () => { if (document.visibilityState === "visible") atualizarLicencaPersonal(); };
        document.addEventListener("visibilitychange", aoVoltar);
        const timer = modalPlanosPersonal ? setInterval(atualizarLicencaPersonal, 8000) : null;
        return () => {
            document.removeEventListener("visibilitychange", aoVoltar);
            if (timer) clearInterval(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [etapa, modalPlanosPersonal, personalLogado?._id]);

    // =========================================================================
    // 💧 ATIVA O LEMBRETE DE ÁGUA (Web Push)
    // Usa o Service Worker do próprio VitePWA (antes registrava um 2º arquivo
    // '/service-worker.js' no mesmo escopo, e um derrubava o outro).
    // =========================================================================
    const ativarAlertasAgua = async ({ silencioso = false } = {}) => {
        const avisar = (msg) => { if (!silencioso) alert(msg); };
        try {
            if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
                const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
                return avisar(ehIOS
                    ? "📱 No iPhone, as notificações só funcionam com o app instalado:\nToque em Compartilhar → \"Adicionar à Tela de Início\", abra o Treino Fit pelo ícone e ative de novo."
                    : "Seu navegador não suporta notificações. Tente pelo Chrome.");
            }
            if (!VAPID_PUBLIC_KEY) return avisar("Chave de notificação não configurada (VITE_VAPID_PUBLIC_KEY).");

            const permissao = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
            if (permissao !== "granted") {
                return avisar("🔕 As notificações estão bloqueadas. Libere nas configurações do navegador (cadeado ao lado do endereço) e tente de novo.");
            }

            const registration = await navigator.serviceWorker.ready;
            let subscription = await registration.pushManager.getSubscription();
            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
                });
            }

            const id = alunoLogado.id || alunoLogado._id;
            const payload = {
                ...configAgua,
                horaInicio: Number(configAgua.horaInicio),
                horaFim: Number(configAgua.horaFim),
                intervaloHoras: Number(configAgua.intervaloHoras),
                ativo: true,
                subscription: subscription.toJSON()
            };

            const res = await fetch(`${API_URL}/aluno/${id}/agua`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setConfigAgua(prev => ({ ...prev, ativo: true }));
                const previa = previaLembretes(alunoLogado.metaAgua, payload);
                avisar(`✅ Lembretes ativados! ${previa ? `${previa.avisos} avisos de ~${previa.ml}ml` : "Avisos"} das ${payload.horaInicio}h às ${payload.horaFim}h, a cada ${payload.intervaloHoras}h.\n\nToque em "Bebi" (no app ou na notificação) sempre que beber: os próximos avisos se ajustam ao que falta.`);
            } else {
                avisar("Não conseguimos salvar o lembrete. Tente de novo em instantes.");
            }
        } catch (e) {
            console.error("Erro ao ativar push:", e);
            avisar("Erro ao ativar. Se você trocou de celular ou limpou o navegador, recarregue a página e tente de novo.");
        }
    };

    const desativarAlertasAgua = async () => {
        try {
            const id = alunoLogado.id || alunoLogado._id;
            const res = await fetch(`${API_URL}/aluno/${id}/agua`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...configAgua, ativo: false })
            });
            if (res.ok) {
                setConfigAgua(prev => ({ ...prev, ativo: false }));
                alert("🔕 Lembretes de água desativados.");
            }
        } catch { alert("Erro ao desativar."); }
    };

    const iniciarCheckin = () => {
        const hojeObj = new Date();
        const dataFormatada = hojeObj.toLocaleDateString("pt-BR", { day: '2-digit', month: '2-digit' });
        const jaFezCheckin = alunoLogado.checkins?.some(c => c.data === dataFormatada);

        if (jaFezCheckin) return alert("Check-in de hoje já foi computado! Descanse, guerreiro.");
        setModalFeedbackAberto(true);
    };

    const confirmarCheckinComFeedback = async (e) => {
        e.preventDefault();
        const hojeObj = new Date();
        const dataFormatada = hojeObj.toLocaleDateString("pt-BR", { day: '2-digit', month: '2-digit' });
        const diaSemanaFormatado = hojeObj.toLocaleDateString("pt-BR", { weekday: 'long' }).charAt(0).toUpperCase() + hojeObj.toLocaleDateString("pt-BR", { weekday: 'long' }).slice(1);

        const novoCheckin = { data: dataFormatada, diaSemana: diaSemanaFormatado, feedback: feedbackTreino };
        const alunoId = alunoLogado.id || alunoLogado._id;

        try {
            const response = await fetch(`${API_URL}/aluno/${alunoId}/checkin`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(novoCheckin)
            });
            if (response.ok) {
                setAlunoLogado(prev => ({ ...prev, checkins: [novoCheckin, ...(prev.checkins || [])] }));
                setModalFeedbackAberto(false);
                setFeedbackTreino({ intensidade: "Moderado 🟡", carga: "Na medida ✅", comentario: "" });

                // 🚀 ATIVAR O CARD DO INSTAGRAM AQUI
                setDadosShare({
                    treino: diaAbaAluno,
                    intensidade: novoCheckin.feedback.intensidade,
                    carga: novoCheckin.feedback.carga,
                    data: dataFormatada,
                    nomePersonal: personalLogado?.nome || "Treinador Treino Fit"
                });
                setModalShareAberto(true);
            }
        } catch { alert("Erro ao enviar check-in."); }
    };

    const enviarRespostaFeedback = async (alunoId, dataCheckin) => {
        const resposta = respostasFeedback[dataCheckin];
        if (!resposta) return alert("Digite uma resposta antes de enviar.");

        try {
            const response = await fetch(`${API_URL}/aluno/${alunoId}/responder-checkin`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dataCheckin, resposta })
            });

            if (response.ok) {
                const alunoAtualizado = await response.json();
                setAlunoVerFeedback(alunoAtualizado);
                setAlunosPersonal(prev => prev.map(a => (a.id || a._id) === alunoId ? alunoAtualizado : a));
                setRespostasFeedback(prev => ({ ...prev, [dataCheckin]: "" }));
                alert("✅ Resposta enviada com sucesso para o aluno!");
            }
        } catch {
            alert("Erro ao enviar resposta.");
        }
    };

    const salvarOnboarding = async (e) => {
        e.preventDefault();
        if (!perfil.nome || !perfil.peso || !perfil.altura || !perfil.idade) { alert("Preencha todos os campos!"); return; }
        if (!alturaValida(perfil.altura)) { alert(AVISO_ALTURA); return; }

        const preferenciasIA = alimentosFavoritos.length > 0
            ? `Alimentos OBRIGATÓRIOS na dieta: ${alimentosFavoritos.join(", ")}.`
            : "";

        const restricoesFinais = `${perfil.restricoes || ""} ${preferenciasIA}`.trim();

        try {
            // 3. Salva no banco de dados usando a variável garantida (restricoesFinais)
            const response = await fetch(`${API_URL}/usuarios/atualizar`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    whatsapp: usuario,
                    nome: perfil.nome,
                    peso: parseNumeroSeguro(perfil.peso),
                    altura: parseAltura(perfil.altura),
                    meta: perfil.meta,
                    idade: parseInt(perfil.idade) || 0,
                    genero: perfil.genero,
                    nivel: perfil.nivel,
                    diasTreino: perfil.diasTreino,
                    horarioTreino: perfil.horarioTreino,
                    trabalhoInicio: perfil.trabalhoInicio,
                    trabalhoFim: perfil.trabalhoFim,
                    rotinaDia: perfil.rotinaDia || "",
                    restricoes: restricoesFinais, // <-- A MÁGICA ACONTECE AQUI
                    lesoes: perfil.lesoes,
                    medidas: {}
                })
            });


            if (response.ok) {
                const dadosResp = await response.json().catch(() => ({}));
                const saude = calcularSaude(perfil.peso, perfil.altura, perfil.idade, perfil.genero);
                // Atualiza o perfil na tela com as restrições preenchidas
                setPerfil(prev => ({ ...prev, altura: String(parseAltura(prev.altura)), restricoes: restricoesFinais, ...saude, ...numerosDoServidor(dadosResp) }));
                setEtapa("home");
            }
        } catch {
            alert("Erro de conexão com o servidor.");
        }
    };

    const toggleAlimento = (alimento) => {
        if (alimentosFavoritos.includes(alimento)) {
            setAlimentosFavoritos(alimentosFavoritos.filter(a => a !== alimento));
        } else {
            if (alimentosFavoritos.length < 5) setAlimentosFavoritos([...alimentosFavoritos, alimento]);
        }
    };

    const avançarQuiz = () => {
        if (quizStep === 1 && !perfil.meta) return alert("Selecione um objetivo!");
        if (quizStep === 2 && !perfil.nivel) return alert("Selecione seu nível de experiência!");
        setQuizStep(prev => prev + 1);
    };

    const finalizarQuiz = (e) => {
        e.preventDefault();
        // ✅ salvarOnboarding já junta os alimentos favoritos às restrições (antes juntava 2x)
        salvarOnboarding(e);
    };

    // =========================================================================
    // 📊 RENDERIZADOR DO MODAL DE AVALIAÇÃO (VISÃO DO ALUNO E DO PERSONAL)
    // =========================================================================
    const renderModalAvaliacao = (alunoData, fecharModal) => {
        if (!alunoData) return null;

        // --- CÁLCULOS DO RADAR DE EVOLUÇÃO ---
        const num = (v) => parseFloat(String(v ?? "").replace(',', '.')) || 0;
        const fmt = (n) => Number(n).toFixed(1).replace('.', ',');
        const p = num(alunoData.peso);
        let a = num(alunoData.altura);
        if (a > 3) a = a / 100; // ✅ digitou 189 (cm) em vez de 1,89 (m)
        const bf = num(alunoData.medidas?.percentualGordura);
        const feminino = /^f/i.test(String(alunoData.genero || ""));
        const massaMagra = bf > 0 && p > 0 ? p * (1 - bf / 100) : 0;
        const bfIdealMax = feminino ? 24 : 17; // faixa "em forma" (ACE)

        // Barra: 0% no peso inicial, 100% na meta (null = ainda não dá para medir)
        const { textMeta, detalheMeta, progresso: progressoMeta, pesoInicial, caminho, etapa } = calcularProgressoMeta(alunoData);

        let bfPercent = 0;
        let bfColor = "bg-neutral-500";
        let bfStatus = "N/A";

        if (bf > 0) {
            bfPercent = Math.min(Math.max(((bf - 5) / (40 - 5)) * 100, 0), 100);
            if (!feminino) {
                if (bf < 14) { bfStatus = "Nível Atleta"; bfColor = "bg-blue-500"; }
                else if (bf < 18) { bfStatus = "Em Forma"; bfColor = "bg-emerald-500"; }
                else if (bf < 25) { bfStatus = "Na Média"; bfColor = "bg-amber-500"; }
                else { bfStatus = "Acima do Ideal"; bfColor = "bg-red-500"; }
            } else {
                if (bf < 21) { bfStatus = "Nível Atleta"; bfColor = "bg-blue-500"; }
                else if (bf < 25) { bfStatus = "Em Forma"; bfColor = "bg-emerald-500"; }
                else if (bf < 32) { bfStatus = "Na Média"; bfColor = "bg-amber-500"; }
                else { bfStatus = "Acima do Ideal"; bfColor = "bg-red-500"; }
            }
        }

        const ROTULOS = {
            pescoco: "Pescoço", torax: "Tórax", cintura: "Cintura", abdomen: "Abdômen", quadril: "Quadril",
            bracoDir: "Braço dir.", bracoEsq: "Braço esq.", antebracoDir: "Antebraço dir.", antebracoEsq: "Antebraço esq.",
            coxaDir: "Coxa dir.", coxaEsq: "Coxa esq.", panturrilhaDir: "Panturrilha dir.", panturrilhaEsq: "Panturrilha esq.",
        };
        // -------------------------------------

        return (
            <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={fecharModal}>
                <div className="w-full max-w-md bg-[#16171d] border-2 border-neutral-800 rounded-3xl p-6 relative shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                    <button onClick={fecharModal} className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-100 font-bold text-lg bg-[#0d0e12] w-8 h-8 rounded-lg flex items-center justify-center border border-neutral-800 transition-colors">✕</button>

                    <div className="flex items-center gap-3 mb-6 border-b border-neutral-800 pb-4">
                        <div className="w-12 h-12 bg-blue-500/10 border-2 border-blue-500/30 rounded-xl flex items-center justify-center text-2xl shadow-sm">📊</div>
                        <div>
                            <h3 className="font-bold text-neutral-100 uppercase text-base tracking-tight">Avaliação Física</h3>
                            <p className="text-xs text-blue-400 font-semibold font-mono uppercase mt-1">{alunoData.nome}</p>
                        </div>
                    </div>

                    {/* 🚀 NOVO RADAR DE EVOLUÇÃO VISUAL */}
                    <div className="bg-[#0d0e12] border-2 border-neutral-800 p-5 rounded-2xl mb-6 shadow-inner">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4 flex items-center gap-2">
                            <span>🚀</span> Radar de Evolução Visual
                        </p>

                        <div className="mb-5">
                            <div className="flex justify-between gap-3 text-xs uppercase font-bold text-neutral-300 mb-2">
                                <span>Peso Atual: {fmt(p)}kg</span>
                                <span className="text-emerald-400 text-right">{textMeta}</span>
                            </div>
                            <div className="w-full bg-neutral-800 h-4 rounded-full overflow-hidden relative shadow-inner">
                                <div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${progressoMeta ?? 0}%` }}></div>
                            </div>
                            <div className="flex justify-between gap-3 mt-2 text-[10px] font-semibold text-neutral-400 font-mono uppercase">
                                <span>{pesoInicial ? `Início: ${fmt(pesoInicial)}kg` : ""}</span>
                                <span className="text-right">Progresso até a meta: {progressoMeta === null ? "--" : `${Math.floor(progressoMeta)}%`}</span>
                            </div>
                            {caminho && <p className="text-sm text-neutral-100 font-semibold mt-3">{caminho}</p>}
                            <p className="text-xs text-neutral-300 font-medium mt-2">{detalheMeta}</p>
                            {etapa && (
                                <p className="text-xs text-emerald-300 font-medium mt-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">{etapa}</p>
                            )}
                        </div>

                        {bf > 0 && (
                            <div className="pt-3 border-t border-neutral-800/50 mt-4">
                                <div className="flex justify-between text-xs uppercase font-bold text-neutral-300 mb-2">
                                    <span>Gordura Atual: {bf}%</span>
                                    <span className={bfColor.replace('bg-', 'text-')}>{bfStatus}</span>
                                </div>
                                <p className="text-[10px] font-semibold text-neutral-400 font-mono uppercase mb-2">Ideal: até {bfIdealMax}%{massaMagra ? ` · Massa magra: ${fmt(massaMagra)} kg` : ""}</p>
                                <div className="w-full bg-neutral-800 h-4 rounded-full overflow-hidden relative shadow-inner">
                                    <div className={`h-full ${bfColor} transition-all duration-1000 ease-out`} style={{ width: `${bfPercent}%` }}></div>
                                </div>
                            </div>
                        )}
                        {bf === 0 && (
                            <div className="pt-3 border-t border-neutral-800/50 mt-4 text-center">
                                <p className="text-xs text-neutral-400 font-medium italic">Percentual de gordura não registrado nas dobras.</p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-6">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Dados Biométricos Gerais</p>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-[#0d0e12] border-2 border-neutral-800 p-4 rounded-xl shadow-sm">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Peso Bruto</p>
                                    <p className="text-lg font-bold text-neutral-100">{alunoData.peso ? alunoData.peso : '--'} <span className="text-xs text-neutral-500 font-semibold">kg</span></p>
                                </div>
                                <div className="bg-[#0d0e12] border-2 border-neutral-800 p-4 rounded-xl shadow-sm">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Estatura</p>
                                    <p className="text-lg font-bold text-neutral-100">{a ? a.toFixed(2).replace('.', ',') : '--'} <span className="text-xs text-neutral-500 font-semibold">m</span></p>
                                </div>
                                <div className="bg-[#0d0e12] border-2 border-neutral-800 p-4 rounded-xl shadow-sm">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Idade</p>
                                    <p className="text-lg font-bold text-neutral-100">{alunoData.idade ? alunoData.idade : '--'} <span className="text-xs text-neutral-500 font-semibold">anos</span></p>
                                </div>
                                <div className="bg-[#0d0e12] border-2 border-neutral-800 p-4 rounded-xl shadow-sm">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Gênero Bio</p>
                                    <p className="text-base font-bold text-neutral-100 mt-1">{alunoData.genero ? alunoData.genero : '--'}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#0d0e12] border-2 border-neutral-800 p-5 rounded-2xl space-y-4 shadow-sm">
                            <div>
                                <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Nível de Treino</p>
                                <p className="text-sm font-medium text-neutral-200">{alunoData.nivel ? alunoData.nivel : '--'}</p>
                            </div>
                            {alunoData.restricoes && (
                                <div className="pt-3 border-t border-neutral-800/50">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Restrições Alimentares</p>
                                    <p className="text-sm font-medium text-neutral-200">{alunoData.restricoes}</p>
                                </div>
                            )}
                            {alunoData.lesoes && (
                                <div className="pt-3 border-t border-neutral-800/50">
                                    <p className="text-[11px] text-neutral-400 uppercase font-semibold mb-1">Histórico de Lesões</p>
                                    <p className="text-sm font-medium text-neutral-200">{alunoData.lesoes}</p>
                                </div>
                            )}
                        </div>

                        {alunoData.medidas && Object.keys(alunoData.medidas).length > 0 && (
                            <div className="mt-6 bg-[#0d0e12] border-2 border-neutral-800 p-5 rounded-2xl shadow-sm">
                                <p className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-4 border-b border-neutral-800 pb-2">
                                    📏 Circunferências (cm)
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    {Object.entries(alunoData.medidas).map(([key, value]) => {
                                        if (!value || value === "" || value === "0" || key === "_id" || key === "percentualGordura" || typeof value === "object") return null;
                                        const labelFormatada = ROTULOS[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                                        return (
                                            <div key={key} className="bg-[#16171d] border border-neutral-800 p-3 rounded-lg flex flex-col justify-center">
                                                <span className="text-[10px] text-neutral-400 uppercase font-semibold mb-1">{labelFormatada}</span>
                                                <span className="text-base font-mono text-neutral-100 font-bold">{String(value).replace('.', ',')} <span className="text-xs text-neutral-500 font-medium">cm</span></span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };


    // =========================================================================
    // 6. RENDERIZAÇÃO DAS TELAS (HTML)
    // =========================================================================

    if (etapa === "verificando") {
        return (
            <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center z-50 px-6">
                <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-6 shadow-md shadow-emerald-500/10" role="status" aria-label="Carregando"></div>
                <div className="text-sm text-neutral-300 font-semibold uppercase tracking-widest animate-pulse">Sincronizando Seu Perfil...</div>
                {demoraSync && !erroSync && (
                    <p className="mt-4 px-6 max-w-xs text-center text-xs text-neutral-500">
                        O servidor está acordando. Na primeira abertura depois de um tempo parado, isso pode levar até 1 minuto.
                    </p>
                )}
                {erroSync && (
                    <div className="mt-6 px-6 flex flex-col items-center gap-3 text-center">
                        <p className="max-w-xs text-xs text-neutral-400">Não conseguimos falar com o servidor. Confira sua internet e tente de novo.</p>
                        <button
                            onClick={() => sincronizarComBanco(localStorage.getItem("usuario_whatsapp") || usuario)}
                            className="h-12 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-neutral-950 text-sm font-semibold uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
                        >
                            Tentar de novo
                        </button>
                        <button
                            onClick={() => { setErroSync(false); setEtapa("triagem"); }}
                            className="h-10 px-4 rounded-lg text-xs text-neutral-500 underline hover:text-neutral-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600"
                        >
                            Voltar ao início
                        </button>
                    </div>
                )}
            </div>
        );
    }

    if (etapa === "login") return <Login aoLogar={handleLogin} aoVoltar={() => setEtapa("triagem")} />;

    if (etapa === "triagem") {
        // /pro (ou o link antigo /personal) mostra a tela focada em gestão
        if (ehAreaPro()) {
            return <HomePersonal setEtapa={setEtapa} />;
        }

        // Se for apenas o domínio normal (treinofit.app.br), mostra a Landing Page vendedora
        return <HomeUsuario setEtapa={setEtapa} />;
    }

    if (etapa === "login_personal") {
        const GOOGLE_CLIENT_ID = "588566756758-75ic5m03ser1af56tr26gkeenh8qn9nc.apps.googleusercontent.com";
        return (
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center-safe px-4 py-6 text-neutral-50 font-sans z-50 overflow-y-auto">
                    <div className="w-full max-w-sm bg-neutral-900 border border-white/5 p-6 sm:p-8 rounded-3xl shadow-2xl shadow-black/40 my-auto">
                        {!googleUser ? (
                            <>
                                <h2 className="text-2xl font-bold uppercase tracking-tight text-neutral-50 mb-2">Acesso Técnico</h2>
                                <p className="text-neutral-400 font-medium text-sm mb-8 leading-relaxed">Autentique-se com sua conta Google profissional.</p>
                                <div className="flex justify-center mb-8">
                                    <GoogleLogin onSuccess={handleGoogleSuccess} onError={() => alert('Falha no Login')} theme="filled_black" text="continue_with" />
                                </div>
                                <button type="button" onClick={() => setEtapa("triagem")} className="w-full h-12 bg-neutral-800 hover:bg-neutral-700 active:scale-95 rounded-xl text-sm font-semibold uppercase tracking-wide text-neutral-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Voltar para Início</button>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-4 mb-6 bg-neutral-800/60 p-4 rounded-2xl border border-white/5">
                                    <img src={googleUser.foto} alt="Perfil" className="w-12 h-12 rounded-full border border-emerald-500 shadow-sm shrink-0" />
                                    <div className="min-w-0">
                                        <h2 className="text-sm font-bold text-neutral-50 uppercase truncate">{googleUser.nome}</h2>
                                        <p className="text-[10px] text-emerald-400 font-semibold font-mono mt-1">Autenticação Concluída ✓</p>
                                    </div>
                                </div>
                                <p className="text-neutral-300 font-medium text-xs mb-6 leading-relaxed bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl">Este é o seu primeiro acesso. Para ativar a sua licença no sistema Treino Fit, insira o seu <strong className="text-white">registo profissional (CREF)</strong> abaixo.</p>
                                <form onSubmit={handleCadastrarCref} className="space-y-4">
                                    <input required type="text" placeholder="Registro CREF (Ex: 123456-G/SP)" autoComplete="off" className="w-full h-14 px-4 bg-neutral-800 border border-white/5 rounded-xl text-base font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 text-neutral-50 placeholder-neutral-500 uppercase transition" value={cref} onChange={(e) => setCref(e.target.value)} />
                                    <div className="flex gap-3 text-xs font-semibold pt-2">
                                        <button type="button" onClick={() => setGoogleUser(null)} className="w-1/3 h-12 bg-neutral-800 hover:bg-neutral-700 active:scale-95 rounded-xl uppercase tracking-wide text-neutral-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Cancelar</button>
                                        <button type="submit" className="w-2/3 h-12 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-neutral-950 rounded-xl uppercase tracking-wide transition shadow-lg shadow-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400">Validar Licença</button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            </GoogleOAuthProvider>
        );
    }

    if (etapa === "login_aluno") {
        return (
            <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center-safe px-4 py-6 text-neutral-50 font-sans z-50 overflow-y-auto">
                <div className="w-full max-w-sm bg-neutral-900 border border-white/5 p-6 sm:p-8 rounded-3xl shadow-2xl shadow-black/40 my-auto">
                    <h2 className="text-2xl font-bold uppercase tracking-tight text-neutral-50 mb-4 text-center">Portal do Aluno</h2>

                    {/* 🔥 TEXTO INFORMATIVO ATUALIZADO */}
                    <p className="text-neutral-400 font-medium text-sm leading-relaxed mb-6 text-center bg-neutral-800/60 p-4 rounded-2xl border border-white/5">
                        Insira o seu número de WhatsApp cadastrado pelo seu Personal Trainer para continuar.
                    </p>

                    <form onSubmit={handleLoginAluno} className="space-y-4">
                        {/* 🔥 PLACEHOLDER ATUALIZADO */}
                        <input
                            required
                            type="text"
                            inputMode="numeric"
                            autoComplete="tel"
                            placeholder="Seu WhatsApp (Ex: 11999999999)"
                            className="w-full h-14 px-4 bg-neutral-800 border border-white/5 rounded-xl text-lg font-bold tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40 text-neutral-50 placeholder:text-sm placeholder:font-medium placeholder-neutral-500 text-center transition"
                            value={codigoAcessoAluno}
                            onChange={(e) => setCodigoAcessoAluno(e.target.value)}
                        />
                        <div className="flex flex-col gap-3 font-semibold">
                            <button type="submit" className="w-full h-12 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-xl text-sm uppercase tracking-wide transition shadow-lg shadow-blue-600/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-blue-400">Entrar no App</button>
                            <button type="button" onClick={() => setEtapa("login_personal")} className="w-full h-12 bg-transparent border border-emerald-500/30 hover:bg-emerald-500/10 active:scale-95 rounded-xl text-sm uppercase tracking-wide text-emerald-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400">Sou Personal Trainer</button>
                            <button type="button" onClick={() => setEtapa("triagem")} className="w-full h-12 bg-neutral-800 hover:bg-neutral-700 active:scale-95 rounded-xl text-sm uppercase tracking-wide text-neutral-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Voltar para Início</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (etapa === "matricula_externa" && enviandoMatricula) {
        // ✅ Tela de espera própria: antes o app voltava para o formulário no meio do envio
        // (o efeito do ?ref= trocava "verificando" por "matricula_externa") e o aluno enviava 2x.
        return (
            <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center z-50 p-6 text-center">
                <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-6 shadow-md shadow-emerald-500/10" role="status" aria-label="Carregando"></div>
                <div className="text-sm text-neutral-200 font-bold uppercase tracking-widest animate-pulse">A IA está montando seu treino e sua dieta...</div>
                <p className="text-xs text-neutral-500 mt-3 max-w-xs">Isso leva cerca de 30 segundos. Não feche esta tela.</p>
            </div>
        );
    }

    if (etapa === "matricula_externa") {
        return (
            <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center-safe p-4 md:p-6 text-neutral-200 font-sans z-50 overflow-y-auto">
                <div className="w-full max-w-md bg-neutral-900 border border-white/5 p-6 md:p-8 rounded-3xl shadow-2xl shadow-black/40 my-auto">
                    <div className="text-center mb-8">
                        <span className="text-5xl mb-4 block opacity-90">🤖</span>
                        <h2 className="text-xl font-bold uppercase tracking-tight text-emerald-400 mb-2">Auto-Avaliação IA</h2>
                        <p className="text-neutral-400 font-medium text-xs bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-lg">Preencha sua biometria com atenção. A Inteligência Artificial usará esses dados para estruturar a base do seu treino e da sua dieta.</p>
                    </div>
                    <form onSubmit={async (e) => {
                        e.preventDefault();
                        if (enviandoMatricula) return;
                        if (!alturaValida(perfil.altura)) return alert(AVISO_ALTURA);
                        setEnviandoMatricula(true);
                        try {
                            const urlParams = new URLSearchParams(window.location.search);
                            const refPersonal = urlParams.get('ref');
                            const payload = { ...perfil, nome: perfil.nome, peso: parseNumeroSeguro(perfil.peso), altura: parseAltura(perfil.altura), idade: parseInt(perfil.idade) || 0, whatsapp: novoAlunoForm.whatsapp, objetivo: perfil.meta, meta: perfil.meta, genero: perfil.genero, nivel: perfil.nivel, diasTreino: perfil.diasTreino, horarioTreino: perfil.horarioTreino, restricoes: perfil.restricoes, lesoes: perfil.lesoes, personalRef: refPersonal, medidas: {} };
                            const res = await fetch(`${API_URL}/aluno/matricula-ia`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                            const data = await res.json().catch(() => ({}));
                            if (res.ok) {
                                alert(data.planoPendente
                                    ? "✅ Cadastro concluído! Seu personal vai finalizar seu plano em breve. Entre no Portal do Aluno com seu WhatsApp."
                                    : (data.emRevisao
                                        ? "🎉 Análise concluída! Seu personal vai revisar o plano. Assim que ele aprovar, treino e dieta aparecem no Portal do Aluno."
                                        : "🎉 Análise concluída! Sua ficha já está na mesa do Personal. Entre no Portal do Aluno com seu WhatsApp."));
                                // ✅ Vai direto para o Portal do Aluno com o WhatsApp preenchido
                                // (antes recarregava e, no navegador do personal, abria o painel dele)
                                window.history.replaceState({}, "", CAMINHO_PRO); // ✅ fica no app PRO (aluno)
                                setCodigoAcessoAluno(novoAlunoForm.whatsapp || "");
                                setEtapa("login_aluno");
                            } else if (data.limiteExcedido) {
                                alert("⚠️ Seu treinador atingiu o limite de alunos do plano dele. Avise-o para liberar sua vaga.");
                            } else {
                                alert(data.mensagem || "Erro na análise.");
                            }
                        } catch { alert("Erro de conexão."); }
                        finally { setEnviandoMatricula(false); }
                    }} className="space-y-4">

                        <div className="space-y-1">
                            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Nome Completo</label>
                            <input required type="text" placeholder="Como devemos te chamar?" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, nome: e.target.value })} />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">WhatsApp (Apenas Números)</label>
                            <input required type="text" inputMode="numeric" autoComplete="tel" placeholder="Ex: 11999999999" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 transition-colors text-neutral-100" onChange={e => setNovoAlunoForm({ ...novoAlunoForm, whatsapp: e.target.value })} />
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Peso (kg)</label>
                                <input required type="text" inputMode="decimal" placeholder="Ex: 80.5" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 text-center transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, peso: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Altura</label>
                                <input required type="text" inputMode="decimal" placeholder="1,60 ou 160" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 text-center transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, altura: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Idade</label>
                                <input required type="number" placeholder="Ex: 28" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 text-center transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, idade: e.target.value })} />
                            </div>
                        </div>
                        <DicaAltura altura={perfil.altura} />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Gênero Biológico</label>
                                <select required className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 cursor-pointer transition-colors" onChange={e => setPerfil({ ...perfil, genero: e.target.value })}>
                                    <option value="" className="text-neutral-500">Selecione...</option><option value="Masculino">Masculino</option><option value="Feminino">Feminino</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Objetivo Principal</label>
                                <select required className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 cursor-pointer transition-colors" onChange={e => setPerfil({ ...perfil, meta: e.target.value })}>
                                    <option value="" className="text-neutral-500">Selecione...</option><option value="Emagrecimento">Emagrecimento</option><option value="Hipertrofia">Hipertrofia</option><option value="Performance">Performance</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Nível de Treino</label>
                                <select required className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 cursor-pointer transition-colors" onChange={e => setPerfil({ ...perfil, nivel: e.target.value })}>
                                    <option value="" className="text-neutral-500">Selecione...</option><option value="Iniciante">Iniciante</option><option value="Intermediário">Intermediário</option><option value="Avançado">Avançado</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Dias na Semana</label>
                                <select required className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 cursor-pointer transition-colors" onChange={e => setPerfil({ ...perfil, diasTreino: e.target.value })}>
                                    <option value="" className="text-neutral-500">Selecione...</option><option value="3">3 Dias</option><option value="4">4 Dias</option><option value="5">5 Dias</option><option value="6">6 Dias</option>
                                </select>
                            </div>
                        </div>

                        {/* ✅ NOVO: horário do treino -> a IA posiciona pré e pós-treino em volta dele */}
                        <div className="space-y-1 pt-1">
                            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Que horas você costuma treinar?</label>
                            <input required type="time" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 text-neutral-50 transition-colors [color-scheme:dark]" value={perfil.horarioTreino || ""} onChange={e => setPerfil({ ...perfil, horarioTreino: e.target.value })} />
                            <p className="text-[10px] text-neutral-500 ml-1">Usamos esse horário para montar suas refeições de pré e pós-treino.</p>
                        </div>

                        {/* ✅ NOVO: expediente -> refeições em volta do trabalho e o que levar de marmita */}
                        <div className="space-y-1 pt-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Que horas você trabalha? (Opcional)</p>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="min-w-0 text-[11px] font-medium text-neutral-500"><span className="ml-1">Entrada</span>
                                    <input type="time" className="mt-1 w-full min-w-0 h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 text-neutral-50 transition-colors [color-scheme:dark]" value={perfil.trabalhoInicio || ""} onChange={e => setPerfil({ ...perfil, trabalhoInicio: e.target.value })} />
                                </label>
                                <label className="min-w-0 text-[11px] font-medium text-neutral-500"><span className="ml-1">Saída</span>
                                    <input type="time" className="mt-1 w-full min-w-0 h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 text-neutral-50 transition-colors [color-scheme:dark]" value={perfil.trabalhoFim || ""} onChange={e => setPerfil({ ...perfil, trabalhoFim: e.target.value })} />
                                </label>
                            </div>
                            <p className="text-[10px] text-neutral-500 ml-1">As refeições se encaixam no seu expediente, com opções de marmita. Se não trabalha fora, deixe em branco.</p>
                        </div>

                        {/* ✅ NOVO: rotina do dia -> gasto calórico mais real */}
                        <div className="space-y-1 pt-1">
                            <label htmlFor="matricula-rotina" className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Como é o seu dia fora do treino?</label>
                            <select id="matricula-rotina" className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 cursor-pointer transition-colors" value={perfil.rotinaDia || ""} onChange={e => setPerfil({ ...perfil, rotinaDia: e.target.value })}>
                                <option value="">Não informado</option>
                                {ROTINAS_DO_DIA.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
                            </select>
                        </div>

                        <div className="space-y-1 pt-1">
                            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Restrições Alimentares? (Opcional)</label>
                            <input type="text" placeholder="Ex: Vegano, Intolerante a lactose..." className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, restricoes: e.target.value })} />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Lesões ou Dores? (Opcional)</label>
                            <input type="text" placeholder="Ex: Dor no joelho direito, Hérnia..." className="w-full h-12 bg-neutral-800 border border-white/5 px-4 rounded-xl text-base font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500 transition-colors text-neutral-100" onChange={e => setPerfil({ ...perfil, lesoes: e.target.value })} />
                        </div>

                        <button type="submit" className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl uppercase tracking-wide font-semibold text-sm shadow-lg shadow-emerald-500/20 mt-6 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400 flex justify-center items-center gap-2">
                            <span>⚡</span> Gerar Diagnóstico com IA
                        </button>
                    </form>
                </div>
            </div>
        );
    }



    // ✅ NOVO ONBOARDING GAMIFICADO COM O QUIZ
    const renderOnboarding = ({
        quizStep, setQuizStep, perfil, setPerfil, alimentosFavoritos,
        toggleAlimento, avançarQuiz, finalizarQuiz,
    }) => (
        <div className="fixed inset-0 bg-neutral-950 flex flex-col items-center justify-center-safe p-4 md:p-8 text-neutral-200 z-50 overflow-y-auto font-sans">
            <EstilosPremium />
            <div className="entrada-card w-full max-w-md bg-neutral-900 border border-white/5 p-6 md:p-8 rounded-3xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] my-auto relative">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-sm font-bold uppercase tracking-tight text-emerald-400">
                        {quizStep === 1 && "1. Seu Objetivo"}
                        {quizStep === 2 && "2. Sua Rotina"}
                        {quizStep === 3 && "3. Suas Preferências"}
                        {quizStep === 4 && "4. Perfil Físico"}
                    </h2>
                    <span className="text-xs font-medium tabular-nums text-neutral-400 bg-neutral-800 px-2.5 py-1 rounded-lg border border-white/5">Passo {quizStep} de 4</span>
                </div>
                <div className="w-full bg-neutral-800 h-2 rounded-full mb-8 overflow-hidden">
                    <div className="bg-emerald-500 h-full transition-all duration-500 ease-out shadow-[0_0_12px_rgba(16,185,129,0.6)]" style={{ width: `${(quizStep / 4) * 100}%` }}></div>
                </div>

                {/* key={quizStep} reinicia a animação a cada troca de passo */}
                <div key={quizStep} className="entrada-passo">
                    {quizStep === 1 && (
                        <div className="space-y-4">
                            <p className="text-sm text-neutral-200 font-semibold leading-relaxed text-center mb-6">O que você quer que a nossa Inteligência Artificial construa para você hoje?</p>
                            <div className="grid grid-cols-1 gap-3">
                                {[
                                    { id: "Emagrecimento", icone: "🔥", desc: "Queima de Gordura Intensa" },
                                    { id: "Hipertrofia", icone: "💪", desc: "Ganho de Massa Magra" },
                                    { id: "Performance", icone: "⚡", desc: "Condicionamento e Saúde" }
                                ].map(obj => (
                                    <Reativo as="button" key={obj.id} type="button" onClick={() => setPerfil({ ...perfil, meta: obj.id })}
                                        className={`w-full p-4 rounded-xl flex items-center gap-4 border active:scale-[0.98] ${perfil.meta === obj.id ? 'bg-emerald-500/10 border-emerald-500 shadow-sm' : 'bg-neutral-800/60 border-white/5 hover:border-neutral-600'}`}>
                                        <span className="text-3xl opacity-90">{obj.icone}</span>
                                        <div className="text-left">
                                            <p className={`font-bold uppercase text-sm ${perfil.meta === obj.id ? 'text-emerald-400' : 'text-neutral-100'}`}>{obj.id}</p>
                                            <p className="text-[10px] font-medium text-neutral-400 mt-0.5">{obj.desc}</p>
                                        </div>
                                    </Reativo>
                                ))}
                            </div>
                            <Reativo as="button" type="button" onClick={avançarQuiz} className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl uppercase tracking-wide font-semibold text-sm mt-6 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400">Próximo Passo →</Reativo>
                        </div>
                    )}

                    {quizStep === 2 && (
                        <div className="space-y-8">
                            <div className="bg-neutral-800/60 p-5 rounded-2xl border border-white/5">
                                <p className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4 text-center">Qual o seu nível de experiência?</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {["Iniciante", "Intermediário", "Avançado"].map(niv => (
                                        <Reativo as="button" key={niv} type="button" onClick={() => setPerfil({ ...perfil, nivel: niv })}
                                            className={`h-12 px-1 rounded-xl text-[10px] sm:text-xs font-bold uppercase border active:scale-95 ${perfil.nivel === niv ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm' : 'bg-neutral-900 border-white/5 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-50'}`}>
                                            {niv}
                                        </Reativo>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-neutral-800/60 p-5 rounded-2xl border border-white/5">
                                <p className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4 text-center">Quantos dias na semana quer treinar?</p>
                                <div className="grid grid-cols-4 gap-2">
                                    {["3", "4", "5", "6"].map(dias => (
                                        <Reativo as="button" glow="blue" key={dias} type="button" onClick={() => setPerfil({ ...perfil, diasTreino: dias })}
                                            className={`h-12 rounded-xl text-lg font-bold tabular-nums border active:scale-95 ${perfil.diasTreino === dias ? 'bg-blue-600 border-blue-500 text-white shadow-sm' : 'bg-neutral-900 border-white/5 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-50'}`}>
                                            {dias}
                                        </Reativo>
                                    ))}
                                </div>
                            </div>
                            {/* ✅ NOVO: horário do treino (a IA monta pré e pós-treino em volta dele) */}
                            <div className="bg-neutral-800/60 p-5 rounded-2xl border border-white/5">
                                <p className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4 text-center">Que horas você costuma treinar?</p>
                                <input type="time" className={`${inputBase} font-bold text-center text-lg [color-scheme:dark]`} value={perfil.horarioTreino || ""} onChange={(e) => setPerfil({ ...perfil, horarioTreino: e.target.value })} />
                                <p className="text-[10px] text-neutral-500 mt-2 text-center">Opcional, mas deixa sua dieta muito mais certeira.</p>
                            </div>
                            {/* ✅ NOVO: expediente (refeições em volta do trabalho) */}
                            <div className="bg-neutral-800/60 p-5 rounded-2xl border border-white/5">
                                <p className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4 text-center">Que horas você trabalha?</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="min-w-0 text-[11px] text-neutral-500 text-center">Entrada
                                        <input type="time" className={`${inputBase} mt-1 min-w-0 font-bold text-center text-lg [color-scheme:dark]`} value={perfil.trabalhoInicio || ""} onChange={(e) => setPerfil({ ...perfil, trabalhoInicio: e.target.value })} />
                                    </label>
                                    <label className="min-w-0 text-[11px] text-neutral-500 text-center">Saída
                                        <input type="time" className={`${inputBase} mt-1 min-w-0 font-bold text-center text-lg [color-scheme:dark]`} value={perfil.trabalhoFim || ""} onChange={(e) => setPerfil({ ...perfil, trabalhoFim: e.target.value })} />
                                    </label>
                                </div>
                                <p className="text-[10px] text-neutral-500 mt-2 text-center">Opcional. Se não trabalha fora, deixe em branco.</p>
                            </div>
                            {/* ✅ NOVO: rotina do dia (gasto calórico mais real) */}
                            <div className="bg-neutral-800/60 p-5 rounded-2xl border border-white/5">
                                <label htmlFor="quiz-rotina" className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-4 text-center">Como é o seu dia fora do treino?</label>
                                <select id="quiz-rotina" className={`${inputBase} cursor-pointer`} value={perfil.rotinaDia || ""} onChange={(e) => setPerfil({ ...perfil, rotinaDia: e.target.value })}>
                                    <option value="">Não informado</option>
                                    {ROTINAS_DO_DIA.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
                                </select>
                                <p className="text-[10px] text-neutral-500 mt-2 text-center">Ajuda a acertar quantas calorias você gasta por dia.</p>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button type="button" onClick={() => setQuizStep(1)} className="w-1/3 h-12 bg-neutral-800 border border-white/5 text-neutral-300 rounded-xl font-semibold text-sm transition-all duration-300 hover:bg-neutral-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Voltar</button>
                                <Reativo as="button" type="button" onClick={avançarQuiz} className="w-2/3 h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl uppercase tracking-wide font-semibold text-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400">Continuar →</Reativo>
                            </div>
                        </div>
                    )}

                    {quizStep === 3 && (
                        <div className="space-y-6">
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl mb-4">
                                <div className="flex justify-between items-center mb-1">
                                    <p className="text-xs text-neutral-200 font-medium leading-relaxed pr-3">Selecione até 5 alimentos que você <span className="text-emerald-400 font-bold uppercase tracking-wide">não quer que falte</span> na sua dieta.</p>
                                    <div className={`flex flex-col items-center justify-center bg-neutral-900 border text-emerald-400 w-10 h-10 rounded-full font-bold text-xs shadow-sm flex-shrink-0 transition-all duration-300 ${alimentosFavoritos.length === 5 ? 'border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.5)] scale-110' : 'border-emerald-500/40'}`}>
                                        {alimentosFavoritos.length}/5
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar pb-2">
                                {[
                                    { nome: "Pão c/ Ovo", emoji: "🍳" }, { nome: "Frango", emoji: "🍗" },
                                    { nome: "Arroz", emoji: "🍚" }, { nome: "Carne", emoji: "🥩" },
                                    { nome: "Batata Doce", emoji: "🍠" }, { nome: "Mandioca", emoji: "🥔" },
                                    { nome: "Iogurte", emoji: "🥛" }, { nome: "Frutas", emoji: "🍎" },
                                    { nome: "Tapioca", emoji: "🌮" }, { nome: "Cuscuz", emoji: "🌽" },
                                    { nome: "Macarrão", emoji: "🍝" }, { nome: "Café", emoji: "☕" }
                                ].map(ali => {
                                    const selecionado = alimentosFavoritos.includes(ali.nome);
                                    return (
                                        <Reativo as="button" glow="orange" key={ali.nome} type="button" onClick={() => toggleAlimento(ali.nome)}
                                            className={`flex flex-col items-center justify-center p-3 rounded-xl border active:scale-95 ${selecionado ? 'bg-orange-500/20 border-orange-500 shadow-sm scale-[1.02]' : 'bg-neutral-800/60 border-white/5 hover:border-neutral-600 hover:bg-neutral-800'}`}>
                                            <span className="text-3xl mb-1.5 opacity-90">{ali.emoji}</span>
                                            <span className={`text-[10px] font-bold uppercase text-center tracking-tight leading-tight ${selecionado ? 'text-orange-400' : 'text-neutral-400'}`}>{ali.nome}</span>
                                        </Reativo>
                                    );
                                })}
                            </div>
                            <div className="flex gap-3 mt-6 pt-4 border-t border-white/5">
                                <button type="button" onClick={() => setQuizStep(2)} className="w-1/3 h-12 bg-neutral-800 border border-white/5 text-neutral-300 rounded-xl font-semibold text-sm transition-all duration-300 hover:bg-neutral-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Voltar</button>
                                <Reativo as="button" type="button" onClick={avançarQuiz} className="w-2/3 h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl uppercase tracking-wide font-semibold text-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400">Quase lá! →</Reativo>
                            </div>
                        </div>
                    )}

                    {quizStep === 4 && (
                        <form onSubmit={finalizarQuiz} className="space-y-4">
                            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl text-center mb-5 shadow-inner">
                                <span className="text-2xl mb-1.5 block opacity-90">🧠</span>
                                <p className="text-xs font-medium text-neutral-300">Para a Inteligência Artificial calcular seus macronutrientes e calorias diárias, insira dados exatos.</p>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Como devemos te chamar?</label>
                                <input required type="text" placeholder="Seu nome" className={`${inputBase} font-semibold`} value={perfil.nome} onChange={(e) => setPerfil({ ...perfil, nome: e.target.value })} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Gênero Biológico</label>
                                    <select required className={`${inputBase} font-medium cursor-pointer`} value={perfil.genero} onChange={(e) => setPerfil({ ...perfil, genero: e.target.value })}>
                                        <option value="Masculino">Masculino</option><option value="Feminino">Feminino</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Sua Idade</label>
                                    <input required type="number" placeholder="Anos" className={`${inputBase} font-semibold text-center`} value={perfil.idade} onChange={(e) => setPerfil({ ...perfil, idade: e.target.value })} />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Peso (kg)</label>
                                    <input required type="text" inputMode="decimal" placeholder="Ex: 75.5" className={`${inputBase} font-semibold text-center`} value={perfil.peso} onChange={(e) => setPerfil({ ...perfil, peso: e.target.value })} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Altura</label>
                                    <input required type="text" inputMode="decimal" placeholder="1,60 ou 160" className={`${inputBase} font-semibold text-center`} value={perfil.altura} onChange={(e) => setPerfil({ ...perfil, altura: e.target.value })} />
                                </div>
                            </div>
                            <DicaAltura altura={perfil.altura} />

                            <div className="space-y-1 pt-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Restrições Alimentares? (Opcional)</label>
                                <input type="text" placeholder="Ex: Vegano, Sem Lactose..." className={`${inputBase} font-medium`} value={perfil.restricoes} onChange={(e) => setPerfil({ ...perfil, restricoes: e.target.value })} />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400 ml-1">Lesões ou Dores? (Opcional)</label>
                                <input type="text" placeholder="Ex: Dor no joelho direito, lombar..." className={`${inputBase} font-medium`} value={perfil.lesoes} onChange={(e) => setPerfil({ ...perfil, lesoes: e.target.value })} />
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-white/5 mt-2">
                                <button type="button" onClick={() => setQuizStep(3)} className="w-1/3 h-12 bg-neutral-800 border border-white/5 text-neutral-300 rounded-xl font-semibold text-sm transition-all duration-300 hover:bg-neutral-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-neutral-500">Voltar</button>
                                <Reativo as="button" type="submit" className="w-2/3 h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl uppercase tracking-wide font-semibold text-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-900 focus-visible:ring-emerald-400 flex items-center justify-center gap-1.5">
                                    <span className="text-base">⚡</span> Finalizar
                                </Reativo>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );

    const renderHome = ({
        abaAtiva, setAbaAtiva, perfil, isVip, vipExpiraEm, setBloqueado, handleSair,
        usuario, API_URL, atualizarStatusVIP, modalidadeAberta, setModalidadeAberta,
        treinoIAPescado, setTreinoIAPescado, bloqueado,
    }) => (
        <div className="fixed inset-0 bg-[#07080b] text-neutral-200 flex flex-col overflow-hidden font-sans z-30">
            <EstilosPremium />


            {abaAtiva === "home" && (
                <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6 md:p-6 flex flex-col items-center custom-scrollbar">
                    {/* CABEÇALHO: saudação + plano + sair (mesmas ações de antes) */}
                    <header style={{ '--i': 0 }} className="entrada w-full max-w-2xl flex justify-between items-center gap-3 pb-4">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                                <img src="/logo192.png" alt="Ícone Treino Fit" className="w-11 h-11 rounded-2xl border border-white/10 object-cover shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
                                {isVip && <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-4 h-4 rounded-full border-2 border-[#07080b]"></div>}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm text-neutral-400 leading-tight">{saudacaoDoHorario()},</p>
                                <h2 className="text-xl font-bold text-neutral-50 tracking-tight truncate leading-tight">{perfil.nome}</h2>
                                <div className="flex items-center gap-1.5 mt-1">
                                    <span className={`w-1.5 h-1.5 rounded-full ${isVip ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
                                    <p className="text-xs font-medium text-neutral-500 truncate">
                                        <span className="hidden min-[400px]:inline">Conta </span>{isVip ? <span className="text-emerald-400">Premium Elite</span> : 'Free Tier'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <Reativo
                                as="button"
                                glow={isVip ? "emerald" : "amber"}
                                type="button"
                                onClick={() => !isVip && setBloqueado(true)}
                                className={`h-11 px-3.5 rounded-full text-xs font-semibold active:scale-95 flex items-center gap-1.5 ${isVip ? 'border border-emerald-500/30 text-emerald-400 bg-emerald-500/10' : 'border border-amber-400/40 text-amber-400 bg-amber-400/10 hover:bg-amber-400/20'}`}
                            >
                                {isVip ? <>✓ VIP<span className="hidden sm:inline"> Ativado</span></> : <>⭐<span className="hidden min-[380px]:inline"> Fazer</span> Upgrade</>}
                            </Reativo>
                            <Reativo
                                as="button"
                                glow="red"
                                type="button"
                                onClick={handleSair}
                                title="Desconectar Dispositivo"
                                aria-label="Desconectar Dispositivo"
                                className="h-11 w-11 flex items-center justify-center rounded-full border border-white/5 bg-neutral-900 text-neutral-400 hover:text-red-400 hover:border-red-500/30 active:scale-95"
                            >
                                <LogOut size={18} />
                            </Reativo>
                        </div>
                    </header>

                    {/* ⏳ AVISO DE VENCIMENTO: 7 dias antes de vencer e depois que venceu */}
                    {(() => {
                        if (!vipExpiraEm) return null;
                        const fim = new Date(vipExpiraEm);
                        if (isNaN(fim)) return null;
                        const dias = Math.ceil((fim.getTime() - Date.now()) / 86400000);
                        const data = fim.toLocaleDateString("pt-BR", { day: '2-digit', month: '2-digit' });
                        let texto = null;
                        if (isVip && dias > 0 && dias <= 7) {
                            texto = dias === 1 ? `Seu plano Premium vence amanhã (${data}).` : `Seu plano Premium vence em ${dias} dias (${data}).`;
                        } else if (!isVip && dias <= 0) {
                            texto = `Seu plano Premium venceu em ${data}.`;
                        }
                        if (!texto) return null;
                        return (
                            <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
                                <p className="text-sm font-semibold text-amber-300">
                                    ⏳ {texto} <span className="font-medium text-amber-200/80">{isVip ? "Renove agora: os dias novos são somados aos que faltam." : "Renove para liberar a IA, o cardápio e o treino de novo."}</span>
                                </p>
                                <button type="button" onClick={() => setBloqueado(true)} className="h-11 shrink-0 rounded-xl bg-amber-400 px-4 text-xs font-bold uppercase tracking-wide text-neutral-950 active:scale-95 hover:bg-amber-300 transition-colors">
                                    Renovar
                                </button>
                            </div>
                        );
                    })()}

                    {/* SUA SEMANA: tira com os 7 dias, bolinha onde tem treino e hoje em destaque */}
                    {(() => {
                        const plano = Array.isArray(treinoIAPescado) ? treinoIAPescado : [];
                        const ordem = [1, 2, 3, 4, 5, 6, 0]; // segunda a domingo
                        const nomes = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
                        const idxHoje = new Date().getDay();
                        const temTreino = (i) => plano.some(t => String(t.dia || "").toLowerCase().includes(nomes[i].toLowerCase()) && t.exercicios?.length);
                        const total = ordem.filter(temTreino).length;
                        return (
                            <section style={{ '--i': 1 }} aria-label="Sua semana" className="entrada w-full max-w-2xl mb-4">
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <p className="text-sm font-semibold text-neutral-200">Sua semana</p>
                                    <p className="text-xs text-neutral-500 tabular-nums">{total > 0 ? `${total} ${total === 1 ? "dia" : "dias"} de treino` : "Sem treino montado"}</p>
                                </div>
                                <div className="grid grid-cols-7 gap-1.5">
                                    {ordem.map(i => {
                                        const hoje = i === idxHoje;
                                        const treina = temTreino(i);
                                        return (
                                            <div key={i} className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-colors ${hoje ? 'bg-emerald-500 border-emerald-400 text-neutral-950 shadow-[0_6px_18px_rgba(16,185,129,0.3)]' : 'bg-neutral-900 border-white/5 text-neutral-400'}`}>
                                                <span className={`text-[11px] font-semibold ${hoje ? '' : 'text-neutral-400'}`}>{nomes[i].slice(0, 3)}</span>
                                                <span className={`w-1.5 h-1.5 rounded-full ${treina ? (hoje ? 'bg-neutral-950' : 'bg-emerald-400') : (hoje ? 'bg-neutral-950/25' : 'bg-neutral-700')}`}></span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        );
                    })()}

                    <main className="w-full max-w-2xl flex flex-col gap-4">

                    {/* TREINO DE HOJE (ação principal, lê o dia da semana e o plano salvo) */}
                    {(() => {
                        const nomesDias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
                        const idxHoje = new Date().getDay();
                        const hoje = nomesDias[idxHoje];
                        const plano = Array.isArray(treinoIAPescado) ? treinoIAPescado : [];
                        const doDia = (dia) => plano.find(t => String(t.dia || "").toLowerCase().includes(dia.toLowerCase()));
                        const rotinaHoje = doDia(hoje);
                        const qtdHoje = rotinaHoje?.exercicios?.length || 0;
                        let proximo = null;
                        if (plano.length > 0 && qtdHoje === 0) {
                            for (let i = 1; i <= 7; i++) {
                                const nome = nomesDias[(idxHoje + i) % 7];
                                const r = doDia(nome);
                                if (r?.exercicios?.length) { proximo = { nome, foco: r.foco, qtd: r.exercicios.length, exs: r.exercicios, quando: i === 1 ? "amanhã" : nome }; break; }
                            }
                        }
                        const resumoExercicios = (lista = []) => {
                            const nomes = lista.map(e => e?.nome).filter(Boolean);
                            if (nomes.length === 0) return "";
                            return nomes.slice(0, 3).map(nomeExercicio).join(" · ") + (nomes.length > 3 ? ` +${nomes.length - 3}` : "");
                        };
                        const listaExercicios = qtdHoje > 0 ? resumoExercicios(rotinaHoje?.exercicios) : (proximo ? resumoExercicios(proximo.exs) : "");
                        const abrirTreino = () => {
                            setAbaAtiva("treino");
                            if (plano.length > 0) { isVip ? setModalidadeAberta('ia') : setBloqueado(true); }
                        };
                        const rotulo = plano.length === 0 ? "Seu treino" : qtdHoje > 0 ? `Treino de hoje · ${hoje}` : `Hoje é descanso · ${hoje}`;
                        const titulo = plano.length === 0 ? "Monte seu treino com a IA" : qtdHoje > 0 ? (rotinaHoje?.foco || "Treino do dia") : (proximo ? `Próximo: ${proximo.quando}` : "Recupere-se bem");
                        const subtitulo = plano.length === 0 ? "Treino com IA e fichas ABC" : qtdHoje > 0 ? `${qtdHoje} exercícios · toque para começar` : (proximo ? `${proximo.foco || "Treino"} · ${proximo.qtd} exercícios` : "Nenhum treino marcado nos próximos dias");
                        // ✅ Visual novo: chips com os primeiros exercícios e rodapé com a ação.
                        // O texto resumido (listaExercicios) continua disponível no title do botão.
                        const exerciciosDoCard = qtdHoje > 0 ? (rotinaHoje?.exercicios || []) : (proximo ? proximo.exs : []);
                        const nomesChips = exerciciosDoCard.map(e => e?.nome).filter(Boolean);
                        const chipsExercicios = (claro) => nomesChips.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                                {nomesChips.slice(0, 3).map((nome, i) => (
                                    <span key={i} className={`max-w-full truncate text-xs font-semibold px-2.5 py-1 rounded-lg ${claro ? "bg-neutral-950/15 text-neutral-950" : "bg-neutral-800 text-neutral-300 border border-white/5"}`}>{nomeExercicio(nome)}</span>
                                ))}
                                {nomesChips.length > 3 && (
                                    <span className={`text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums ${claro ? "bg-neutral-950/25 text-neutral-950" : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"}`}>+{nomesChips.length - 3}</span>
                                )}
                            </div>
                        );
                        const emDescanso = plano.length > 0 && qtdHoje === 0;

                        // DIA DE DESCANSO: hoje fica discreto em cima e o próximo treino ganha destaque
                        if (emDescanso) {
                            return (
                                <Reativo
                                    as="button"
                                    type="button"
                                    style={{ '--i': 1 }}
                                    onClick={abrirTreino}
                                    title={listaExercicios || undefined}
                                    className="entrada group w-full text-left overflow-hidden bg-neutral-900 border border-emerald-500/25 hover:border-emerald-500/50 p-4 sm:p-5 rounded-3xl shadow-[0_10px_30px_rgba(16,185,129,0.12)] active:scale-[0.98]"
                                >
                                    <div className="absolute -top-20 -right-16 w-56 h-56 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none"></div>

                                    {/* Hoje */}
                                    <div className="relative flex items-center gap-3">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="shrink-0 w-8 h-8 rounded-xl bg-neutral-800 border border-white/5 flex items-center justify-center text-emerald-300">
                                                <Moon size={16} />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400 truncate">{rotulo}{!isVip && <span className="ml-2 normal-case tracking-normal text-amber-400">🔒 Premium</span>}</p>
                                                <p className="text-xs text-neutral-500 truncate">{proximo ? "Dia de recuperação muscular" : subtitulo}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {proximo ? (
                                        /* Próximo treino */
                                        <div className="relative mt-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-neutral-950 p-4 shadow-[0_8px_24px_rgba(16,185,129,0.25)]">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide opacity-75">
                                                        <CalendarDays size={14} className="shrink-0" />
                                                        <span className="truncate">{titulo}{proximo.quando === "amanhã" ? ` · ${proximo.nome}` : ""}</span>
                                                    </p>
                                                    <p className="text-2xl font-bold tracking-tight leading-tight truncate mt-1">{proximo.foco || "Treino"}</p>
                                                </div>
                                                <div className="shrink-0 w-12 h-12 rounded-xl bg-neutral-950/15 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                                                    <Dumbbell size={24} />
                                                </div>
                                            </div>
                                            {chipsExercicios(true)}
                                            <div className="mt-4 pt-3 border-t border-neutral-950/15 flex items-center justify-between gap-3 text-sm font-semibold">
                                                <span className="flex items-center gap-1.5 tabular-nums"><ListChecks size={16} /> {proximo.qtd} exercícios</span>
                                                <span className="flex items-center gap-0.5">Ver treino <ChevronRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" /></span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="relative mt-4 rounded-2xl bg-neutral-800/60 border border-white/5 p-4 flex items-center justify-between gap-3">
                                            <p className="text-lg font-bold text-neutral-50 truncate">{titulo}</p>
                                            <ChevronRight size={18} className="shrink-0 text-neutral-400" />
                                        </div>
                                    )}
                                </Reativo>
                            );
                        }

                        // TREINO DE HOJE ou AINDA SEM TREINO: card verde de ação
                        return (
                            <Reativo
                                as="button"
                                type="button"
                                style={{ '--i': 1 }}
                                onClick={abrirTreino}
                                title={listaExercicios || undefined}
                                className="entrada group w-full text-left overflow-hidden bg-gradient-to-br from-emerald-500 to-emerald-600 text-neutral-950 p-5 rounded-3xl shadow-[0_10px_30px_rgba(16,185,129,0.25)] active:scale-[0.98]"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-1">{rotulo}</p>
                                    {!isVip && <span className="inline-flex items-center gap-1 mb-1.5 text-[11px] font-semibold bg-neutral-950/20 text-neutral-950 px-2 py-0.5 rounded-full">🔒 Treino com IA é do plano Premium</span>}
                                        <p className="text-2xl font-bold tracking-tight leading-tight line-clamp-2">{titulo}</p>
                                        <p className="text-sm font-medium opacity-80 mt-1">{subtitulo}</p>
                                    </div>
                                    <div className="shrink-0 w-14 h-14 rounded-2xl bg-neutral-950/15 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                                        <Dumbbell size={28} />
                                    </div>
                                </div>
                                {chipsExercicios(true)}
                            </Reativo>
                        );
                    })()}

                    {/* 💧 LEMBRETE DE ÁGUA (plano pago; no Free aparece bloqueado com convite ao upgrade) */}
                    <CartaoAguaUsuario whatsapp={usuario} isVip={isVip} aoPedirUpgrade={() => setBloqueado(true)} aoPerderPlano={atualizarStatusVIP} />

                    {/* RADAR DA IA (compacto) */}
                    <Reativo style={{ '--i': 2 }} className="entrada cartao-app border border-emerald-500/20 hover:border-emerald-500/40 p-5 rounded-3xl overflow-hidden">
                        <div className="absolute -top-16 -right-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
                        <RadarIA perfil={perfil} whatsapp={usuario} isVip={isVip} aoPedirUpgrade={() => setBloqueado(true)} aoPerderPlano={atualizarStatusVIP} />
                        <Reativo
                            as="button"
                            type="button"
                            onClick={() => { setPerguntaInicialChat(""); setAbaAtiva("chat"); }}
                            className="relative w-full h-12 bg-neutral-800/80 hover:bg-neutral-700 border border-white/5 rounded-2xl text-neutral-50 text-sm font-semibold flex items-center justify-between px-4 active:scale-[0.98]"
                        >
                            <span className="flex items-center gap-2.5">
                                <MessageCircle size={18} className="text-emerald-400" />
                                Chat & Consultoria
                            </span>
                            <ChevronRight size={18} className="text-neutral-400" />
                        </Reativo>
                    </Reativo>

                        {/* PAINEL BIOMÉTRICO E CALÓRICO UNIFICADO */}
                        <Reativo style={{ '--i': 3 }} className="entrada cartao-app border border-white/5 p-5 rounded-3xl overflow-hidden">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 shrink-0 rounded-2xl bg-neutral-800 border border-white/5 flex items-center justify-center text-neutral-300">
                                    <Scale size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-base font-semibold text-neutral-50 leading-tight">Painel Biométrico</p>
                                    <p className="text-xs text-neutral-400 mt-0.5">Calorias, medidas e IMC</p>
                                </div>
                            </div>

                            {/* Calorias: basal x meta, lado a lado num só bloco */}
                            <div className="grid grid-cols-2 rounded-2xl border border-white/5 bg-neutral-950/40 overflow-hidden">
                                <div className="p-4">
                                    <div className="flex items-center gap-1.5 text-neutral-400 mb-1.5">
                                        <Flame size={14} className="text-orange-400" />
                                        <span className="text-xs font-medium">Queima Metabólica</span>
                                    </div>
                                    <span className="block text-3xl font-bold text-neutral-50 tabular-nums tracking-tight">{perfil.tmb}</span>
                                    <span className="text-xs text-neutral-500">Kcal / Basal (TMB)</span>
                                </div>
                                <div className="p-4 border-l border-white/5 bg-emerald-500/[0.07]">
                                    <div className="flex items-center gap-1.5 text-emerald-400 mb-1.5">
                                        <Target size={14} />
                                        <span className="text-xs font-medium">Meta Alvo IA</span>
                                    </div>
                                    <span className="block text-3xl font-bold text-emerald-400 tabular-nums tracking-tight">{calcularMetaCalorica(perfil)}</span>
                                    <span className="text-xs text-neutral-500">Kcal / Dia · {perfil.meta || 'Emagrecimento'}</span>
                                </div>
                            </div>

                            <AvisoAjuste ajuste={perfil.ajusteObjetivo} className="mt-2" />

                            {/* Medidas em pílulas compactas */}
                            <div className="grid grid-cols-2 gap-2 mt-2">
                                <div className="flex items-center justify-between rounded-2xl bg-neutral-800/50 border border-white/5 px-4 h-12">
                                    <span className="flex items-center gap-2 text-xs font-medium text-neutral-400"><Scale size={14} /> Peso</span>
                                    <span className="text-base font-bold text-neutral-50 tabular-nums">{perfil.peso} <span className="text-xs text-neutral-400 font-medium">kg</span></span>
                                </div>
                                <div className="flex items-center justify-between rounded-2xl bg-neutral-800/50 border border-white/5 px-4 h-12">
                                    <span className="flex items-center gap-2 text-xs font-medium text-neutral-400"><Ruler size={14} /> Altura</span>
                                    <span className="text-base font-bold text-neutral-50 tabular-nums">{perfil.altura} <span className="text-xs text-neutral-400 font-medium">m</span></span>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-white/5">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold text-neutral-200">IMC</span>
                                    <span className="text-lg font-bold text-neutral-50 tabular-nums">{perfil.imc}</span>
                                </div>
                                <BarraIMC imc={perfil.imc} altura={perfil.altura} />
                            </div>
                        </Reativo>

                        {/* BANNER MERCADO SAUDÁVEL */}
                        <Reativo style={{ '--i': 4 }} className="entrada cartao-app bg-gradient-to-br from-emerald-900/30 to-neutral-900 border border-emerald-500/20 hover:border-emerald-500/40 p-4 rounded-3xl overflow-hidden group">
                            <div className="absolute -right-6 -bottom-10 opacity-[0.07] text-emerald-400 transition-transform duration-700 ease-out group-hover:scale-110 group-hover:-rotate-6 pointer-events-none">
                                <ShoppingBasket size={140} />
                            </div>
                            <div className="relative flex items-start gap-3">
                                <div className="w-12 h-12 shrink-0 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                    <ShoppingBasket size={22} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400">
                                        Parceiro Oficial
                                    </p>
                                    <h3 className="text-base font-bold text-neutral-50 leading-tight">HortiLife Delivery</h3>
                                    <p className="text-sm text-neutral-400 leading-relaxed mt-1">A IA montou sua dieta? Peça os ingredientes exatos agora mesmo e receba sem sair do foco.</p>
                                </div>
                            </div>
                            <Reativo
                                as="a"
                                href="https://hortilife-praticidade.kyte.site/pt-BR"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative mt-4 h-12 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold px-6 rounded-2xl text-sm shadow-[0_6px_20px_rgba(16,185,129,0.25)] active:scale-[0.98] w-full"
                            >
                                Fazer Pedido <ChevronRight size={16} />
                            </Reativo>
                        </Reativo>

                    </main>
                </div>
            )}


            {/* ABAS E MODAIS (lógica mantida) */}
            {abaAtiva === "chat" && (
                <div className="entrada-passo flex-1 flex flex-col overflow-hidden bg-[#07080b]">
                    <header className="px-4 py-3 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0b0c10]/95 backdrop-blur-xl z-20">
                        <div className="flex items-center gap-3 min-w-0">
                            <button type="button" onClick={() => { setAbaAtiva("home"); atualizarStatusVIP(); }} aria-label="Voltar ao Início" className="h-11 w-11 shrink-0 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/40 flex items-center justify-center bg-neutral-900 rounded-full border border-white/5 transition-all duration-300 active:scale-95">
                                <span aria-hidden="true">←</span><span className="sr-only">Voltar ao Início</span>
                            </button>
                            <div className="min-w-0">
                                <p className="text-base font-semibold text-neutral-50 leading-tight truncate">Chat & Consultoria</p>
                                <p className="text-xs text-neutral-400 truncate">Treino e nutrição com a IA</p>
                            </div>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 hidden sm:block">
                            Módulo Nutrição IA
                        </span>
                    </header>
                    <ChatReceitas whatsapp={usuario} isVip={isVip} aoPedirUpgrade={() => setBloqueado(true)} perfil={perfil} setTreinoIAPescado={setTreinoIAPescado} aoAtualizarPerfil={atualizarStatusVIP} perguntaInicial={perguntaInicialChat} />
                </div>
            )}

            {abaAtiva === "treino" && (
                <div className="entrada-passo flex-1 flex flex-col bg-[#07080b] p-4 md:p-8 overflow-y-auto custom-scrollbar">
                    <header className="w-full max-w-5xl mx-auto flex items-center gap-3 pb-5 mb-2">
                        <button type="button" onClick={() => { setAbaAtiva("home"); atualizarStatusVIP(); }} aria-label="Retornar" className="h-11 w-11 shrink-0 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/40 flex items-center justify-center bg-neutral-900 rounded-full border border-white/5 transition-all duration-300 active:scale-95">
                            <span aria-hidden="true">←</span><span className="sr-only">Retornar</span>
                        </button>
                        <div className="min-w-0">
                            <span className="block text-xl font-bold text-neutral-50 tracking-tight">Planilhas de Treino</span>
                            <span className="block text-xs text-neutral-500">Escolha como quer treinar hoje</span>
                        </div>
                    </header>

                    <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mx-auto">
                        <Reativo as="button" style={{ '--i': 0 }} type="button" onClick={() => isVip ? setModalidadeAberta('ia') : setBloqueado(true)} className="entrada cartao-app border border-emerald-500/20 hover:border-emerald-500/50 p-5 rounded-3xl flex items-center gap-4 text-left group active:scale-[0.98] overflow-hidden">
                            <div className="absolute -top-16 -right-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
                            <span className="relative shrink-0 w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-4xl transition-transform duration-300 group-hover:scale-110">🤖</span>
                            <div className="relative min-w-0 flex-1">
                                <p className="font-bold text-lg leading-tight text-neutral-50 transition-colors duration-300 group-hover:text-emerald-400">Treino com Inteligência Artificial</p>
                                <p className="text-xs font-medium text-neutral-400 mt-1 leading-relaxed">Seu personal virtual monta o treino exato para a sua biometria e ajusta a carga ideal em tempo real.</p>
                                <p className={`mt-2.5 text-[11px] font-semibold px-2.5 py-1 rounded-full inline-block border ${!isVip ? 'bg-neutral-900 text-neutral-400 border-white/10' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'}`}>
                                    {!isVip ? "🔒 Acesso Bloqueado" : "⚡ Acesso Elite Liberado"}
                                </p>
                            </div>
                            <ChevronRight size={20} className="relative shrink-0 text-neutral-500 group-hover:text-emerald-400 transition-colors" />
                        </Reativo>

                        <Reativo as="button" glow="blue" style={{ '--i': 1 }} type="button" onClick={() => setModalidadeAberta('academia')} className="entrada cartao-app border border-blue-500/20 hover:border-blue-500/50 p-5 rounded-3xl flex items-center gap-4 text-left group active:scale-[0.98] overflow-hidden">
                            <div className="absolute -top-16 -right-16 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
                            <span className="relative shrink-0 w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-4xl transition-transform duration-300 group-hover:scale-110">🏋️‍♂️</span>
                            <div className="relative min-w-0 flex-1">
                                <p className="font-bold text-lg leading-tight text-neutral-50 transition-colors duration-300 group-hover:text-blue-400">Metodologia Tradicional (ABC)</p>
                                <p className="text-xs font-medium text-neutral-400 mt-1 leading-relaxed">Biblioteca clássica com separação padrão de grupamentos musculares para a rotina de academia.</p>
                                <p className="mt-2.5 text-[11px] text-blue-400 font-semibold bg-blue-500/10 px-2.5 py-1 rounded-full inline-block border border-blue-500/30">
                                    🔓 Acesso Livre
                                </p>
                            </div>
                            <ChevronRight size={20} className="relative shrink-0 text-neutral-500 group-hover:text-blue-400 transition-colors" />
                        </Reativo>
                    </div>

                    {modalidadeAberta && <ListaExercicios modalidade={modalidadeAberta} whatsapp={usuario} API_URL={API_URL} perfil={perfil} treinoIA={treinoIAPescado} aoFechar={() => { setModalidadeAberta(null); atualizarStatusVIP(); }} aoReavaliar={atualizarStatusVIP}
                        aoAbrirChat={(pergunta) => { setModalidadeAberta(null); setPerguntaInicialChat(pergunta); setAbaAtiva("chat"); }} />}
                </div>
            )}

            {/* 📱 BARRA DE NAVEGAÇÃO INFERIOR (atalhos para as abas que já existiam).
                No chat ela some para não disputar espaço com o campo de digitar. */}
            {abaAtiva !== "chat" && (
                <nav aria-label="Navegação principal" className="shrink-0 z-20 border-t border-white/[0.06] bg-[#0b0c10]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
                    <div className="w-full max-w-2xl mx-auto grid grid-cols-3 px-2">
                        {[
                            { id: "home", rotulo: "Início", Icone: House, ir: () => { setAbaAtiva("home"); atualizarStatusVIP(); } },
                            { id: "treino", rotulo: "Treino", Icone: Dumbbell, ir: () => setAbaAtiva("treino") },
                            { id: "chat", rotulo: "Consultoria", Icone: MessageCircle, ir: () => { setPerguntaInicialChat(""); setAbaAtiva("chat"); } },
                        ].map(({ id, rotulo, Icone, ir }) => {
                            const ativa = abaAtiva === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={ir}
                                    aria-current={ativa ? "page" : undefined}
                                    className={`group h-16 flex flex-col items-center justify-center gap-1 transition-colors ${ativa ? "text-emerald-400" : "text-neutral-500 hover:text-neutral-200"}`}
                                >
                                    <span className={`h-8 w-14 rounded-full flex items-center justify-center transition-all duration-300 group-active:scale-90 ${ativa ? "bg-emerald-500/15" : "bg-transparent"}`}>
                                        {createElement(Icone, { size: 20, strokeWidth: ativa ? 2.4 : 2 })}
                                    </span>
                                    <span className="text-[11px] font-semibold leading-none">{rotulo}</span>
                                </button>
                            );
                        })}
                    </div>
                </nav>
            )}

            {bloqueado && (
                <div className="entrada-passo fixed inset-0 z-[500] bg-[#07080b]/90 backdrop-blur-xl flex flex-col items-center p-4 md:p-8 overflow-y-auto custom-scrollbar">
                    <button type="button" onClick={() => { setBloqueado(false); atualizarStatusVIP(); }} className="absolute top-6 right-6 text-neutral-500 hover:text-white hover:rotate-90 hover:border-white/30 bg-[#13141a] border border-white/10 w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black transition-all duration-300 z-[510] shadow-2xl active:scale-95">✕</button>

                    <TelaPlanos whatsappDoUsuario={usuario} />
                </div>
            )}
        </div>
    );
    if (etapa === "onboarding") {
        return renderOnboarding({
            quizStep, setQuizStep, perfil, setPerfil, alimentosFavoritos,
            toggleAlimento, avançarQuiz, finalizarQuiz,
        });
    }

    if (etapa === "home") {
        return renderHome({
            abaAtiva, setAbaAtiva, perfil, isVip, vipExpiraEm, setBloqueado, handleSair,
            usuario, API_URL, atualizarStatusVIP, modalidadeAberta, setModalidadeAberta,
            treinoIAPescado, setTreinoIAPescado, bloqueado,
        });
    }

    if (etapa === "personal") {
        const hojeDataStr = new Date().toLocaleDateString("pt-BR", { day: '2-digit', month: '2-digit' });

        return (
            <div className="fixed inset-0 bg-neutral-950 text-neutral-50 flex flex-col overflow-y-auto font-sans z-40 custom-scrollbar">
                {/* CABEÇALHO FIXO DO PAINEL */}
                <header className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur-xl border-b border-white/5">
                    <div className="w-full max-w-6xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <img src="/logo192.png" alt="Ícone Treino Fit" className="w-12 h-12 rounded-xl border border-white/5 shrink-0" />
                            <div className="min-w-0">
                                <h2 className="text-lg md:text-xl font-bold tracking-tight text-neutral-50 truncate">{personalLogado?.nome}</h2>
                                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                    <span className="text-xs text-neutral-400 font-medium bg-neutral-900 border border-white/5 px-2 py-0.5 rounded-md tabular-nums">{personalLogado?.cref}</span>
                                    <span className={`text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md border ${personalLogado?.assinaturaAtiva ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' : 'bg-amber-400/10 text-amber-400 border-amber-400/30'}`}>
                                        {personalLogado?.assinaturaAtiva ? "Licença PRO Ativa" : "Modo Teste Grátis"}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button type="button" onClick={handleSair} className="h-12 px-4 bg-neutral-900 border border-white/5 rounded-xl hover:bg-neutral-800 text-xs text-neutral-300 font-semibold uppercase tracking-wide transition-colors shrink-0 active:scale-95">Encerrar Sessão</button>
                    </div>
                </header>

                <main className="w-full max-w-6xl mx-auto flex-1 px-4 md:px-8 py-6 flex flex-col gap-6 pb-12">
                    {/* RESUMO DA ASSESSORIA */}
                    <section>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400 mb-3">Resumo da Assessoria</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="p-4 bg-neutral-900 border border-white/5 rounded-2xl">
                                <p className="text-3xl font-bold text-neutral-50 tabular-nums">{alunosPersonal.length}</p>
                                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400 mt-1">Alunos</p>
                            </div>
                            <div className="p-4 bg-amber-400/10 border border-amber-400/20 rounded-2xl">
                                <p className="text-3xl font-bold text-amber-400 tabular-nums">{alunosPersonal.filter(a => a.statusTreino === "Rascunho IA").length}</p>
                                <p className="text-xs font-semibold uppercase tracking-wide text-amber-400/80 mt-1">Alertas IA</p>
                            </div>
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                                <p className="text-3xl font-bold text-red-400 tabular-nums">{alunosPersonal.filter(a => { const d = calcularDiasSemTreino(a.checkins); return d !== Infinity && d >= 5 && a.statusConta !== 'Off'; }).length}</p>
                                <p className="text-xs font-semibold uppercase tracking-wide text-red-400/80 mt-1">Em Risco</p>
                            </div>
                            <div className="p-4 bg-neutral-900 border border-white/5 rounded-2xl">
                                <p className="text-3xl font-bold text-neutral-400 tabular-nums">{alunosPersonal.filter(a => a.statusConta === "Off").length}</p>
                                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mt-1">Inativos</p>
                            </div>
                        </div>
                        {!personalLogado?.assinaturaAtiva && (
                            <div className="mt-3 bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl flex items-center justify-between gap-3">
                                <p className="text-xs text-blue-400 font-semibold uppercase tracking-wide">Modo Teste Ativo</p>
                                <p className="text-xl font-bold text-neutral-50 tabular-nums">{alunosPersonal.length} <span className="text-sm text-neutral-400 font-medium">/ 2 Alunos</span></p>
                            </div>
                        )}
                    </section>

                    {/* FILA DE REVISÃO: planos da IA esperando o personal */}
                    <FilaRevisao
                        alunos={alunosPersonal}
                        ocupadoId={revisandoPlanoId}
                        onRevisar={abrirGeradorTreino}
                        onAprovar={(aluno) => decidirPlanoIA(aluno, "aprovar")}
                        onRejeitar={(aluno) => decidirPlanoIA(aluno, "rejeitar")}
                    />

                    {/* CARTEIRA DE CLIENTES */}
                    <section className="flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <h3 className="text-xl font-bold tracking-tight text-neutral-50">Carteira de Clientes</h3>
                            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                                <button type="button" onClick={carregarAlunosAssessoria} className="h-12 bg-neutral-900 hover:bg-neutral-800 border border-white/5 text-neutral-50 text-xs font-semibold px-5 rounded-xl transition-colors uppercase tracking-wide flex-1 sm:flex-none text-center flex items-center justify-center gap-2 active:scale-95">
                                    <span>🔄</span> Atualizar
                                </button>

                                <button type="button" onClick={() => {
                                    if (!personalLogado?.assinaturaAtiva && alunosPersonal.length >= 2) {
                                        return setModalPlanosPersonal(true);
                                    }
                                    const link = `${window.location.origin}${CAMINHO_PRO}?ref=${personalLogado?._id}`;
                                    navigator.clipboard.writeText(link);
                                    alert(`🔗 Link copiado com sucesso!\n\nEnvie este link no WhatsApp do seu aluno:\n\n${link}`);
                                }} className="h-12 bg-neutral-900 hover:bg-neutral-800 border border-blue-500/30 text-blue-400 text-xs font-semibold px-5 rounded-xl transition-colors uppercase tracking-wide flex-1 sm:flex-none text-center flex items-center justify-center gap-2 active:scale-95">
                                    <span>🔗</span> Copiar Link
                                </button>

                                <button type="button" onClick={() => {
                                    if (!personalLogado?.assinaturaAtiva && alunosPersonal.length >= 2) {
                                        return setModalPlanosPersonal(true);
                                    }
                                    setModalNovoAluno(true);
                                }} className="h-12 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-5 rounded-xl transition-colors uppercase tracking-wide w-full sm:w-auto text-center shadow-[0_5px_15px_rgba(37,99,235,0.3)] flex items-center justify-center gap-2 active:scale-95">
                                    <span>+</span> Novo Aluno
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {alunosPersonal.map((aluno) => {
                                const idUnico = aluno.id || aluno._id;
                                const checkinDeHoje = aluno.checkins?.find(c => c.data === hojeDataStr);

                                const diasSemTreino = calcularDiasSemTreino(aluno.checkins);

                                let corFarol = "bg-neutral-800 text-neutral-400 border-white/5";
                                let iconeFarol = "⚪";
                                let textoFarol = "Novo";

                                if (checkinDeHoje || diasSemTreino === 0) {
                                    // 🔥 O ALUNO TREINOU HOJE!
                                    corFarol = "bg-emerald-500/15 text-emerald-400 border-emerald-500/40";
                                    iconeFarol = "✅";
                                    textoFarol = "Treinou Hoje";
                                } else if (diasSemTreino !== Infinity) {
                                    if (diasSemTreino < 3) {
                                        corFarol = "bg-blue-500/10 text-blue-400 border-blue-500/30";
                                        iconeFarol = "🟢";
                                        textoFarol = "Ativo";
                                    } else if (diasSemTreino >= 3 && diasSemTreino < 5) {
                                        corFarol = "bg-amber-400/10 text-amber-400 border-amber-400/30";
                                        iconeFarol = "🟡";
                                        textoFarol = "Atenção";
                                    } else {
                                        // 🔴 ALERTA VERMELHO: Faltou muitos dias
                                        corFarol = "bg-red-500/15 text-red-400 border-red-500/40 animate-pulse";
                                        iconeFarol = "🔴";
                                        textoFarol = `Sumiu (${diasSemTreino} dias)`;
                                    }
                                }

                                return (
                                    <div key={idUnico} className={`bg-neutral-900 border border-white/5 hover:border-blue-500/30 p-4 rounded-3xl flex flex-col gap-4 transition-colors ${aluno.statusConta === 'Off' ? 'opacity-50 grayscale-[50%]' : ''}`}>
                                        {/* TOPO: nome, contato e status da ficha */}
                                        <div className="flex justify-between items-start gap-3">
                                            <div className="min-w-0">
                                                <p className="font-bold text-neutral-50 text-lg cursor-pointer hover:text-blue-400 transition-colors inline-flex items-center gap-2 max-w-full" onClick={() => setAlunoVerFeedback(aluno)}>
                                                    <span className="truncate">{aluno.nome}</span> <span className="text-xs opacity-70 bg-neutral-800 px-1.5 py-0.5 rounded">ℹ️</span>
                                                </p>
                                                <p className="text-sm text-neutral-400 font-medium mt-0.5 tabular-nums">{aluno.whatsapp}</p>
                                            </div>
                                            <span className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold uppercase text-center border ${aluno.statusTreino === 'Rascunho IA' ? 'bg-amber-400/10 text-amber-400 border-amber-400/30' : aluno.statusTreino === 'Enviado' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-neutral-800 text-neutral-300 border-white/5'}`}>
                                                {aluno.statusTreino}
                                            </span>
                                        </div>

                                        {/* OBJETIVO E ÚLTIMO TREINO */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="bg-neutral-800/60 p-3 rounded-2xl border border-white/5">
                                                <p className="text-xs uppercase text-neutral-400 font-semibold mb-1">Objetivo</p>
                                                <p className="text-sm font-semibold text-neutral-50 truncate">{aluno.objetivo}</p>
                                            </div>
                                            <div className="bg-neutral-800/60 p-3 rounded-2xl border border-white/5 flex flex-col justify-center">
                                                <p className="text-xs uppercase text-neutral-400 font-semibold mb-1">Último Treino</p>
                                                {checkinDeHoje ? (
                                                    <button type="button" onClick={() => setAlunoVerFeedback(aluno)} className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-md animate-pulse cursor-pointer w-full">
                                                        🔥 HOJE!
                                                    </button>
                                                ) : aluno.checkins && aluno.checkins.length > 0 ? (
                                                    <button type="button" onClick={() => setAlunoVerFeedback(aluno)} className="text-sm font-semibold text-neutral-300 cursor-pointer hover:text-neutral-50 bg-neutral-900 border border-white/5 py-1 rounded-lg w-full tabular-nums">
                                                        {aluno.checkins[0].data}
                                                    </button>
                                                ) : (
                                                    <span className="text-sm text-neutral-500 font-semibold block w-full text-center">--/--</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* RETENÇÃO */}
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase border flex items-center gap-1.5 whitespace-nowrap ${corFarol}`}>
                                                {iconeFarol} {textoFarol}
                                            </span>

                                            {/* BOTÃO DO WHATSAPP QUANDO O ALUNO SOME */}
                                            {(diasSemTreino >= 3 || diasSemTreino === Infinity) && aluno.statusConta !== 'Off' && (
                                                <button
                                                    type="button"
                                                    onClick={() => enviarZapRetencao(aluno, diasSemTreino)}
                                                    className="flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fad53] text-neutral-950 h-12 px-4 rounded-xl text-xs font-semibold uppercase transition-all active:scale-95"
                                                    title="Cobrar Presença no WhatsApp"
                                                    aria-label="Cobrar Presença no WhatsApp"
                                                >
                                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.305-.885-.653-1.482-1.46-1.656-1.758-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
                                                    Cobrar Presença
                                                </button>
                                            )}
                                        </div>

                                        {/* AÇÕES */}
                                        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/5">
                                            <button type="button" onClick={() => abrirGeradorTreino(aluno)} className="col-span-2 h-12 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-colors uppercase tracking-wide shadow-[0_5px_15px_rgba(37,99,235,0.25)] flex items-center justify-center gap-2 active:scale-95">
                                                <span>{aluno.statusTreino === "Rascunho IA" ? "🤖" : "📝"}</span> {aluno.statusTreino === "Rascunho IA" ? "Revisar Plano IA" : "Editar Treino Atual"}
                                            </button>

                                            <button type="button" onClick={() => setAlunoVerAvaliacao(aluno)} className="h-12 bg-blue-500/10 text-blue-400 hover:bg-blue-600 hover:text-white border border-blue-500/30 text-xs font-semibold rounded-xl transition-colors uppercase flex items-center justify-center gap-1.5 active:scale-95">
                                                📊 Avaliação Fís.
                                            </button>

                                            <button type="button" onClick={() => {
                                                setModoEdicaoBiometria(false);
                                                // Dobras em branco a cada aluno (antes ficavam as do aluno anterior)
                                                setDobrasForm({ triceps: '', torax: '', subescapular: '', axilar: '', iliaca: '', abdominal: '', coxa: '' });
                                                setAlunoEditandoPerfil({
                                                    ...aluno,
                                                    peso: aluno.peso ?? "",
                                                    altura: aluno.altura ?? "",
                                                    idade: aluno.idade ?? "",
                                                    genero: aluno.genero ?? "Masculino",
                                                    objetivo: aluno.objetivo ?? aluno.meta ?? "Emagrecimento",
                                                    nivel: aluno.nivel ?? "Intermediário",
                                                    diasTreino: aluno.diasTreino ?? "5",
                                                    restricoes: aluno.restricoes ?? "",
                                                    lesoes: aluno.lesoes ?? "",
                                                    medidas: aluno.medidas ?? {}
                                                });
                                            }} className="h-12 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-neutral-50 border border-white/5 text-xs font-semibold rounded-xl transition-colors uppercase flex items-center justify-center gap-1.5 active:scale-95">
                                                ✏️ Dados / Perfil
                                            </button>

                                            <button type="button" onClick={() => alterStatusContaAluno(idUnico, aluno.statusConta === "Ativo" ? "Off" : "Ativo")} className={`h-12 border text-xs font-semibold rounded-xl transition-colors uppercase active:scale-95 ${aluno.statusConta === 'Ativo' ? 'border-white/5 text-neutral-400 hover:bg-neutral-800' : 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'}`}>
                                                {aluno.statusConta === "Ativo" ? "⏸️ Pausar Conta" : "▶️ Ativar Conta"}
                                            </button>

                                            <button type="button" onClick={() => deletarAluno(idUnico)} className="h-12 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 rounded-xl font-semibold text-xs uppercase transition-colors flex items-center justify-center gap-1.5 active:scale-95">
                                                ✕ Excluir Aluno
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {alunosPersonal.length === 0 && (
                            <div className="text-center py-16 bg-neutral-900 border border-dashed border-white/10 rounded-3xl">
                                <p className="text-sm font-semibold text-neutral-400 uppercase">Sua carteira de alunos está vazia.</p>
                                <p className="text-sm font-medium text-neutral-500 mt-2">Clique em "+ Novo Aluno" ou envie seu Link IA para começar.</p>
                            </div>
                        )}
                    </section>

                    {/* PARCEIRO */}
                    <div className="bg-gradient-to-r from-blue-900/20 to-neutral-900 border border-blue-500/20 rounded-3xl p-5 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="absolute -top-4 -right-4 p-4 opacity-5 text-8xl transform rotate-12 pointer-events-none">🛒</div>
                        <div className="relative">
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-400 mb-1">🤝 Parceiro Oficial</p>
                            <h4 className="text-lg font-bold text-neutral-50 mb-1">Hortilife Praticidade</h4>
                            <p className="text-sm font-medium text-neutral-400 leading-relaxed max-w-xl">Aumente a adesão dos seus alunos recomendando nosso parceiro. Eles compram a dieta no app e recebem em casa.</p>
                        </div>
                        <a href="https://hortilife-praticidade.kyte.site/pt-BR" target="_blank" rel="noopener noreferrer" className="relative shrink-0 h-12 px-6 bg-blue-600 hover:bg-blue-500 text-white text-center font-semibold rounded-xl text-sm uppercase tracking-wide transition-colors active:scale-95 flex items-center justify-center">
                            👉 Ver Catálogo
                        </a>
                    </div>
                </main>

                {/* MODAL PRESCREVER TREINO MANUAL */}
                {/* MODAL PRESCREVER TREINO MANUAL OU VIA IA */}
                {alunoEmEdicao && (
                    <div className="fixed inset-0 z-50 bg-neutral-950/90 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="w-full max-w-3xl bg-neutral-900 border border-white/5 rounded-t-3xl sm:rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[95vh] h-full sm:h-auto">
                            <header className="p-6 md:p-8 border-b border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gradient-to-r from-neutral-900 to-neutral-900 gap-4 sm:gap-0">
                                <div>
                                    <span className="inline-block px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-mono font-bold uppercase tracking-widest mb-2 ">⚡ Prescrevendo Plano Pro</span>
                                    <h3 className="text-3xl font-bold text-neutral-50 uppercase tracking-tight">{alunoEmEdicao.nome}</h3>
                                </div>
                                <button type="button" onClick={() => setAlunoEmEdicao(null)} className="text-neutral-400 hover:text-neutral-50 text-xs uppercase font-mono font-bold border border-white/10 hover:bg-neutral-800 px-4 py-2.5 rounded-xl transition-all shadow-sm">Fechar ✕</button>
                            </header>



                            <form onSubmit={salvarTreinoPersonal} className="fim-seguro flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">

                                {/* ✅ NOVO: RESUMO TÉCNICO DA IA (números que ela usou + alertas para revisar) */}
                                {alunoEmEdicao.resumoIA && (
                                    <div className="bg-neutral-800/70 p-5 rounded-3xl border border-amber-500/30 space-y-4">
                                        <p className="text-sm uppercase font-bold tracking-wider text-amber-400 flex items-center gap-2"><span>🤖</span> Base calculada pela IA</p>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                                            {[
                                                ["Calorias", `${alunoEmEdicao.resumoIA.calorias} kcal`],
                                                ["Proteínas", `${alunoEmEdicao.resumoIA.macros?.proteinas}g`],
                                                ["Carbos", `${alunoEmEdicao.resumoIA.macros?.carboidratos}g`],
                                                ["Gorduras", `${alunoEmEdicao.resumoIA.macros?.gorduras}g`],
                                                ["TMB", `${alunoEmEdicao.resumoIA.tmb} kcal`],
                                                ["GET", `${alunoEmEdicao.resumoIA.get} kcal`],
                                                ["IMC", alunoEmEdicao.resumoIA.imc],
                                                ["Fórmula", alunoEmEdicao.resumoIA.formula],
                                            ].map(([rotulo, valor]) => (
                                                <div key={rotulo} className="bg-neutral-900 border border-white/5 rounded-xl p-3">
                                                    <p className="text-xs uppercase font-bold text-neutral-500">{rotulo}</p>
                                                    <p className="text-xs font-bold text-neutral-50 mt-1">{valor ?? "-"}</p>
                                                </div>
                                            ))}
                                        </div>
                                        <AvisoAjuste ajuste={alunoEmEdicao.resumoIA.ajusteObjetivo} />
                                        <p className="text-xs text-neutral-400 font-medium"><strong className="text-neutral-200">Estratégia:</strong> {alunoEmEdicao.resumoIA.estrategiaNutricional}{alunoEmEdicao.resumoIA.estrategiaTreino ? ` · ${alunoEmEdicao.resumoIA.estrategiaTreino}` : ""}</p>
                                        {alunoEmEdicao.resumoIA.totaisPorOpcao?.length > 0 && (
                                            <p className="text-xs text-neutral-400 font-medium"><strong className="text-neutral-200">Soma do dia no plano da IA:</strong> {alunoEmEdicao.resumoIA.totaisPorOpcao.map(t => `opção ${t.opcao}: ${t.kcal} kcal e ${t.proteinas}g de proteína`).join(" · ")}</p>
                                        )}
                                        {alunoEmEdicao.resumoIA.exerciciosRemovidosPorLesao?.length > 0 && (
                                            <p className="text-xs text-neutral-400 font-medium"><strong className="text-neutral-200">Evitados por lesão:</strong> {alunoEmEdicao.resumoIA.exerciciosRemovidosPorLesao.map(nomeExercicio).join(", ")}</p>
                                        )}
                                        {[...(alunoEmEdicao.resumoIA.alertas || []), ...(alunoEmEdicao.resumoIA.avisosIA || [])].length > 0 && (
                                            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                                                <p className="text-xs uppercase font-bold text-amber-400 mb-1">⚠️ Revise antes de enviar</p>
                                                <ul className="text-xs text-amber-100/90 font-medium space-y-1 list-disc ml-4">
                                                    {[...(alunoEmEdicao.resumoIA.alertas || []), ...(alunoEmEdicao.resumoIA.avisosIA || [])].map((a, i) => <li key={i}>{a}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                        {alunoEmEdicao.resumoIA.dicas?.length > 0 && (
                                            <ul className="text-xs text-neutral-300 font-medium space-y-1 list-disc ml-4">
                                                {alunoEmEdicao.resumoIA.dicas.map((d, i) => <li key={i}>{d}</li>)}
                                            </ul>
                                        )}
                                    </div>
                                )}

                                <div className="bg-gradient-to-br from-[#0d0e12] to-blue-900/10 p-6 rounded-3xl border border-blue-500/30  relative overflow-hidden">
                                    <div className="absolute -right-4 -top-4 text-7xl opacity-10">💧</div>
                                    <label className="text-sm uppercase font-bold tracking-wider text-blue-400 block mb-4 flex items-center gap-2">
                                        <span className="text-xl">🚰</span> Meta de Hidratação Diária
                                    </label>
                                    <input required type="text" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-lg text-neutral-50 font-bold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30  transition-all placeholder-neutral-600" value={aguaForm} onChange={(e) => setAguaForm(e.target.value)} placeholder="Ex: 3.5 Litros" />
                                </div>

                                <div>
                                    <p className="text-sm font-bold uppercase tracking-wider text-neutral-300 mb-4 border-b border-white/5 pb-2">Estrutura de Exercícios Semanal</p>

                                    <div className="flex gap-2 overflow-x-auto pb-3 border-b border-white/5/40 mb-5 scrollbar-none">
                                        {DIAS_SEMANA.map(dia => (
                                            <button
                                                key={dia}
                                                type="button"
                                                onClick={() => setDiaAbaPersonal(dia)}
                                                className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase transition-all flex-shrink-0 border ${diaAbaPersonal === dia
                                                    ? 'bg-neutral-800/50 border-emerald-500 text-emerald-400 shadow-lg'
                                                    : 'border-transparent text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
                                                    }`}
                                            >
                                                {dia}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex justify-between items-center mb-4">
                                        <p className="text-xs font-mono text-emerald-400 font-bold uppercase">Treino de {diaAbaPersonal}</p>
                                        <button type="button" onClick={adicionarExercicioForm} className="bg-emerald-600/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-4 py-2 rounded-xl hover:bg-emerald-600/20 transition-all uppercase shadow-sm">+ Exercício</button>
                                    </div>
                                    {/* ✅ NOVO: foco do dia (a IA já preenche, ex.: "Peito e Tríceps + Finisher") */}
                                    <input type="text" placeholder="Foco do dia (ex: Peito e Tríceps)" className="w-full bg-neutral-800/70 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 placeholder-neutral-600 mb-4" value={(treinoForm.find(d => d.dia === diaAbaPersonal) || {}).foco || ""} onChange={(e) => handleFocoDiaChange(e.target.value)} />

                                    <div className="space-y-4">
                                        {(() => {
                                            const diaObj = treinoForm.find(d => d.dia === diaAbaPersonal) || { exercicios: [] };
                                            if (diaObj.exercicios.length === 0) {
                                                return <p className="text-sm text-neutral-400 font-bold uppercase italic text-center py-6 bg-neutral-800/70 rounded-2xl border border-white/5">Nenhum exercício cadastrado para {diaAbaPersonal}.</p>;
                                            }

                                            return diaObj.exercicios.map((ex, idx) => (
                                                <div key={idx} className="bg-neutral-800/70 border border-white/5 p-5 rounded-2xl space-y-4 relative group shadow-sm">
                                                    <button type="button" onClick={() => removerExercicioForm(idx)} className="absolute top-4 right-4 text-neutral-500 hover:text-red-400 text-xs uppercase font-mono font-bold tracking-wider transition-colors bg-neutral-900 px-2 py-1 rounded border border-white/5">Remover</button>
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 sm:pt-0">
                                                        <div className="sm:col-span-1"><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Movimento</label><input required type="text" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30" value={ex.nome || ""} onChange={(e) => handleExercicioChange(idx, "nome", e.target.value)} /></div>
                                                        <div><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Séries</label><input required type="number" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30" value={ex.series || 0} onChange={(e) => handleExercicioChange(idx, "series", Number(e.target.value))} /></div>
                                                        <div><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Repetições/Tempo</label><input required type="text" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30" value={ex.reps || ""} onChange={(e) => handleExercicioChange(idx, "reps", e.target.value)} /></div>
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                                        <div><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Descanso</label><input type="text" placeholder="60s" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 placeholder-neutral-600" value={ex.descanso || ""} onChange={(e) => handleExercicioChange(idx, "descanso", e.target.value)} /></div>
                                                        <div className="sm:col-span-3"><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Observação</label><input type="text" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 placeholder-neutral-600" value={ex.obs || ""} onChange={(e) => handleExercicioChange(idx, "obs", e.target.value)} /></div>
                                                    </div>
                                                </div>
                                            ));
                                        })()}
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-white/5">
                                    <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4"><p className="text-sm font-bold uppercase tracking-wider text-neutral-300">Planejamento Nutricional</p><button type="button" onClick={adicionarDietaForm} className="bg-blue-600/10 text-blue-400 border border-blue-500/30 text-xs font-bold px-4 py-2 rounded-xl hover:bg-blue-600/20 transition-all uppercase shadow-sm">+ Refeição</button></div>
                                    <div className="space-y-4">
                                        {dietaForm.map((ref, idx) => (
                                            <div key={idx} className="bg-neutral-800/70 border border-white/5 p-4 rounded-2xl flex flex-col gap-3 relative shadow-sm">
                                                <div className="pr-10"><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Horário / Refeição</label><input required type="text" placeholder="Ex: 12:30 - Almoço" className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 placeholder-neutral-600" value={ref.refeicao || ""} onChange={(e) => handleDietaChange(idx, "refeicao", e.target.value)} /></div>
                                                {/* ✅ Antes o campo "itens" era descartado pelo banco e as opções da IA não apareciam. Agora: uma opção por linha. */}
                                                <div><label className="text-xs uppercase font-bold text-neutral-400 block mb-1.5">Opções (uma por linha)</label><textarea required rows={Math.max(3, (ref.opcoes || []).length)} placeholder={"Opção 1: 150g frango + 150g arroz + feijão\nOpção 2: ..."} className="w-full bg-neutral-900 border border-white/5 p-3 rounded-xl text-xs font-bold outline-none text-neutral-50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 placeholder-neutral-600 leading-relaxed resize-y" value={(ref.opcoes || []).join("\n")} onChange={(e) => handleOpcoesTexto(idx, e.target.value)} /></div>
                                                <button type="button" onClick={() => removerDietaForm(idx)} className="absolute top-4 right-4 text-neutral-500 hover:text-red-400 font-bold text-lg bg-neutral-900 w-8 h-8 rounded-lg border border-white/5 flex items-center justify-center transition-colors">✕</button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <footer className="pt-6 border-t border-white/5 flex gap-4 justify-end text-sm font-bold"><button type="button" onClick={() => setAlunoEmEdicao(null)} className="bg-transparent border border-white/5 text-neutral-300 p-4 rounded-xl uppercase tracking-wider hover:bg-neutral-800 transition-colors">Cancelar</button><button type="submit" className="bg-blue-600 hover:bg-blue-500 text-neutral-50 p-4 rounded-xl uppercase tracking-wider transition-colors shadow-[0_10px_20px_rgba(37,99,235,0.2)] px-8">Salvar e Enviar para Aluno</button></footer>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL DE EDIÇÃO DE PERFIL DO ALUNO */}
                {alunoEditandoPerfil && (
                    <div className="fixed inset-0 z-[999] bg-neutral-950/90 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="w-full max-w-2xl bg-neutral-900 border border-white/5 rounded-t-3xl sm:rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col max-h-[95vh] overflow-hidden">
                            <header className="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-neutral-900 to-neutral-900">
                                <div>
                                    <h3 className="text-xl font-bold text-neutral-50 uppercase tracking-tight">Editar Ficha do Aluno</h3>
                                    <p className="text-xs text-emerald-400 font-bold font-mono mt-1">{alunoEditandoPerfil.nome}</p>
                                </div>
                                <button type="button" onClick={() => setAlunoEditandoPerfil(null)} className="text-neutral-400 hover:text-neutral-50 text-xs font-bold uppercase bg-neutral-900 border border-white/10 px-4 py-2 rounded-xl transition-colors shadow-sm">✕ Fechar</button>
                            </header>
                            <form onSubmit={atualizarBiometriaAluno} className="fim-seguro flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">

                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Peso (kg)</label>
                                        <input required type="text" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={alunoEditandoPerfil.peso} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, peso: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Altura</label>
                                        <input required type="text" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={alunoEditandoPerfil.altura} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, altura: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Idade</label>
                                        <input required type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={alunoEditandoPerfil.idade} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, idade: e.target.value })} />
                                    </div>
                                </div>
                                <DicaAltura altura={alunoEditandoPerfil.altura} />

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Gênero</label>
                                        <select className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.genero} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, genero: e.target.value })}>
                                            <option value="Masculino">Masculino</option>
                                            <option value="Feminino">Feminino</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Objetivo Base</label>
                                        <select className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.objetivo} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, objetivo: e.target.value })}>
                                            <option value="Emagrecimento">Emagrecimento</option>
                                            <option value="Hipertrofia">Hipertrofia</option>
                                            <option value="Performance">Performance</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Nível de Treino</label>
                                        <select className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.nivel} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, nivel: e.target.value })}>
                                            <option value="Iniciante">Iniciante</option>
                                            <option value="Intermediário">Intermediário</option>
                                            <option value="Avançado">Avançado</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Dias de Treino</label>
                                        <select className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.diasTreino} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, diasTreino: e.target.value })}>
                                            <option value="3">3 Dias</option><option value="4">4 Dias</option><option value="5">5 Dias</option><option value="6">6 Dias</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Restrições Alimentares</label>
                                    <input type="text" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.restricoes || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, restricoes: e.target.value })} placeholder="Nenhuma" />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Dores ou Lesões</label>
                                    <input type="text" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.lesoes || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, lesoes: e.target.value })} placeholder="Nenhuma" />
                                </div>

                                {/* ✅ NOVO: expediente do aluno (a IA encaixa as refeições em volta do trabalho) */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5 min-w-0">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Entra no Trabalho</label>
                                        <input type="time" className="w-full min-w-0 bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors [color-scheme:dark]" value={alunoEditandoPerfil.trabalhoInicio || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, trabalhoInicio: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5 min-w-0">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Sai do Trabalho</label>
                                        <input type="time" className="w-full min-w-0 bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors [color-scheme:dark]" value={alunoEditandoPerfil.trabalhoFim || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, trabalhoFim: e.target.value })} />
                                    </div>
                                </div>

                                {/* ✅ NOVO: rotina do dia (gasto calórico mais real) */}
                                <div className="space-y-1.5">
                                    <label htmlFor="aluno-rotina" className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Rotina fora do treino</label>
                                    <select id="aluno-rotina" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.rotinaDia || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, rotinaDia: e.target.value })}>
                                        <option value="">Não informado</option>
                                        {ROTINAS_DO_DIA.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
                                    </select>
                                </div>

                                {/* ✅ NOVO: horário do treino + recado para a IA */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Horário do Treino</label>
                                        <input type="time" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors [color-scheme:dark]" value={alunoEditandoPerfil.horarioTreino || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, horarioTreino: e.target.value })} />
                                    </div>
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Recado para a IA (opcional)</label>
                                        <input type="text" maxLength={500} className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors placeholder-neutral-600" value={observacoesIA} onChange={e => setObservacoesIA(e.target.value)} placeholder="Ex: trabalha à noite, leva marmita, não gosta de peixe" />
                                    </div>
                                </div>

                                {/* 🔥 BLOCO DE MEDIDAS E NOVA AVALIAÇÃO DE DOBRAS 🔥 */}
                                <div className="pt-6 border-t border-white/5 mt-6 mb-2">
                                    <div className="flex justify-between items-center mb-5">
                                        <p className="text-sm font-bold uppercase tracking-wider text-emerald-400">📏 Perímetros (cm)</p>
                                        <button type="button" onClick={() => setModalDobrasAberto(true)} className="bg-blue-600 hover:bg-blue-500 text-neutral-50 text-xs font-bold px-4 py-2 rounded-lg transition-colors uppercase shadow-sm flex items-center gap-1.5">
                                            <span>✚</span> Protocolo 7 Dobras
                                        </button>
                                    </div>

                                    {alunoEditandoPerfil.medidas?.percentualGordura && (
                                        <div className="mb-5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex justify-between items-center ">
                                            <span className="text-xs font-bold uppercase text-emerald-400">Percentual de Gordura Atual:</span>
                                            <span className="text-xl font-bold text-neutral-50">{alunoEditandoPerfil.medidas.percentualGordura}%</span>
                                        </div>
                                    )}

                                    {/* Tronco */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Pescoço</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.pescoco || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), pescoco: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Tórax</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.torax || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), torax: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Cintura</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.cintura || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), cintura: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Abdômen</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.abdomen || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), abdomen: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Quadril</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.quadril || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), quadril: e.target.value } })} />
                                        </div>
                                    </div>

                                    {/* Membros Superiores */}
                                    <div className="grid grid-cols-2 gap-4 mb-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Braço Dir.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.bracoDir || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), bracoDir: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Braço Esq.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.bracoEsq || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), bracoEsq: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Antebraço Dir.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.antebracoDir || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), antebracoDir: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Antebraço Esq.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.antebracoEsq || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), antebracoEsq: e.target.value } })} />
                                        </div>
                                    </div>

                                    {/* Membros Inferiores */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Coxa Dir.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.coxaDir || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), coxaDir: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Coxa Esq.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.coxaEsq || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), coxaEsq: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Panturrilha Dir.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.panturrilhaDir || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), panturrilhaDir: e.target.value } })} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 ml-1">Panturrilha Esq.</label>
                                            <input type="number" step="0.1" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={alunoEditandoPerfil.medidas?.panturrilhaEsq || ""} onChange={e => setAlunoEditandoPerfil({ ...alunoEditandoPerfil, medidas: { ...(alunoEditandoPerfil.medidas || {}), panturrilhaEsq: e.target.value } })} />
                                        </div>
                                    </div>
                                </div>

                                <footer className="pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-end gap-4 mt-8">
                                    <button type="button" onClick={() => setAlunoEditandoPerfil(null)} className="bg-transparent border border-white/5 text-neutral-300 px-6 py-4 rounded-xl font-bold uppercase text-sm hover:bg-neutral-800 transition-colors">Cancelar</button>
                                    <button type="submit" disabled={isRecalculando} className="bg-blue-600 hover:bg-blue-500 text-neutral-50 px-8 py-4 rounded-xl font-bold uppercase text-sm shadow-[0_10px_25px_rgba(37,99,235,0.3)] transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                                        {isRecalculando ? "Salvando..." : "✓ Atualizar na IA"}
                                    </button>
                                </footer>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL DETALHES DO FEEDBACK (RPE E RESPOSTAS) */}
                {alunoVerFeedback && (
                    <div className="fixed inset-0 z-[100] bg-neutral-950/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setAlunoVerFeedback(null)}>
                        <div className="janela-app janela-base w-full max-w-sm bg-neutral-900 border border-white/5 rounded-t-3xl sm:rounded-3xl p-6 relative shadow-2xl" onClick={e => e.stopPropagation()}>
                            <button onClick={() => setAlunoVerFeedback(null)} className="absolute top-5 right-5 text-neutral-400 hover:text-neutral-50 font-bold bg-neutral-800 w-8 h-8 rounded-lg flex items-center justify-center">✕</button>

                            <div className="flex items-center gap-4 mb-6 border-b border-white/5 pb-5">
                                <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-center text-2xl">📋</div>
                                <div>
                                    <h3 className="font-bold text-neutral-50 uppercase text-base tracking-tight">Relatório de Treino</h3>
                                    <p className="text-xs text-emerald-400 font-bold font-mono uppercase mt-1">{alunoVerFeedback.nome}</p>
                                </div>
                            </div>

                            {alunoVerFeedback.checkins && alunoVerFeedback.checkins.length > 0 ? (
                                <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                                    {/* ✨ NOVO BLOCO: VISÃO DO PERSONAL PARA AS CARGAS ✨ */}
                                    <div className="mt-6 border-t border-white/5 pt-5">
                                        <h4 className="text-sm font-bold uppercase text-emerald-400 mb-3 flex items-center gap-2">
                                            <span className="text-xl">📈</span> Evolução de Cargas
                                        </h4>
                                        {/* 📈 Gráfico por exercício (acima da lista, que continua igual) */}
                                        {alunoVerFeedback.historicoCargas && alunoVerFeedback.historicoCargas.length > 0 && (
                                            <GraficoCargaPorExercicio historico={alunoVerFeedback.historicoCargas} />
                                        )}
                                        <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-2">
                                            {alunoVerFeedback.historicoCargas && alunoVerFeedback.historicoCargas.length > 0 ? (
                                                // Invertemos o array para mostrar os mais recentes primeiro
                                                [...alunoVerFeedback.historicoCargas].reverse().map((hist, idx) => (
                                                    <div key={idx} className="bg-neutral-800/70 border border-white/5 p-3 rounded-xl flex justify-between items-center">
                                                        <div>
                                                            <p className="text-xs font-bold text-neutral-50 uppercase">{hist.exercicio}</p>
                                                            <p className="text-xs text-neutral-500 font-mono mt-1">
                                                                {new Date(hist.data).toLocaleDateString("pt-BR")} • Esforço: {hist.esforco}
                                                            </p>
                                                        </div>
                                                        <div className="bg-blue-600/20 border border-blue-500/30 px-3 py-1.5 rounded-lg text-blue-400 font-bold text-sm ">
                                                            {hist.carga} kg
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-xs text-neutral-500 italic">O aluno ainda não registrou cargas.</p>
                                            )}
                                        </div>
                                    </div>
                                    {alunoVerFeedback.checkins.slice(0, 3).map((checkin, index) => (
                                        <div key={index} className="bg-neutral-800/70 border border-white/5 p-5 rounded-2xl ">
                                            <div className="flex justify-between items-center mb-4">
                                                <span className="text-sm font-bold text-neutral-50 uppercase">{checkin.data} - {checkin.diaSemana}</span>
                                                {index === 0 && <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-2 py-1 rounded uppercase">Último</span>}
                                            </div>

                                            {checkin.feedback ? (
                                                <div className="space-y-4">
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="bg-neutral-900 p-3 rounded-xl border border-white/5">
                                                            <p className="text-xs text-neutral-400 font-bold uppercase mb-1.5">Intensidade</p>
                                                            <p className="text-sm font-bold text-neutral-50">{checkin.feedback.intensidade}</p>
                                                        </div>
                                                        <div className="bg-neutral-900 p-3 rounded-xl border border-white/5">
                                                            <p className="text-xs text-neutral-400 font-bold uppercase mb-1.5">Carga</p>
                                                            <p className="text-sm font-bold text-neutral-50">{checkin.feedback.carga}</p>
                                                        </div>
                                                    </div>
                                                    {checkin.feedback.comentario && (
                                                        <div className="bg-neutral-900 p-4 rounded-xl border border-white/5">
                                                            <p className="text-xs text-neutral-400 font-bold uppercase mb-1.5">Observações do Aluno</p>
                                                            <p className="text-sm font-bold text-neutral-200 italic">"{checkin.feedback.comentario}"</p>
                                                        </div>
                                                    )}

                                                    {/* CAIXA DE RESPOSTA DO PERSONAL */}
                                                    {checkin.respostaPersonal ? (
                                                        <div className="bg-emerald-900/20 p-4 rounded-xl border-l-4 border-emerald-500 mt-4">
                                                            <p className="text-xs text-emerald-400 font-bold uppercase mb-1.5">Sua Resposta</p>
                                                            <p className="text-sm font-bold text-neutral-200 italic">"{checkin.respostaPersonal}"</p>
                                                        </div>
                                                    ) : (
                                                        <div className="mt-4 flex flex-col gap-2 border-t border-white/5 pt-4">
                                                            <input type="text" placeholder="Responder feedback..." className="w-full bg-neutral-900 border border-white/5 h-12 px-4 rounded-xl text-sm font-bold outline-none text-neutral-50 focus:border-neutral-600 placeholder-neutral-500"
                                                                value={respostasFeedback[checkin.data] || ""}
                                                                onChange={e => setRespostasFeedback({ ...respostasFeedback, [checkin.data]: e.target.value })}
                                                            />
                                                            <button type="button" onClick={() => enviarRespostaFeedback(alunoVerFeedback.id || alunoVerFeedback._id, checkin.data)} className="w-full bg-blue-600 hover:bg-blue-500 text-neutral-50 font-bold p-3 rounded-xl text-xs uppercase transition-colors shadow-md">Responder Aluno</button>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-neutral-400 font-bold italic">Check-in simples (Sem feedback detalhado).</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center p-8 bg-neutral-800/70 rounded-2xl border border-white/5">
                                    <p className="text-sm text-neutral-400 uppercase font-bold">Nenhum treino registrado ainda.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* CALCULADORA DE DOBRAS (ANTROPOMETRIA) */}
                {modalDobrasAberto && (
                    <div className="fixed inset-0 z-[1000] bg-neutral-950/90 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="janela-app janela-base w-full max-w-sm bg-neutral-900 border border-blue-500/40 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl relative">
                            <button onClick={() => setModalDobrasAberto(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-50 font-bold bg-neutral-800/70 border border-white/10 w-8 h-8 rounded-lg flex items-center justify-center transition-colors">✕</button>

                            <div className="flex items-center gap-4 mb-6 border-b border-white/5 pb-4">
                                <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-center text-2xl ">📏</div>
                                <div>
                                    <h3 className="font-bold text-neutral-50 uppercase text-base tracking-tight">Avaliação Antropométrica</h3>
                                    <p className="text-xs font-bold text-blue-400 font-mono uppercase tracking-widest mt-1">Protocolo 7 Dobras</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Tríceps (mm)</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.triceps} onChange={e => setDobrasForm({ ...dobrasForm, triceps: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Tórax (mm)</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.torax} onChange={e => setDobrasForm({ ...dobrasForm, torax: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Subescapular</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.subescapular} onChange={e => setDobrasForm({ ...dobrasForm, subescapular: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Axilar Média</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.axilar} onChange={e => setDobrasForm({ ...dobrasForm, axilar: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Suprailíaca</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.iliaca} onChange={e => setDobrasForm({ ...dobrasForm, iliaca: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Abdominal</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.abdominal} onChange={e => setDobrasForm({ ...dobrasForm, abdominal: e.target.value })} /></div>
                                <div className="space-y-1.5"><label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Coxa (mm)</label><input type="number" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors text-center" value={dobrasForm.coxa} onChange={e => setDobrasForm({ ...dobrasForm, coxa: e.target.value })} /></div>
                            </div>

                            <div className="flex gap-3">
                                <button type="button" onClick={() => setModalDobrasAberto(false)} className="w-1/3 bg-transparent border border-white/5 hover:bg-neutral-800 text-neutral-300 font-bold p-4 rounded-xl text-xs uppercase transition-colors">Cancelar</button>
                                <button type="button" onClick={calcularDobras} className="w-2/3 bg-blue-600 hover:bg-blue-500 text-neutral-50 font-bold p-4 rounded-xl text-xs uppercase transition-colors shadow-[0_5px_15px_rgba(37,99,235,0.3)]">Calcular BF %</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ✅ TELA DE BLOQUEIO DE PLANOS DA KIWIFY */}
                {modalPlanosPersonal && (
                    <div className="fixed inset-0 z-[500] bg-neutral-950/90 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="janela-app janela-base w-full max-w-md bg-neutral-900 border border-emerald-500/40 p-8 rounded-t-3xl sm:rounded-3xl shadow-[0_0_50px_rgba(16,185,129,0.2)] relative text-center">
                            <button onClick={() => setModalPlanosPersonal(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-50 font-bold bg-neutral-800 w-8 h-8 rounded-lg">✕</button>

                            <span className="text-5xl block mb-4">🔒</span>
                            <h3 className="text-2xl font-bold uppercase tracking-tight text-neutral-50 mb-2">Limite Atingido</h3>
                            <p className="text-neutral-300 font-bold text-sm mb-8">Você já possui {alunosPersonal.length} alunos cadastrados. Ative a licença PRO para ter alunos ilimitados + Inteligência Artificial.</p>

                            <div className="grid grid-cols-1 gap-4 mb-6">
                                <a href={linkKiwifyPersonal(KIWIFY_MENSAL)} target="_blank" rel="noopener noreferrer" className="bg-neutral-800/70 border border-white/5 hover:border-emerald-500/50 p-5 rounded-2xl flex items-center justify-between transition-all group text-left">
                                    <div>
                                        <p className="text-sm font-bold text-neutral-50 uppercase">Plano Mensal Recorrente</p>
                                        <p className="text-xs font-bold text-neutral-400 mt-1">Cancele quando quiser</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xl font-bold text-emerald-400">R$ 49,90</p>
                                        <p className="text-xs font-bold text-neutral-500 uppercase font-mono">/mês</p>
                                    </div>
                                </a>

                                <a href={linkKiwifyPersonal(KIWIFY_ANUAL)} target="_blank" rel="noopener noreferrer" className="bg-neutral-800/70 border border-emerald-500/50 hover:border-emerald-400 p-6 rounded-2xl flex items-center justify-between transition-all relative text-left group shadow-lg shadow-emerald-500/10">
                                    <span className="absolute -top-3 right-4 bg-emerald-500 text-black font-bold text-xs uppercase tracking-widest px-3 py-1 rounded-full shadow-md">Melhor Custo-Benefício</span>
                                    <div>
                                        <p className="text-sm font-bold text-neutral-50 uppercase">Plano Anual Elite</p>
                                        <p className="text-xs font-bold text-emerald-400 mt-1">Economize mais de 30%</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold text-emerald-400">R$ 399,00</p>
                                        <p className="text-xs font-bold text-neutral-400 uppercase font-mono mt-1">À vista · Eq. R$ 33,25/mês</p>
                                    </div>
                                </a>
                            </div>
                            <p className="text-xs font-bold text-neutral-500 uppercase font-mono">Liberação automática após o pagamento.</p>
                            {/* ✅ Deixa claro que o anual é à vista */}
                            <p className="text-[11px] text-neutral-500 mt-2">Anual: R$ 399 à vista no PIX ou cartão. Parcelado no cartão pode ter juros.</p>
                        </div>
                    </div>
                )}

                {/* MODAL DE CADASTRAR NOVO ALUNO */}
                {modalNovoAluno && (
                    <div className="fixed inset-0 z-[1000] bg-neutral-950/90 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="janela-app janela-base w-full max-w-md bg-neutral-900 border border-emerald-500/40 rounded-t-3xl sm:rounded-3xl p-6 md:p-8 shadow-2xl relative">
                            <button onClick={() => setModalNovoAluno(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-50 font-bold bg-neutral-800/70 border border-white/10 w-8 h-8 rounded-lg flex items-center justify-center transition-colors">✕</button>

                            <div className="mb-6 border-b border-white/5 pb-4">
                                <h3 className="font-bold text-neutral-50 uppercase text-lg tracking-tight flex items-center gap-2">
                                    <span className="text-2xl">➕</span> Novo Aluno
                                </h3>
                                <p className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-widest mt-1">Cadastro Rápido</p>
                            </div>

                            {/* 🔥 AQUI ESTÁ A SUA FUNÇÃO QUE SALVA NO BANCO! */}
                            <form onSubmit={cadastrarNovoAluno} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Nome do Aluno</label>
                                    <input required type="text" placeholder="Ex: João Silva" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={novoAlunoForm.nome} onChange={e => setNovoAlunoForm({ ...novoAlunoForm, nome: e.target.value })} />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-neutral-400 block ml-1">WhatsApp (Apenas Números)</label>
                                    <input required type="text" placeholder="Ex: 11999999999" className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors font-mono" value={novoAlunoForm.whatsapp} onChange={e => setNovoAlunoForm({ ...novoAlunoForm, whatsapp: e.target.value })} />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-neutral-400 block ml-1">Objetivo Inicial</label>
                                    <select className="w-full bg-neutral-800/70 border border-white/10 h-12 px-4 rounded-xl text-sm font-bold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition-colors" value={novoAlunoForm.objetivo} onChange={e => setNovoAlunoForm({ ...novoAlunoForm, objetivo: e.target.value })}>
                                        <option value="Emagrecimento">Emagrecimento</option>
                                        <option value="Hipertrofia">Hipertrofia</option>
                                        <option value="Performance">Performance</option>
                                    </select>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setModalNovoAluno(false)} className="w-1/3 bg-transparent border border-white/5 hover:bg-neutral-800 text-neutral-300 font-bold p-4 rounded-xl text-xs uppercase transition-colors">Cancelar</button>
                                    <button type="submit" className="w-2/3 bg-blue-600 hover:bg-blue-500 text-neutral-50 font-bold p-4 rounded-xl text-xs uppercase transition-colors shadow-[0_5px_15px_rgba(37,99,235,0.3)] flex justify-center items-center gap-2">
                                        Salvar Aluno
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* ✅ AQUI RENDERIZA A AVALIAÇÃO NO PAINEL DO PERSONAL E DO ALUNO */}
                {alunoVerAvaliacao && renderModalAvaliacao(alunoVerAvaliacao, () => setAlunoVerAvaliacao(null))}

            </div>
        );
    }

    // ✅ PAINEL DO ALUNO
    if (etapa === "aluno") {
        return (
            <div className="fixed inset-0 bg-neutral-950 text-neutral-50 flex flex-col px-4 pt-4 overflow-y-auto font-sans z-40 custom-scrollbar">
                {/* CABEÇALHO */}
                <header className="w-full max-w-md mx-auto flex justify-between items-center gap-3 pb-4">
                    <div className="min-w-0">
                        <p className="text-[11px] text-emerald-400 font-semibold uppercase tracking-wide truncate">Consultoria Privada Treino Fit</p>
                        <h2 className="text-xl font-bold text-neutral-50 tracking-tight mt-0.5 truncate">
                            <span className="block text-sm font-medium text-neutral-400 leading-tight">{saudacaoDoHorario()},</span>
                            {alunoLogado?.nome}
                        </h2>
                        <p className="inline-flex max-w-full items-center gap-1.5 mt-1.5 text-xs font-medium text-neutral-300 bg-neutral-900 border border-white/5 rounded-full px-2.5 py-1 truncate"><Target size={12} className="text-emerald-400 shrink-0" /> <span className="truncate">Objetivo: {alunoLogado?.objetivo}</span></p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                        <button type="button" onClick={() => setModalAvaliacaoAluno(true)} aria-label="Avaliação" title="Avaliação" className="h-11 w-11 sm:w-auto sm:px-4 bg-neutral-900 border border-white/5 text-neutral-50 hover:bg-neutral-800 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-2 active:scale-95">
                            <ClipboardList size={18} className="text-emerald-400" /> <span className="hidden sm:inline">Avaliação</span>
                        </button>
                        <button type="button" onClick={sairDoAluno} aria-label="Sair" title="Sair" className="h-11 w-11 sm:w-auto sm:px-4 bg-neutral-900 border border-white/5 rounded-full text-xs font-semibold text-neutral-400 transition-all duration-200 hover:text-red-400 hover:border-red-500/30 flex items-center justify-center gap-2 active:scale-95">
                            <LogOut size={18} /> <span className="hidden sm:inline">Sair</span>
                        </button>
                    </div>
                </header>

                <main className="w-full max-w-md mx-auto flex-1 space-y-4 pb-36">
                    {/* Sem plano aprovado ainda: explica por que a tela está vazia */}
                    {!alunoLogado?.dietaPrescrita?.length && !alunoLogado?.treinoSemanal?.some(d => d.exercicios?.length) && (
                        <section className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4">
                            <p className="text-sm font-semibold text-neutral-50">{alunoLogado?.statusTreino === "Rascunho IA" ? "Seu plano está em revisão" : "Seu plano está sendo preparado"}</p>
                            <p className="text-sm text-neutral-300 mt-1">Treino, dieta e meta de água aparecem aqui assim que seu personal aprovar.</p>
                        </section>
                    )}

                    {/* RESUMO DO DIA: treino, água e check-ins num relance (toque leva à seção) */}
                    {(() => {
                        const nomeHoje = new Date().toLocaleDateString("pt-BR", { weekday: 'long' }).toLowerCase();
                        const diaHoje = DIAS_SEMANA.find(d => nomeHoje.includes(d.toLowerCase().slice(0, 4))) || DIAS_SEMANA[0];
                        const rotinaHoje = alunoLogado?.treinoSemanal?.find(t => t.dia === diaHoje);
                        const qtdHoje = rotinaHoje?.exercicios?.length || 0;
                        const irPara = (id, antes) => { antes && antes(); document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
                        const pct = aguaHoje ? Math.min(100, Math.round((aguaHoje.ml / (aguaHoje.meta || 1)) * 100)) : 0;
                        const itens = [
                            { id: "aluno-treino", rotulo: "Treino", valor: qtdHoje > 0 ? (rotinaHoje.foco || `${qtdHoje} exercícios`) : "Descanso", sub: qtdHoje > 0 ? `${qtdHoje} exercícios` : diaHoje, cor: "text-emerald-400", Icone: Dumbbell, antes: () => setDiaAbaAluno(diaHoje) },
                            alunoLogado?.metaAgua ? { id: "aluno-agua", rotulo: "Água", valor: aguaHoje ? `${litros(aguaHoje.ml)} L` : alunoLogado.metaAgua, sub: aguaHoje ? (aguaHoje.metaBatida ? "Meta batida!" : `${pct}% da meta`) : "Meta do dia", cor: "text-blue-400", Icone: Droplets } : null,
                            { id: "aluno-checkin", rotulo: "Check-ins", valor: String(alunoLogado?.checkins?.length || 0), sub: "validados", cor: "text-amber-400", Icone: Check },
                        ].filter(Boolean);
                        return (
                            <section aria-label="Resumo do dia" className={`grid gap-2 ${itens.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                                {itens.map(({ id, rotulo, valor, sub, cor, Icone, antes }) => (
                                    <button key={id} type="button" onClick={() => irPara(id, antes)} className="cartao-app text-left min-h-[5.5rem] p-3 rounded-2xl border border-white/5 hover:border-white/10 transition-all active:scale-[0.97]">
                                        <span className={`flex items-center gap-1.5 text-[11px] font-semibold ${cor}`}>{createElement(Icone, { size: 14 })} {rotulo}</span>
                                        <span className="block mt-1.5 text-base font-bold text-neutral-50 leading-tight truncate tabular-nums">{valor}</span>
                                        <span className="block text-[11px] text-neutral-500 truncate">{sub}</span>
                                    </button>
                                ))}
                            </section>
                        );
                    })()}

                    {/* CHECK-INS + AÇÃO PRINCIPAL */}
                    <div id="aluno-checkin" className="cartao-app scroll-mt-4 border border-white/5 p-5 rounded-3xl">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <p className="text-sm font-semibold text-neutral-200">Check-ins Validados</p>
                                <p className="text-xs text-neutral-500 mt-0.5">Confirme ao terminar o treino de hoje</p>
                            </div>
                            <h3 className="text-4xl font-bold text-neutral-50 tabular-nums">{alunoLogado?.checkins?.length || 0}</h3>
                        </div>
                        <button type="button" onClick={iniciarCheckin} className="mt-4 w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold px-5 rounded-2xl text-sm transition-all shadow-[0_10px_20px_rgba(16,185,129,0.25)] active:scale-[0.98] flex items-center justify-center gap-2">
                            <Check size={18} /> Confirmar Treino Hoje
                        </button>
                    </div>

                    {alunoLogado?.checkins?.[0]?.respostaPersonal && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl flex gap-3">
                            <span className="shrink-0 w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400"><MessageCircle size={18} /></span>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-emerald-400 mb-0.5">💬 Mensagem do seu Treinador</p>
                                <p className="text-sm font-medium text-neutral-200 leading-relaxed">"{alunoLogado.checkins[0].respostaPersonal}"</p>
                            </div>
                        </div>
                    )}

                    {/* CALENDÁRIO + TREINO DO DIA */}
                    <div id="aluno-treino" className="space-y-3 scroll-mt-4">
                        <div className="flex items-end justify-between px-1">
                            <p className="text-sm font-semibold text-neutral-200">Calendário de Treinos Semanal</p>
                            <p className="text-xs text-neutral-500">{diaAbaAluno}</p>
                        </div>
                        <div className="grid grid-cols-7 gap-1.5 w-full">
                            {DIAS_SEMANA.map((dia) => {
                                const diaAtualSistema = new Date().toLocaleDateString("pt-BR", { weekday: 'long' });
                                const ehHoje = diaAtualSistema.toLowerCase().includes(dia.toLowerCase().slice(0, 4));
                                const ativo = diaAbaAluno === dia;
                                const temTreino = (alunoLogado?.treinoSemanal?.find(t => t.dia === dia)?.exercicios?.length || 0) > 0;
                                return (
                                    <button
                                        key={dia}
                                        type="button"
                                        onClick={() => setDiaAbaAluno(dia)}
                                        aria-pressed={ativo}
                                        aria-label={`${dia}${ehHoje ? " (hoje)" : ""}${temTreino ? ", tem treino" : ", descanso"}`}
                                        className={`h-14 rounded-2xl text-xs font-semibold transition-all border flex flex-col items-center justify-center gap-1 active:scale-95 ${ativo
                                            ? 'bg-emerald-500 border-emerald-500 text-neutral-950 shadow-[0_6px_18px_rgba(16,185,129,0.3)]'
                                            : ehHoje
                                                ? 'bg-neutral-900 border-emerald-500/50 text-emerald-400'
                                                : 'bg-neutral-900 border-white/5 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-50'
                                            }`}
                                    >
                                        <span>{dia.slice(0, 3)}{ehHoje && <span className="sr-only"> •</span>}</span>
                                        <span className={`w-1.5 h-1.5 rounded-full ${temTreino ? (ativo ? 'bg-neutral-950' : 'bg-emerald-400') : (ativo ? 'bg-neutral-950/25' : 'bg-neutral-700')}`}></span>
                                    </button>
                                );
                            })}
                        </div>

                        {(() => {
                            const rotinaDoDia = alunoLogado?.treinoSemanal?.find(t => t.dia === diaAbaAluno);
                            if (!rotinaDoDia || !rotinaDoDia.exercicios || rotinaDoDia.exercicios.length === 0) {
                                return (
                                    <div className="cartao-app border border-dashed border-white/10 p-8 rounded-3xl text-center">
                                        <span className="w-16 h-16 mx-auto mb-3 rounded-full bg-neutral-800 flex items-center justify-center text-3xl">🧘‍♂️</span>
                                        <p className="text-sm text-neutral-300 font-semibold">Nenhum treino para {diaAbaAluno}.<br /><span className="text-emerald-400">Dia de Descanso!</span></p>
                                        <p className="text-xs text-neutral-500 mt-1">Recuperar também faz parte do resultado.</p>
                                    </div>
                                );
                            }

                            return [
                                rotinaDoDia.foco ? (
                                    <div key="foco-do-dia" className="bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 border border-emerald-500/20 px-5 py-4 rounded-2xl flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                        <p className="text-xs font-semibold text-emerald-400">Foco de hoje</p>
                                        <p className="text-lg font-bold text-neutral-50 truncate">{rotinaDoDia.foco}</p>
                                        </div>
                                        <span className="shrink-0 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-1 tabular-nums">{rotinaDoDia.exercicios.length} exercícios</span>
                                    </div>
                                ) : null,
                                ...rotinaDoDia.exercicios.map((ex, i) => {
                                    const chaveUnicaExercicio = `${diaAbaAluno}-${i}`;
                                    const estaconcluido = exerciciosConcluidos.includes(chaveUnicaExercicio);
                                    const todasSeriesFeitas = Array.from({ length: ex.series || 0 }).every((_, sIdx) => seriesFeitas[`${diaAbaAluno}-${i}-s${sIdx + 1}`]);
                                    const seriesConcluidas = Array.from({ length: ex.series || 0 }).filter((_, sIdx) => seriesFeitas[`${diaAbaAluno}-${i}-s${sIdx + 1}`]).length;

                                    return (
                                        <div key={i} className={`cartao-app border transition-all duration-300 rounded-3xl overflow-hidden ${estaconcluido || todasSeriesFeitas ? 'border-emerald-500/50' : 'border-white/5'}`}>

                                            {/* CABEÇALHO DO EXERCÍCIO */}
                                            <div className="p-4 flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-3">
                                                        <span className="shrink-0 w-8 h-8 rounded-lg bg-neutral-800 text-neutral-400 text-sm font-bold flex items-center justify-center tabular-nums">{i + 1}</span>
                                                        <h4 className={`font-bold text-lg tracking-tight leading-tight ${estaconcluido || todasSeriesFeitas ? 'text-emerald-400' : 'text-neutral-50'}`}>{nomeExercicio(ex.nome)}</h4>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2 mt-3">
                                                        <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-sm font-bold px-3 py-1.5 rounded-lg tabular-nums">{ex.series} × {ex.reps} <span className="text-xs font-semibold uppercase">Séries × Reps</span></span>
                                                        {ex.descanso && <span className="bg-neutral-800 text-neutral-300 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 tabular-nums"><Timer size={14} /> {ex.descanso}</span>}
                                                        <span className="text-xs font-semibold text-neutral-400 tabular-nums ml-auto">{seriesConcluidas}/{ex.series || 0}</span>
                                                    </div>
                                                </div>

                                                <button type="button" onClick={() => alternarConclusaoExercicio(chaveUnicaExercicio)} aria-label="Concluir exercício" className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all flex-shrink-0 active:scale-95 ${estaconcluido || todasSeriesFeitas ? 'bg-emerald-500 border-emerald-400 text-neutral-950' : 'border-white/10 bg-neutral-800 text-neutral-500 hover:text-neutral-50'}`}><Check size={22} /></button>
                                            </div>

                                            <div className="px-4 pb-4">
                                                {/* BOTÕES DE MARCAR AS SÉRIES */}
                                                <div className="grid grid-cols-4 gap-2">
                                                    {Array.from({ length: ex.series || 0 }).map((_, sIdx) => {
                                                        const numSerie = sIdx + 1;
                                                        const chaveSerie = `${diaAbaAluno}-${i}-s${numSerie}`;
                                                        const isFeita = seriesFeitas[chaveSerie];

                                                        return (
                                                            <button
                                                                key={numSerie}
                                                                type="button"
                                                                onClick={() => marcarSerie(i, numSerie, ex.series, ex.descanso)}
                                                                className={`h-14 rounded-xl flex flex-col items-center justify-center transition-all border active:scale-95 ${isFeita ? 'bg-emerald-500 border-emerald-400 text-neutral-950' : 'bg-neutral-800 border-white/5 text-neutral-300 hover:border-white/20 hover:text-neutral-50'}`}
                                                            >
                                                                <span className="text-xs font-semibold uppercase tracking-wide opacity-80">Série {numSerie}</span>
                                                                {isFeita ? <Check size={18} /> : <span className="text-base font-bold tabular-nums">{numSerie}</span>}
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {/* VÍDEO DE EXECUÇÃO */}
                                                <button type="button" onClick={() => abrirExercicioVisual(ex, setModalGifAberto)} className="mt-3 w-full h-12 bg-neutral-800 hover:bg-neutral-700 border border-white/5 text-neutral-50 text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-[0.98]">
                                                    <Play size={16} className="text-emerald-400" /> Ver GIF
                                                </button>

                                                {ex.obs && <p className="text-sm text-neutral-300 font-medium mt-3 bg-neutral-800/60 border-l-4 border-emerald-500 p-3 rounded-r-xl leading-relaxed"><span className="text-emerald-400 font-semibold uppercase text-xs tracking-wide block mb-1">Dica do Coach:</span> {ex.obs}</p>}

                                                {/* PROGRESSÃO DE CARGA */}
                                                <div className="mt-3">
                                                    {(() => {
                                                        // Busca no histórico do aluno se ele já fez esse exercício antes
                                                        const historicoDoExercicio = alunoLogado?.historicoCargas?.filter(h => h.exercicio === ex.nome) || [];
                                                        // Pega a última carga anotada (se existir), senão começa com 0
                                                        const ultimaCarga = historicoDoExercicio.length > 0
                                                            ? historicoDoExercicio[historicoDoExercicio.length - 1].carga
                                                            : 0;

                                                        return (
                                                            <ControleDeCarga
                                                                exercicioNome={ex.nome}
                                                                cargaUltimoTreino={ultimaCarga}
                                                                alunoId={alunoLogado?.id || alunoLogado?._id}
                                                                API_URL={API_URL} /* 🔥 ISSO FALTAVA AQUI PARA CONECTAR NO BACKEND 🔥 */
                                                                historico={historicoDoExercicio}
                                                            />
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })];
                        })()}
                    </div>

                    {/* HIDRATAÇÃO */}
                    {alunoLogado?.metaAgua && (
                        <div id="aluno-agua" className="cartao-app scroll-mt-4 border border-blue-500/15 p-5 rounded-3xl flex flex-col overflow-hidden relative">
                            <div className="absolute -top-16 -right-16 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
                            <div className="relative flex items-center justify-between gap-3 mb-4">
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-blue-400 flex items-center gap-1.5"><Droplets size={16} /> Hidratação Inteligente</p>
                                    <h3 className="text-2xl font-bold text-neutral-50 mt-1">{alunoLogado.metaAgua}</h3>
                                    <p className="text-xs text-neutral-500">Meta diária</p>
                                </div>
                                {(() => {
                                    // Anel de progresso do dia (sem dados ainda, mostra o copo como antes)
                                    if (!aguaHoje) return <span className="text-4xl opacity-80">🚰</span>;
                                    const pct = Math.min(100, (aguaHoje.ml / (aguaHoje.meta || 1)) * 100);
                                    const r = 28, c = 2 * Math.PI * r;
                                    return (
                                        <div className="relative w-20 h-20 shrink-0" role="img" aria-label={`${Math.round(pct)}% da meta de água`}>
                                            <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
                                                <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" className="stroke-neutral-800" />
                                                <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
                                                    className={`transition-all duration-700 motion-reduce:transition-none ${aguaHoje.metaBatida ? "stroke-emerald-500" : "stroke-blue-500"}`}
                                                    strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} />
                                            </svg>
                                            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-neutral-50 tabular-nums">{Math.round(pct)}%</span>
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* ✅ Contador do dia: o servidor divide o que FALTA pelos avisos restantes */}
                            {aguaHoje && (
                                <div className="relative mb-3">
                                    <div className="flex justify-between items-end mb-1.5">
                                        <p className="text-sm font-semibold text-neutral-50 tabular-nums">Hoje: {litros(aguaHoje.ml)} L <span className="text-neutral-400 font-medium">de {litros(aguaHoje.meta)} L</span></p>
                                        <p className="text-xs font-semibold text-blue-300 tabular-nums">
                                            {aguaHoje.metaBatida ? "🏆 Meta batida!" : `Faltam ${litros(aguaHoje.falta)} L`}
                                        </p>
                                    </div>
                                    <div className="w-full h-2.5 bg-neutral-800 rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full transition-all duration-500 ${aguaHoje.metaBatida ? "bg-emerald-500" : "bg-gradient-to-r from-blue-500 to-sky-400"}`}
                                            style={{ width: `${Math.min(100, (aguaHoje.ml / (aguaHoje.meta || 1)) * 100)}%` }} />
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 mt-4">
                                        <button type="button" onClick={() => registrarAgua(250)} className="h-14 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-neutral-50 font-semibold rounded-2xl text-sm active:scale-95 transition-all flex flex-col items-center justify-center leading-tight"><span>🥛 +250ml</span><span className="text-[10px] font-medium text-blue-300/80">copo</span></button>
                                        <button type="button" onClick={() => registrarAgua(500)} className="h-14 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-neutral-50 font-semibold rounded-2xl text-sm active:scale-95 transition-all flex flex-col items-center justify-center leading-tight"><span>🍶 +500ml</span><span className="text-[10px] font-medium text-blue-300/80">garrafa</span></button>
                                        <button type="button" onClick={() => registrarAgua(-250)} disabled={!aguaHoje.ml} className="h-14 bg-neutral-800 border border-white/5 text-neutral-400 font-semibold rounded-2xl text-xs active:scale-95 transition-all disabled:opacity-40">↩ Desfazer</button>
                                    </div>
                                    <p className="text-xs text-neutral-500 font-medium mt-3 leading-relaxed">Marque sempre que beber. Se você adiantar, os próximos avisos pedem menos; se bater a meta, eles param até amanhã.</p>
                                </div>
                            )}

                            {/* Formulário de Configuração das Notificações */}
                            <details className="border-t border-white/5 pt-3 group/lembretes">
                                <summary className="cursor-pointer list-none flex items-center justify-between h-12 text-sm font-semibold text-neutral-50">
                                    <span className="flex items-center gap-2"><Bell size={16} className="text-blue-400" /> Configurar Alerta no Celular</span>
                                    <ChevronRight size={16} className="text-neutral-400 transition-transform group-open/lembretes:rotate-90" />
                                </summary>

                                <div className="grid grid-cols-2 gap-3 mb-4 mt-2">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-semibold text-neutral-400 uppercase ml-1">Início (Hora)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="23"
                                            className="w-full h-12 bg-neutral-800 border border-white/5 px-3 rounded-xl text-base font-bold tabular-nums text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 text-center transition-colors"
                                            value={configAgua.horaInicio}
                                            onChange={e => setConfigAgua({ ...configAgua, horaInicio: e.target.value })}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-semibold text-neutral-400 uppercase ml-1">Fim (Hora)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="23"
                                            className="w-full h-12 bg-neutral-800 border border-white/5 px-3 rounded-xl text-base font-bold tabular-nums text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 text-center transition-colors"
                                            value={configAgua.horaFim}
                                            onChange={e => setConfigAgua({ ...configAgua, horaFim: e.target.value })}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-semibold text-neutral-400 uppercase ml-1">Intervalo</label>
                                        <select
                                            className="w-full h-12 bg-neutral-800 border border-white/5 px-3 rounded-xl text-sm font-semibold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 text-center transition-colors cursor-pointer"
                                            value={configAgua.intervaloHoras}
                                            onChange={e => setConfigAgua({ ...configAgua, intervaloHoras: e.target.value })}
                                        >
                                            <option value="1">1 em 1h</option>
                                            <option value="2">2 em 2h</option>
                                            <option value="3">3 em 3h</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-semibold text-neutral-400 uppercase ml-1">Frequência</label>
                                        <select
                                            className="w-full h-12 bg-neutral-800 border border-white/5 px-3 rounded-xl text-sm font-semibold text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 text-center transition-colors cursor-pointer"
                                            value={configAgua.tipoFrequencia}
                                            onChange={e => setConfigAgua({ ...configAgua, tipoFrequencia: e.target.value })}
                                        >
                                            <option value="Diário">Apenas Hoje</option>
                                            <option value="Mensal">Mensal</option>
                                            <option value="Definitivo">Fixo</option>
                                        </select>
                                    </div>
                                </div>

                                {(() => {
                                    const previa = previaLembretes(alunoLogado.metaAgua, configAgua);
                                    if (!previa) return null;
                                    return (
                                        <div className="bg-neutral-800/60 border border-blue-500/20 rounded-xl p-3 mb-3">
                                            <p className="text-sm font-semibold text-neutral-50 tabular-nums">📊 {previa.avisos} avisos de ~{previa.ml}ml para bater {litros(metaAguaEmMl(alunoLogado.metaAgua))} L</p>
                                            <p className="text-xs font-medium text-neutral-400 mt-1 tabular-nums">Horários: {previa.lista.join(" · ")}</p>
                                        </div>
                                    );
                                })()}

                                <button
                                    type="button"
                                    onClick={() => ativarAlertasAgua()}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm uppercase tracking-wide transition-colors active:scale-95 flex justify-center items-center gap-2"
                                >
                                    <span>🔔</span> {configAgua.ativo ? "Salvar Horários" : "Ativar Alertas"}
                                </button>
                                {configAgua.ativo && (
                                    <button type="button" onClick={desativarAlertasAgua} className="w-full mt-1 h-12 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-neutral-50 transition-colors">
                                        Desativar lembretes
                                    </button>
                                )}
                            </details>
                        </div>
                    )}

                    {/* DIETA */}
                    {alunoLogado?.dietaPrescrita && alunoLogado.dietaPrescrita.length > 0 && (
                        <div id="aluno-dieta" className="cartao-app scroll-mt-4 border border-white/5 p-5 rounded-3xl space-y-3">
                            <div className="flex items-center gap-3">
                                <span className="w-10 h-10 shrink-0 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400"><Utensils size={18} /></span>
                                <div className="min-w-0">
                                    <p className="text-base font-semibold text-neutral-50 leading-tight">Seu Plano Alimentar</p>
                                    <p className="text-xs text-neutral-500 mt-0.5">{alunoLogado.dietaPrescrita.length} refeições · toque para ver as opções</p>
                                </div>
                            </div>
                            {/* ✅ NOVO: metas do dia calculadas pela IA (calorias e macros) */}
                            {alunoLogado.resumoIA?.calorias > 0 && (
                                <div className="grid grid-cols-4 gap-2 text-center">
                                    {[
                                        ["Kcal/dia", alunoLogado.resumoIA.calorias],
                                        ["Proteína", `${alunoLogado.resumoIA.macros?.proteinas ?? "-"}g`],
                                        ["Carbo", `${alunoLogado.resumoIA.macros?.carboidratos ?? "-"}g`],
                                        ["Gordura", `${alunoLogado.resumoIA.macros?.gorduras ?? "-"}g`],
                                    ].map(([rotulo, valor]) => (
                                        <div key={rotulo} className="min-w-0 bg-neutral-800/60 border border-white/5 rounded-xl px-1 py-2.5">
                                            <p className="text-sm font-bold tabular-nums text-neutral-50">{valor}</p>
                                            <p className="text-[10px] font-medium text-neutral-400 mt-0.5">{rotulo}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <AvisoAjuste ajuste={alunoLogado.resumoIA?.ajusteObjetivo} />
                            <div className="space-y-2">
                                {alunoLogado.dietaPrescrita.map((ref, idx) => (
                                    <details key={idx} open={idx === 0} className="bg-neutral-800/60 border border-white/5 rounded-2xl group/refeicao">
                                        <summary className="cursor-pointer list-none min-h-12 px-4 py-2 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-neutral-50 uppercase tracking-tight">{ref.refeicao}</p>
                                                {ref.horarioFoco && <p className="text-xs font-medium text-emerald-400 mt-0.5">{ref.horarioFoco}</p>}
                                            </div>
                                            <ChevronRight size={16} className="shrink-0 text-neutral-400 transition-transform group-open/refeicao:rotate-90" />
                                        </summary>
                                        {/* ✅ Mostra as 3 opções da IA (antes só lia "itens", que ficava vazio) */}
                                        <ul className="space-y-2 px-3 pb-3">
                                            {opcoesDaRefeicao(ref).map((opcao, i) => (
                                                <li key={i} className="text-sm font-medium text-neutral-300 leading-relaxed bg-neutral-900 border border-white/5 rounded-xl p-3">{opcao}</li>
                                            ))}
                                        </ul>
                                    </details>
                                ))}
                            </div>
                            {alunoLogado.resumoIA?.dicas?.length > 0 && (
                                <details className="bg-neutral-800/60 border border-white/5 rounded-2xl group/dicas">
                                    <summary className="cursor-pointer list-none min-h-12 px-4 flex items-center justify-between gap-3">
                                        <p className="text-sm font-semibold text-neutral-200">💡 Dicas para seguir o plano</p>
                                        <ChevronRight size={16} className="shrink-0 text-neutral-400 transition-transform group-open/dicas:rotate-90" />
                                    </summary>
                                    <ul className="list-disc space-y-1.5 pl-8 pr-4 pb-4 text-sm text-neutral-300 leading-relaxed">
                                        {alunoLogado.resumoIA.dicas.map((dica, i) => <li key={i}>{dica}</li>)}
                                    </ul>
                                </details>
                            )}
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl text-center">
                                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-400 mb-1 flex items-center justify-center gap-2"><ShoppingBasket size={16} /> Facilite sua Dieta!</p>
                                <p className="text-sm font-medium text-neutral-300 mb-3 leading-relaxed">Peça as carnes, frutas e verduras do seu plano sem sair de casa e sem perder o foco na semana.</p>
                                <a href="https://hortilife-praticidade.kyte.site/pt-BR" target="_blank" rel="noopener noreferrer" className="w-full h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold rounded-xl text-sm uppercase tracking-wide transition-colors active:scale-95 flex items-center justify-center">
                                    👉 Pedir na Hortilife
                                </a>
                            </div>
                        </div>
                    )}

                    {/* CRONÔMETRO DE DESCANSO */}
                    {timerDescanso > 0 && (
                        <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] inset-x-4 max-w-md mx-auto bg-neutral-900 border border-emerald-500/40 text-neutral-50 p-3 rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.6)] flex items-center gap-3 z-50">
                            <div className="pl-2 min-w-[5.5rem]">
                                <p className="text-xs uppercase tracking-wide font-semibold text-emerald-400 leading-none mb-1 flex items-center gap-1"><Timer size={14} /> Descanso</p>
                                <p className="text-3xl font-bold tabular-nums leading-none">{timerDescanso}s</p>
                            </div>
                            <div className="flex-1 flex items-center justify-end gap-2">
                                <button type="button" onClick={() => setTimerDescanso((prev) => Math.max(prev - 15, 0))} aria-label="Reduzir 15 segundos" className="h-12 w-12 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-xs font-bold tabular-nums active:scale-95 transition-all">-15</button>
                                <button type="button" onClick={() => setTimerAtivo(!timerAtivo)} aria-label={timerAtivo ? "Pausar" : "Retomar"} className="h-12 w-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 rounded-xl flex items-center justify-center active:scale-95 transition-all">{timerAtivo ? <Pause size={20} /> : <Play size={20} />}</button>
                                <button type="button" onClick={() => setTimerDescanso((prev) => prev + 15)} aria-label="Adicionar 15 segundos" className="h-12 w-12 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-xs font-bold tabular-nums active:scale-95 transition-all">+15</button>
                                <button type="button" onClick={() => { setTimerAtivo(false); setTimerDescanso(0); }} aria-label="Fechar cronômetro" className="h-12 w-12 bg-neutral-800 hover:bg-red-500/20 hover:text-red-400 rounded-xl flex items-center justify-center active:scale-95 transition-all"><X size={18} /></button>
                            </div>
                        </div>
                    )}

                    {/* MODAL LIMPO E INTELIGENTE COM SUPORTE A 2 VÍDEOS */}
                    {modalGifAberto && (
                        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setModalGifAberto(null)}>
                            <div className="janela-app w-full max-w-sm bg-[#16171d] border-2 border-sky-500/50 rounded-3xl shadow-[0_0_40px_rgba(14,165,233,0.3)] relative" onClick={e => e.stopPropagation()}>
                                <button onClick={() => setModalGifAberto(null)} className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/60 hover:bg-red-500 text-white rounded-xl flex items-center justify-center text-sm font-black transition-colors border border-neutral-600 hover:border-red-400">✕</button>
                                <div className="p-6 bg-gradient-to-r from-[#1c1d26] to-[#16171d] border-b-2 border-neutral-800">
                                    {/* Adicionado a interrogação por segurança: */}
                                    <h3 className="font-black text-white uppercase text-lg pr-12 tracking-tight leading-tight">{nomeExercicio(modalGifAberto?.nome)}</h3>
                                </div>

                                {/* Adicionamos flex-col e gap-4 para os vídeos ficarem alinhados um embaixo do outro */}
                                <div className="w-full bg-[#0d0e12] flex flex-col justify-center p-6 min-h-[300px] items-center gap-4">

                                    {/* LÊ A URL E DECIDE SOZINHO O QUE MOSTRAR */}
                                    {modalGifAberto?.url?.includes('.mp4') ? (
                                        <>
                                            {/* Vídeo Principal */}
                                            <video
                                                src={modalGifAberto.url}
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                                className="max-w-full w-full rounded-xl shadow-2xl border-2 border-sky-500/30 object-cover"
                                            />

                                            {/* Vídeo Secundário (Só aparece se o arquivo -2 existir lá no visual.js) */}
                                            {modalGifAberto.url2 && (
                                                <video
                                                    src={modalGifAberto.url2}
                                                    autoPlay
                                                    loop
                                                    muted
                                                    playsInline
                                                    className="max-w-full w-full rounded-xl shadow-2xl border-2 border-neutral-700 object-cover mt-2"
                                                />
                                            )}
                                        </>
                                    ) : (
                                        <img
                                            src={modalGifAberto?.url}
                                            alt={nomeExercicio(modalGifAberto?.nome)}
                                            className="max-w-full rounded-xl shadow-2xl border-2 border-neutral-800"
                                        />
                                    )}

                                </div>
                            </div>
                        </div>
                    )}

                    {modalFeedbackAberto && (
                        <div className="fixed inset-0 z-[999] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalFeedbackAberto(false)}>
                            {/* 🔥 A CORREÇÃO ESTÁ AQUI NA DIV ABAIXO (Adicionado max-h-[95vh] e overflow-y-auto) */}
                            <div className="w-full max-w-md bg-[#16171d] border-2 border-emerald-500/40 rounded-[2rem] p-6 md:p-8 shadow-[0_0_50px_rgba(16,185,129,0.2)] relative max-h-[95vh] overflow-y-auto custom-scrollbar" onClick={e => e.stopPropagation()}>

                                <button onClick={() => setModalFeedbackAberto(false)} className="absolute top-5 right-5 text-neutral-500 font-black hover:text-white bg-[#0d0e12] border border-neutral-700 w-10 h-10 rounded-xl flex items-center justify-center transition-colors z-10">✕</button>
                                <div className="text-center mb-8 pt-2">
                                    <span className="text-6xl mb-4 block drop-shadow-lg">🔥</span>
                                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">Treino Concluído!</h3>
                                    <p className="text-xs text-emerald-400 font-black uppercase tracking-widest mt-2 bg-emerald-500/10 inline-block px-3 py-1 rounded border border-emerald-500/20">Dê o feedback para seu treinador</p>
                                </div>

                                <form onSubmit={confirmarCheckinComFeedback} className="space-y-6">
                                    <div className="bg-[#0d0e12] p-5 rounded-2xl border border-neutral-800">
                                        <label className="text-xs font-black uppercase text-neutral-300 block mb-3 text-center">Qual foi a Intensidade?</label>
                                        <div className="grid grid-cols-2 gap-3">
                                            {["Leve 🟢", "Moderado 🟡", "Intenso 🔴", "Extremo ☠️"].map(nivel => (
                                                <button key={nivel} type="button" onClick={() => setFeedbackTreino({ ...feedbackTreino, intensidade: nivel })} className={`py-4 rounded-xl text-xs font-black uppercase transition-all border-2 ${feedbackTreino.intensidade === nivel ? 'bg-orange-600 border-orange-500 text-white shadow-[0_5px_15px_rgba(249,115,22,0.3)] scale-105' : 'bg-[#16171d] border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:bg-neutral-800'}`}>
                                                    {nivel.split(" ")[0]}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-[#0d0e12] p-5 rounded-2xl border border-neutral-800">
                                        <label className="text-xs font-black uppercase text-neutral-300 block mb-3 text-center">E os Pesos / Cargas?</label>
                                        <div className="grid grid-cols-3 gap-3">
                                            {["Pouca ⬇️", "Na medida ✅", "Pesado ⬆️"].map(peso => (
                                                <button key={peso} type="button" onClick={() => setFeedbackTreino({ ...feedbackTreino, carga: peso })} className={`py-4 rounded-xl text-[10px] font-black uppercase transition-all border-2 ${feedbackTreino.carga === peso ? 'bg-blue-600 border-blue-500 text-white shadow-[0_5px_15px_rgba(37,99,235,0.3)] scale-105' : 'bg-[#16171d] border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:bg-neutral-800'}`}>
                                                    {peso.split(" ")[0]}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-black uppercase text-neutral-400 block mb-2 pl-1">Observações (Opcional)</label>
                                        <textarea
                                            placeholder="Descreva dores, se aumentou carga ou como se sentiu hoje..."
                                            className="w-full bg-[#0d0e12] border-2 border-neutral-700 p-4 rounded-2xl text-sm font-bold text-white outline-none focus:border-emerald-500/60 h-28 resize-none placeholder-neutral-600 transition-colors"
                                            value={feedbackTreino.comentario}
                                            onChange={e => setFeedbackTreino({ ...feedbackTreino, comentario: e.target.value })}
                                        />
                                    </div>

                                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-5 rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-[0_10px_25px_rgba(16,185,129,0.3)] mt-4 active:scale-95 flex justify-center items-center gap-2">
                                        <span>✓</span> Registrar e Enviar
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* 📸 NOVO MODAL: CARD DE COMPARTILHAMENTO DO INSTAGRAM */}
                    {modalShareAberto && dadosShare && (
                        <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-md flex items-center justify-center p-6" onClick={() => setModalShareAberto(false)}>
                            <div className="janela-app w-full max-w-[340px] bg-gradient-to-br from-neutral-900 to-[#0d0e12] border-2 border-emerald-500/40 rounded-[2rem] p-6 md:p-8 relative shadow-[0_0_60px_rgba(16,185,129,0.3)] flex flex-col items-center" onClick={e => e.stopPropagation()}>
                                <button onClick={() => setModalShareAberto(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-white font-black bg-neutral-800 w-10 h-10 rounded-xl flex items-center justify-center z-10 border border-neutral-700">✕</button>

                                {/* O "Story" Card que o aluno vai printar/compartilhar */}
                                <div id="instagram-card" className="w-full aspect-[9/16] bg-gradient-to-b from-emerald-900/30 to-[#0d0e12] border-2 border-emerald-500/30 rounded-[2rem] flex flex-col items-center justify-between p-6 md:p-8 relative overflow-hidden mb-8 shadow-inner">
                                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-blue-500"></div>
                                    <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl"></div>
                                    <div className="absolute -left-10 top-1/4 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl"></div>

                                    <div className="text-center w-full mt-6 z-10">
                                        <p className="text-[11px] font-mono font-black text-emerald-400 uppercase tracking-widest mb-1.5 bg-[#0d0e12] inline-block px-3 py-1 rounded-lg border border-emerald-500/20">Treino Fit App</p>
                                        <h3 className="text-4xl font-black text-white uppercase italic tracking-tighter drop-shadow-lg mt-3">TREINO<br />PAGO!</h3>
                                        <p className="text-sm font-bold text-neutral-400 mt-2">{dadosShare.data}</p>
                                    </div>

                                    <div className="w-full space-y-4 my-auto z-10">
                                        <div className="bg-[#16171d]/90 backdrop-blur-md border border-neutral-600/50 p-4 rounded-xl text-center shadow-lg">
                                            <p className="text-[10px] uppercase text-neutral-400 font-black mb-1">Foco de Hoje</p>
                                            <p className="text-base font-black text-white uppercase">{dadosShare.treino}</p>
                                        </div>
                                        <div className="flex gap-3">
                                            <div className="flex-1 bg-[#16171d]/90 backdrop-blur-md border border-neutral-600/50 p-4 rounded-xl text-center shadow-lg">
                                                <p className="text-[10px] uppercase text-neutral-400 font-black mb-1">Intensidade</p>
                                                <p className="text-sm font-black text-emerald-400 uppercase truncate">{dadosShare.intensidade.split(" ")[0]}</p>
                                            </div>
                                            <div className="flex-1 bg-[#16171d]/90 backdrop-blur-md border border-neutral-600/50 p-4 rounded-xl text-center shadow-lg">
                                                <p className="text-[10px] uppercase text-neutral-400 font-black mb-1">Carga</p>
                                                <p className="text-sm font-black text-blue-400 uppercase truncate">{dadosShare.carga.split(" ")[0]}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="w-full text-center mb-4 z-10">
                                        <div className="w-16 h-16 bg-neutral-900 rounded-full mx-auto mb-3 border-4 border-emerald-500 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                                            💪
                                        </div>
                                        <p className="text-[10px] uppercase font-black text-neutral-400 tracking-widest bg-[#0d0e12] inline-block px-2 py-0.5 rounded border border-neutral-800 mb-1">Treinador</p>
                                        <p className="text-base font-black text-white">{dadosShare.nomePersonal}</p>
                                    </div>
                                </div>

                                <button type="button" onClick={async () => {
                                    try {
                                        const cardElement = document.getElementById('instagram-card');
                                        if (!cardElement) return;

                                        const blob = await toBlob(cardElement, {
                                            backgroundColor: '#0d0e12',
                                            pixelRatio: 3
                                        });

                                        if (!blob) return alert("Erro ao gerar imagem.");

                                        const file = new File([blob], 'meu-treino-treino-fit.png', { type: 'image/png' });

                                        if (navigator.canShare && navigator.canShare({ files: [file] })) {
                                            await navigator.share({
                                                files: [file],
                                                title: 'Treino Concluído!',
                                                text: `Mais um treino pago! 💪 Treinador: ${dadosShare.nomePersonal}`
                                            });
                                        } else {
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement('a');
                                            a.href = url;
                                            a.download = 'treino-pago-treinofit.png';
                                            document.body.appendChild(a);
                                            a.click();
                                            document.body.removeChild(a);
                                            URL.revokeObjectURL(url);
                                            alert("Imagem salva na sua galeria! Agora é só postar nos Stories 📸");
                                        }

                                    } catch (err) {
                                        console.error("Erro ao gerar/compartilhar imagem", err);
                                        alert("Erro ao preparar a imagem para o Instagram.");
                                    }
                                }} className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-black py-5 rounded-2xl text-sm uppercase tracking-widest transition-all shadow-[0_15px_40px_rgba(16,185,129,0.4)] active:scale-95 flex items-center justify-center gap-3">
                                    <span className="text-xl">📸</span> Compartilhar no Insta
                                </button>
                            </div>
                        </div>
                    )}


                    {/* 📱 BARRA INFERIOR DO PORTAL: atalhos para as seções desta mesma tela */}
                    <nav aria-label="Atalhos do portal" className="fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.06] bg-[#0b0c10]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
                        <div className="w-full max-w-md mx-auto flex px-2 [&>button]:flex-1">
                            {[
                                { id: "aluno-treino", rotulo: "Treino", Icone: Dumbbell },
                                alunoLogado?.metaAgua ? { id: "aluno-agua", rotulo: "Água", Icone: Droplets } : null,
                                alunoLogado?.dietaPrescrita?.length > 0 ? { id: "aluno-dieta", rotulo: "Dieta", Icone: Utensils } : null,
                                { id: "avaliacao", rotulo: "Avaliação", Icone: ClipboardList, acao: () => setModalAvaliacaoAluno(true) },
                            ].filter(Boolean).map(({ id, rotulo, Icone, acao }) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => acao ? acao() : document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })}
                                    className="group h-16 flex flex-col items-center justify-center gap-1 text-neutral-400 hover:text-emerald-400 active:text-emerald-400 transition-colors"
                                >
                                    <span className="h-8 w-12 rounded-full flex items-center justify-center transition-all duration-300 group-active:scale-90 group-active:bg-emerald-500/15">
                                        {createElement(Icone, { size: 20 })}
                                    </span>
                                    <span className="text-[11px] font-semibold leading-none">{rotulo}</span>
                                </button>
                            ))}
                        </div>
                    </nav>

                    {modalAvaliacaoAluno && renderModalAvaliacao(alunoLogado, () => setModalAvaliacaoAluno(false))}

                    {/* ✅ MODAL ONBOARDING DE NOTIFICAÇÃO RENDERIZADO AQUI NO FINAL DO MAIN */}
                    {mostrarOnboardingNotificacao && (
                        <OnboardingNotificacao
                            aoPermitir={() => ativarAlertasAgua({ silencioso: true })}
                            aoConcluir={() => setMostrarOnboardingNotificacao(false)}
                        />
                    )}

                </main>
            </div>
        );
    }

    return <div className="text-white text-center p-10 bg-[#0d0e12] min-h-screen font-black text-xl uppercase tracking-widest flex items-center justify-center">Carregando Plataforma...</div>;
}



export default App;