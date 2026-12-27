import { useState, useEffect, useRef } from "react";
import ListaMessagens from "../components/ListaMessagens";
import ChatBox from "../components/ChatBox";
import { api } from "../services/api";

// eslint-disable-next-line no-unused-vars
const ChatReceitas = ({ whatsapp, isVip, aoPedirUpgrade, aoAtualizarPerfil, setTreinoIAPescado, perfil, perguntaInicial }) => {
    const [loading, setLoading] = useState(false);
    const [mensagens, setMensagens] = useState([]);
    const [mostrarBotãoUpgrade, setMostrarBotãoUpgrade] = useState(false);
    // 🍽️ Depois da reavaliação o servidor refaz o cardápio: "" | "atualizando" | "falhou"
    const [cardapioNovo, setCardapioNovo] = useState("");
    const scrollRef = useRef(null);

    const LIMITE_FREE = 5;
    const MSG_INICIAL = "Olá! Inicie minha consultoria agora.";
    const iniciouRef = useRef(null);

    const scrollToBottom = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: "smooth" });
        }
    };

    // ✅ Antes o texto do chat era enviado para setTreinoIAPescado, mas a tela de treino
    // espera uma LISTA de dias (treinoSemanal). Um texto ali quebrava o Mentor IA.
    // O treino estruturado agora vem do botão "Mentor IA" (salvo no banco).
    const extrairEGuardarDados = (texto) => {
        if (!texto) return;
        if (typeof aoAtualizarPerfil === 'function') {
            aoAtualizarPerfil();
        }
    };

    useEffect(() => {
        const timer = setTimeout(scrollToBottom, 100);
        return () => clearTimeout(timer);
    }, [mensagens, loading, mostrarBotãoUpgrade, cardapioNovo]);

    const carregarHistorico = async () => {
        if (!whatsapp) return;
        setLoading(true);
        try {
            const response = await api.get(`/receitas/historico/${whatsapp}`);
            const dados = Array.isArray(response.data) ? response.data : [];

            if (dados.length === 0) {
                // ✅ Trava: o chat só é iniciado UMA vez por número. Antes, no modo dev
                // (StrictMode) e quando o VIP carregava, a mensagem de boas-vindas era
                // enviada 2x ao mesmo tempo e a segunda dava "soluço técnico".
                if (iniciouRef.current === whatsapp) return;
                iniciouRef.current = whatsapp;
                onEnviarMensagem(MSG_INICIAL, true);
                return;
            }

            // A mensagem automática de boas-vindas não conta no limite nem aparece na tela
            const dadosVisiveis = dados.filter(m => !(m.role === "user" && m.content === MSG_INICIAL));
            const totalMsgUsuario = dadosVisiveis.filter(m => m.role === "user").length;
            const detectouBloqueio = !isVip && totalMsgUsuario >= LIMITE_FREE;

            const historicoFormatado = dadosVisiveis.map((msg, index) => ({
                id: index,
                texto: msg.content,
                remetente: msg.role === "assistant" ? "bot" : "usuario"
            }));

            setMostrarBotãoUpgrade(detectouBloqueio);
            setMensagens(historicoFormatado);
        } catch (error) {
            console.error("Erro ao carregar histórico:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        carregarHistorico();
    }, [whatsapp, isVip]);

    // 🍽️ Fez a reavaliação? O cardápio novo chega sozinho, com o peso e os horários atualizados
    const atualizarCardapio = async () => {
        setCardapioNovo("atualizando");
        try {
            const { data } = await api.post("/receitas/atualizar-cardapio", { whatsapp }, { timeout: 150000 });
            if (data.atualizado) await carregarHistorico();
            setCardapioNovo("");
            if (typeof aoAtualizarPerfil === "function") aoAtualizarPerfil();
        } catch (error) {
            console.error("Erro ao atualizar cardápio:", error);
            setCardapioNovo("falhou");
        }
    };

    useEffect(() => {
        if (whatsapp && isVip && perfil?.cardapioPendente) atualizarCardapio();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [whatsapp, isVip, perfil?.cardapioPendente]);

    const onEnviarMensagem = async (textoDigitado, silencioso = false) => {
        if (!textoDigitado.trim()) return;

        if (!silencioso) {
            const msgsEnviadas = mensagens.filter(m => m.remetente === "usuario").length;
            if (!isVip && msgsEnviadas >= LIMITE_FREE) {
                setMostrarBotãoUpgrade(true);
                return;
            }
            const novaMsgUser = { id: Date.now(), texto: textoDigitado, remetente: "usuario" };
            setMensagens(prev => [...prev, novaMsgUser]);
        }

        setLoading(true);
        try {
            const response = await api.post("/receitas/perguntar", {
                whatsapp,
                mensagemAtual: textoDigitado,
                // ✅ Perfil completo. Campos vazios NÃO recebem valor inventado:
                // o back-end usa o que está salvo no banco (antes mandava peso 75 "fake").
                perfilExtraido: {
                    nome: perfil?.nome || undefined,
                    peso: perfil?.peso || undefined,
                    altura: perfil?.altura || undefined,
                    idade: perfil?.idade || undefined,
                    meta: perfil?.meta || undefined,
                    genero: perfil?.genero || undefined,
                    nivel: perfil?.nivel || undefined,
                    diasTreino: perfil?.diasTreino || undefined,
                    horarioTreino: perfil?.horarioTreino || undefined,
                    trabalhoInicio: perfil?.trabalhoInicio || undefined,
                    trabalhoFim: perfil?.trabalhoFim || undefined,
                    rotinaDia: perfil?.rotinaDia || undefined,
                    restricoes: perfil?.restricoes || undefined,
                    lesoes: perfil?.lesoes || undefined
                }
            });

            const respostaTexto = response.data.resposta || "";
            if (response.data.limiteAtingido) setMostrarBotãoUpgrade(true); // trava também no servidor
            extrairEGuardarDados(respostaTexto);

            setMensagens(prev => [...prev, {
                id: Date.now() + 1,
                texto: respostaTexto,
                remetente: "bot"
            }]);

            const totalAposEnvio = mensagens.filter(m => m.remetente === "usuario").length + 1;
            if (!isVip && totalAposEnvio >= LIMITE_FREE) {
                setMostrarBotãoUpgrade(true);
            }

        } catch (error) {
            console.error("Erro ao enviar:", error);
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="flex flex-col h-full font-sans bg-neutral-950 text-neutral-50">
            <main className="flex-1 relative overflow-hidden bg-neutral-950">
                <div className="absolute inset-0 overflow-y-auto px-4 py-4 z-10 custom-scrollbar">
                    <div className="max-w-2xl mx-auto w-full pb-10">
                        <ListaMessagens mensagens={mensagens} loading={loading || cardapioNovo === "atualizando"} />

                        {cardapioNovo === "atualizando" && (
                            <div role="status" className="mt-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3">
                                <p className="text-sm font-semibold text-emerald-300">Atualizando seu cardápio{perfil?.peso ? ` para ${String(perfil.peso).replace(".", ",")} kg` : ""}...</p>
                                <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">Você fez a reavaliação, então a IA está refazendo as refeições. Pode levar cerca de 1 minuto.</p>
                            </div>
                        )}
                        {cardapioNovo === "falhou" && (
                            <div role="alert" className="mt-4 rounded-2xl bg-amber-400/10 border border-amber-400/20 px-4 py-3">
                                <p className="text-sm font-medium text-amber-300">O cardápio novo ainda não ficou pronto.</p>
                                <button type="button" onClick={atualizarCardapio} className="mt-2 h-11 px-4 rounded-xl bg-neutral-800 border border-white/5 text-sm font-semibold text-neutral-50 active:scale-95 transition-all">Tentar de novo</button>
                            </div>
                        )}

                        {mostrarBotãoUpgrade && !isVip && (
                            <div className="w-full mt-6 flex flex-col items-center animate-in zoom-in duration-300">
                                <div className="bg-amber-400/10 border border-amber-400/20 p-5 rounded-3xl text-center mb-4">
                                    <p className="text-amber-400 font-bold uppercase text-sm tracking-wide mb-2">Limite do Teste Atingido</p>
                                    <p className="text-neutral-300 text-sm font-medium leading-relaxed">Assine o Plano VIP para liberar dietas ilimitadas e seu Mentor de Treino IA.</p>
                                </div>
                                <button onClick={aoPedirUpgrade} className="w-full max-w-xs h-12 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold rounded-xl shadow-[0_10px_30px_rgba(16,185,129,0.25)] uppercase text-sm tracking-wide active:scale-95 transition-all">
                                    🚀 Liberar Acesso VIP Agora
                                </button>
                            </div>
                        )}
                        <div ref={scrollRef} className="h-4 w-full" />
                    </div>
                </div>
            </main>
            <footer className="bg-neutral-950 border-t border-white/5 px-4 pb-4 pt-2 z-30">
                <div className="max-w-2xl mx-auto">
                    <ChatBox
                        onEnviarMensagem={onEnviarMensagem}
                        desabilitado={loading || cardapioNovo === "atualizando" || (mostrarBotãoUpgrade && !isVip)}
                        aguardando={(loading || cardapioNovo === "atualizando") && !(mostrarBotãoUpgrade && !isVip)}
                        textoInicial={perguntaInicial}
                    />
                </div>
            </footer>
        </div>
    );
};



export default ChatReceitas;