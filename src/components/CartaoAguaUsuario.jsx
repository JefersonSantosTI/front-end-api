import { useCallback, useEffect, useState } from "react";
import { Bell, ChevronRight, Droplets } from "lucide-react";
import { API_URL, VAPID_PUBLIC_KEY } from "../config";
import { litros, metaAguaEmMl, previaLembretes, urlBase64ToUint8Array } from "./lembreteAgua";

// =========================================================
// 💧 HIDRATAÇÃO DO USUÁRIO FINAL (somente plano pago)
// Mesmo funcionamento do cartão do aluno do personal: contador do dia e
// lembretes no celular. No plano grátis aparece bloqueado com o convite ao
// upgrade. O servidor também confere o plano e responde 403 se não for pago.
// =========================================================

const CONFIG_PADRAO = { ativo: false, horaInicio: 8, horaFim: 22, intervaloHoras: 2, tipoFrequencia: "Definitivo" };
const RAIO = 28;
const VOLTA = 2 * Math.PI * RAIO;

const classeCampo = "w-full h-12 bg-neutral-800 border border-white/5 px-3 rounded-xl text-neutral-50 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 text-center transition-colors";
const classeRotulo = "text-xs font-semibold text-neutral-400 uppercase ml-1";
const classeBeber = "h-14 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-neutral-50 font-semibold rounded-2xl text-sm active:scale-95 transition-all flex flex-col items-center justify-center leading-tight";

// Pede permissão e devolve a assinatura deste aparelho, ou { aviso } explicando o que falta
const assinarNotificacoes = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
        return {
            aviso: /iphone|ipad|ipod/i.test(navigator.userAgent)
                ? "📱 No iPhone, as notificações só funcionam com o app instalado:\nToque em Compartilhar → \"Adicionar à Tela de Início\", abra o Treino Fit pelo ícone e ative de novo."
                : "Seu navegador não suporta notificações. Tente pelo Chrome."
        };
    }
    if (!VAPID_PUBLIC_KEY) return { aviso: "Chave de notificação não configurada (VITE_VAPID_PUBLIC_KEY)." };

    const permissao = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permissao !== "granted") {
        return { aviso: "🔕 As notificações estão bloqueadas. Libere nas configurações do navegador (cadeado ao lado do endereço) e tente de novo." };
    }
    const registro = await navigator.serviceWorker.ready;
    const assinatura = (await registro.pushManager.getSubscription()) || (await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    }));
    return { assinatura: assinatura.toJSON() };
};

const CartaoBloqueado = ({ aoPedirUpgrade }) => (
    <button
        type="button"
        style={{ "--i": 2 }}
        onClick={aoPedirUpgrade}
        className="entrada cartao-app relative w-full text-left border border-blue-500/15 hover:border-blue-500/40 p-5 rounded-3xl overflow-hidden active:scale-[0.98] transition-all"
    >
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Droplets size={20} />
            </div>
            <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 mb-1.5 text-[11px] font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20 px-2 py-0.5 rounded-full">🔒 Exclusivo do plano Premium</span>
                <p className="text-base font-semibold text-neutral-50 leading-tight">Hidratação Inteligente</p>
                <p className="text-xs text-neutral-400 mt-0.5">Receba avisos no celular e bata sua meta de água todo dia</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-neutral-400" />
        </div>
    </button>
);

