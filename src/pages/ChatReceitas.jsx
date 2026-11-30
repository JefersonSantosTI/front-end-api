import { useState, useEffect, useRef } from "react";
import ListaMessagens from "../components/ListaMessagens";
import ChatBox from "../components/ChatBox";
import { api } from "../services/api";

// eslint-disable-next-line no-unused-vars
const ChatReceitas = ({ whatsapp, isVip, aoPedirUpgrade, aoAtualizarPerfil, setTreinoIAPescado, perfil }) => {
    const [loading, setLoading] = useState(false);
    const [mensagens, setMensagens] = useState([]);
    const [mostrarBotãoUpgrade, setMostrarBotãoUpgrade] = useState(false);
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
    }, [mensagens, loading, mostrarBotãoUpgrade]);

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
        <div className="flex flex-col h-full font-sans bg-gray-950 text-white">
            <main className="flex-1 relative overflow-hidden bg-gray-950">
                <div className="absolute inset-0 overflow-y-auto px-4 py-4 z-10 custom-scrollbar">
                    <div className="max-w-2xl mx-auto w-full pb-10">
                        <ListaMessagens mensagens={mensagens} loading={loading} />

                        {mostrarBotãoUpgrade && !isVip && (
                            <div className="w-full mt-8 flex flex-col items-center animate-in zoom-in duration-300">
                                <div className="bg-orange-500/10 border border-orange-500/20 p-6 rounded-[2.5rem] text-center mb-6">
                                    <p className="text-orange-500 font-black uppercase text-sm tracking-widest mb-2">Limite do Teste Atingido</p>
                                    <p className="text-gray-300 text-base font-bold italic">Assine o Plano VIP para liberar dietas ilimitadas e seu Mentor de Treino IA.</p>
                                </div>
                                <button onClick={aoPedirUpgrade} className="w-full max-w-xs bg-orange-500 text-white font-black py-5 rounded-[2rem] shadow-[0_10px_30px_rgba(249,115,22,0.3)] uppercase text-sm active:scale-95 transition-all">
                                    🚀 Liberar Acesso VIP Agora
                                </button>
                            </div>
                        )}
                        <div ref={scrollRef} className="h-4 w-full" />
                    </div>
                </div>
            </main>
            <footer className="bg-gray-950 px-4 pb-6 pt-2 z-30">
                <div className="max-w-2xl mx-auto">
                    <ChatBox
                        onEnviarMensagem={onEnviarMensagem}
                        desabilitado={loading || (mostrarBotãoUpgrade && !isVip)}
                    />
                </div>
            </footer>
        </div>
    );
};



export default ChatReceitas;