const CartaoLiberado = ({ whatsapp, aoPerderPlano }) => {
    const [metaAgua, setMetaAgua] = useState("");
    const [agua, setAgua] = useState(null); // { ml, meta, falta, metaBatida }
    const [config, setConfig] = useState(CONFIG_PADRAO);
    const [falhou, setFalhou] = useState(false);
    const [salvando, setSalvando] = useState(false);

    const chamar = useCallback(async (caminho = "", metodo = "GET", corpo) => {
        const r = await fetch(`${API_URL}/usuarios/${String(whatsapp).replace(/\D/g, "")}/agua${caminho}`, {
            method: metodo,
            ...(corpo && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) })
        });
        const dados = await r.json().catch(() => ({}));
        if (r.status === 403) aoPerderPlano(); // plano venceu: o painel relê a conta e volta a mostrar o cadeado
        if (!r.ok) throw new Error(dados.erro || "Não deu certo agora. Tente de novo em instantes.");
        return dados;
    }, [whatsapp, aoPerderPlano]);

    // comConfig: false ao voltar para o app, para não apagar um horário que a pessoa está editando
    const carregar = useCallback(async ({ comConfig = true } = {}) => {
        try {
            const dados = await chamar();
            setMetaAgua(dados.metaAgua);
            setAgua(dados.agua);
            if (comConfig) setConfig(dados.lembrete);
            setFalhou(false);
        } catch { setFalhou(true); }
    }, [chamar]);

    useEffect(() => {
        carregar();
        const aoVoltar = () => { if (document.visibilityState === "visible") carregar({ comConfig: false }); };
        const doServiceWorker = (ev) => { if (ev.data?.tipo === "agua-atualizada") setAgua(ev.data.agua); };
        document.addEventListener("visibilitychange", aoVoltar);
        navigator.serviceWorker?.addEventListener("message", doServiceWorker);
        return () => {
            document.removeEventListener("visibilitychange", aoVoltar);
            navigator.serviceWorker?.removeEventListener("message", doServiceWorker);
        };
    }, [carregar]);

    const beber = async (ml) => {
        // atualiza na hora (sem esperar o servidor) e confirma depois
        setAgua(atual => {
            const total = Math.max(atual.ml + ml, 0);
            return { ...atual, ml: total, falta: Math.max(atual.meta - total, 0), metaBatida: total >= atual.meta };
        });
        try { setAgua(await chamar("/bebi", "POST", { ml })); }
        catch { carregar({ comConfig: false }); }
    };

    const salvar = async (ativo) => {
        setSalvando(true);
        try {
            let subscription;
            if (ativo) {
                const { aviso, assinatura } = await assinarNotificacoes();
                if (aviso) return alert(aviso);
                subscription = assinatura;
            }
            const { lembrete } = await chamar("", "PUT", { ...config, ativo, subscription });
            setConfig(lembrete);
            if (!ativo) return alert("🔕 Lembretes de água desativados.");
            const previa = previaLembretes(metaAgua, lembrete);
            alert(`✅ Lembretes ativados! ${previa.avisos} avisos de ~${previa.ml}ml das ${lembrete.horaInicio}h às ${lembrete.horaFim}h, a cada ${lembrete.intervaloHoras}h.\n\nToque em "Bebi" (no app ou na notificação) sempre que beber: os próximos avisos se ajustam ao que falta.`);
        } catch (e) {
            console.error("Erro ao salvar lembrete de água:", e);
            alert(e.message || "Não conseguimos salvar o lembrete. Tente de novo em instantes.");
        } finally { setSalvando(false); }
    };

    const mudar = (campo) => (e) => setConfig(atual => ({ ...atual, [campo]: e.target.value }));
    const pct = agua ? Math.min(100, (agua.ml / (agua.meta || 1)) * 100) : 0;
    const previa = previaLembretes(metaAgua, config);

    return (
        <section style={{ "--i": 2 }} aria-label="Hidratação" className="entrada cartao-app relative border border-blue-500/15 p-5 rounded-3xl overflow-hidden">
            <div className="absolute -top-16 -right-16 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="relative flex items-center justify-between gap-3 mb-4">
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-blue-400 flex items-center gap-1.5"><Droplets size={16} /> Hidratação Inteligente</p>
                    <p className="text-2xl font-bold text-neutral-50 mt-1 tabular-nums">{metaAgua || "--"}</p>
                    <p className="text-xs text-neutral-500">Meta diária</p>
                </div>
                {agua && (
                    <div className="relative w-20 h-20 shrink-0" role="img" aria-label={`${Math.round(pct)}% da meta de água`}>
                        <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
                            <circle cx="36" cy="36" r={RAIO} fill="none" strokeWidth="7" className="stroke-neutral-800" />
                            <circle cx="36" cy="36" r={RAIO} fill="none" strokeWidth="7" strokeLinecap={pct > 0 ? "round" : "butt"}
                                className={`transition-all duration-700 motion-reduce:transition-none ${agua.metaBatida ? "stroke-emerald-500" : "stroke-blue-500"}`}
                                strokeDasharray={VOLTA} strokeDashoffset={VOLTA - (VOLTA * pct) / 100} />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-neutral-50 tabular-nums">{Math.round(pct)}%</span>
                    </div>
                )}
            </div>

            {!agua && (falhou ? (
                <button type="button" onClick={() => carregar()} className="relative w-full h-12 bg-neutral-800 border border-white/5 rounded-xl text-sm font-semibold text-neutral-50 active:scale-95 transition-all">
                    Não carregou. Tentar de novo
                </button>
            ) : (
                <p className="relative text-sm text-neutral-400">Carregando sua água de hoje...</p>
            ))}

            {agua && (
                <>
                    <div className="relative mb-3">
                        <div className="flex justify-between items-end mb-1.5">
                            <p className="text-sm font-semibold text-neutral-50 tabular-nums">Hoje: {litros(agua.ml)} L <span className="text-neutral-400 font-medium">de {litros(agua.meta)} L</span></p>
                            <p className="text-xs font-semibold text-blue-300 tabular-nums">{agua.metaBatida ? "🏆 Meta batida!" : `Faltam ${litros(agua.falta)} L`}</p>
                        </div>
                        <div className="w-full h-2.5 bg-neutral-800 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-500 ${agua.metaBatida ? "bg-emerald-500" : "bg-gradient-to-r from-blue-500 to-sky-400"}`} style={{ width: `${pct}%` }} />
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-4">
                            <button type="button" onClick={() => beber(250)} className={classeBeber}><span>🥛 +250ml</span><span className="text-[10px] font-medium text-blue-300/80">copo</span></button>
                            <button type="button" onClick={() => beber(500)} className={classeBeber}><span>🍶 +500ml</span><span className="text-[10px] font-medium text-blue-300/80">garrafa</span></button>
                            <button type="button" onClick={() => beber(-250)} disabled={!agua.ml} className="h-14 bg-neutral-800 border border-white/5 text-neutral-400 font-semibold rounded-2xl text-xs active:scale-95 transition-all disabled:opacity-40">↩ Desfazer</button>
                        </div>
                        <p className="text-xs text-neutral-500 font-medium mt-3 leading-relaxed">Marque sempre que beber. Se você adiantar, os próximos avisos pedem menos; se bater a meta, eles param até amanhã.</p>
                    </div>

                    <details className="relative border-t border-white/5 pt-3 group/lembretes">
                        <summary className="cursor-pointer list-none flex items-center justify-between h-12 text-sm font-semibold text-neutral-50">
                            <span className="flex items-center gap-2">
                                <Bell size={16} className="text-blue-400" /> Configurar Alerta no Celular
                                {config.ativo && <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">Ativo</span>}
                            </span>
                            <ChevronRight size={16} className="text-neutral-400 transition-transform group-open/lembretes:rotate-90" />
                        </summary>

                        <div className="grid grid-cols-2 gap-3 mb-4 mt-2">
                            <label className="flex flex-col gap-1">
                                <span className={classeRotulo}>Início (Hora)</span>
                                <input type="number" min="0" max="23" className={`${classeCampo} text-base font-bold tabular-nums`} value={config.horaInicio} onChange={mudar("horaInicio")} />
                            </label>
                            <label className="flex flex-col gap-1">
                                <span className={classeRotulo}>Fim (Hora)</span>
                                <input type="number" min="0" max="23" className={`${classeCampo} text-base font-bold tabular-nums`} value={config.horaFim} onChange={mudar("horaFim")} />
                            </label>
                            <label className="flex flex-col gap-1">
                                <span className={classeRotulo}>Intervalo</span>
                                <select className={`${classeCampo} text-sm font-semibold cursor-pointer`} value={config.intervaloHoras} onChange={mudar("intervaloHoras")}>
                                    <option value="1">1 em 1h</option>
                                    <option value="2">2 em 2h</option>
                                    <option value="3">3 em 3h</option>
                                </select>
                            </label>
                            <label className="flex flex-col gap-1">
                                <span className={classeRotulo}>Frequência</span>
                                <select className={`${classeCampo} text-sm font-semibold cursor-pointer`} value={config.tipoFrequencia} onChange={mudar("tipoFrequencia")}>
                                    <option value="Diário">Apenas Hoje</option>
                                    <option value="Mensal">Mensal</option>
                                    <option value="Definitivo">Fixo</option>
                                </select>
                            </label>
                        </div>

                        {previa && (
                            <div className="bg-neutral-800/60 border border-blue-500/20 rounded-xl p-3 mb-3">
                                <p className="text-sm font-semibold text-neutral-50 tabular-nums">📊 {previa.avisos} avisos de ~{previa.ml}ml para bater {litros(metaAguaEmMl(metaAgua))} L</p>
                                <p className="text-xs font-medium text-neutral-400 mt-1 tabular-nums">Horários: {previa.lista.join(" · ")}</p>
                            </div>
                        )}

                        <button type="button" disabled={salvando} onClick={() => salvar(true)} className="w-full h-12 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold rounded-xl text-sm uppercase tracking-wide transition-colors active:scale-95 flex justify-center items-center gap-2">
                            <span>🔔</span> {salvando ? "Salvando..." : config.ativo ? "Salvar Horários" : "Ativar Alertas"}
                        </button>
                        {config.ativo && (
                            <button type="button" disabled={salvando} onClick={() => salvar(false)} className="w-full mt-1 h-12 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-neutral-50 transition-colors">
                                Desativar lembretes
                            </button>
                        )}
                    </details>
                </>
            )}
        </section>
    );
};

export default function CartaoAguaUsuario({ whatsapp, isVip, aoPedirUpgrade, aoPerderPlano }) {
    return isVip
        ? <CartaoLiberado whatsapp={whatsapp} aoPerderPlano={aoPerderPlano} />
        : <CartaoBloqueado aoPedirUpgrade={aoPedirUpgrade} />;
}
