import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../config';

// ==========================================
// 1. COMPONENTE DE ESPERA HÍBRIDO (SOCKET)
// ==========================================
export function TelaAguardandoPagamento({ emailDoUsuarioLogado, whatsappDoUsuarioLogado, tipoUsuario, setAguardando }) {
    const navigate = useNavigate();
    const [statusTela, setStatusTela] = useState("Aguardando confirmação do pagamento...");

    useEffect(() => {
        // ✅ Mesmo endereço do resto do app (src/config.js)
        const socket = io(API_BASE, {
            withCredentials: true
        });

        // 🧠 Inteligência Híbrida: Define se escuta o E-mail (Personal) ou o WhatsApp (Aluno)
        const obterSalaCorreta = () => {
            if (tipoUsuario === "personal") {
                return emailDoUsuarioLogado;
            }
            const numeroLimpo = String(whatsappDoUsuarioLogado || "").replace(/\D/g, "");
            return numeroLimpo.startsWith("55") ? numeroLimpo.slice(2) : numeroLimpo;
        };

        const salaAtiva = obterSalaCorreta();

        // ✅ Entra de novo na sala sempre que a conexão cair e voltar (celular em 4G
        // perde a conexão ao trocar para a aba de pagamento da Kiwify)
        const entrarNaSala = () => {
            console.log(`📡 Conectando ao canal de pagamentos da sala: ${salaAtiva}`);
            socket.emit("entrar_sala_pagamento", salaAtiva);
        };
        socket.on("connect", entrarNaSala);

        socket.on("pagamento_aprovado", (dados) => {
            console.log("🔥 Sinal de pagamento capturado via Socket!", dados);
            setStatusTela(dados.mensagem || "💎 Acesso Liberado!");
            localStorage.removeItem("pagamento_iniciado");

            setTimeout(() => {
                if (dados.tipo === "personal") {
                    navigate("/painel-personal");
                } else if (dados.tipo === "aluno") {
                    navigate("/area-aluno");
                }
            }, 2000);
        });

        return () => {
            socket.disconnect();
        };
    }, [emailDoUsuarioLogado, whatsappDoUsuarioLogado, tipoUsuario, navigate]);

    return (
        <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center px-4 py-6 text-neutral-50 text-center">
            <div className="bg-neutral-900 border border-white/5 p-6 sm:p-8 rounded-3xl max-w-sm w-full shadow-2xl shadow-black/40">
                <div className="text-5xl mb-4 animate-bounce">💳</div>
                <h2 className="text-xl font-bold uppercase tracking-tight mb-2">Status do Pagamento</h2>
                <h3 className="text-base font-bold text-blue-400 uppercase tracking-wide mb-6">
                    {statusTela}
                </h3>

                {statusTela.includes("Aguardando") ? (
                    <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                        <p className="text-xs text-neutral-400 uppercase font-semibold tracking-wide">Sincronizando com a Kiwify...</p>
                        <p className="text-xs text-neutral-500 mt-2">Complete o pagamento na aba segura. Esta tela atualizará sozinha!</p>

                        {/* Botão de voltar mantido para o Personal Trainer não ficar preso */}
                        {setAguardando && (
                            <button
                                onClick={() => {
                                    localStorage.removeItem("pagamento_iniciado");
                                    setAguardando(false);
                                }}
                                className="mt-6 h-12 px-4 text-sm text-neutral-400 underline hover:text-neutral-50 transition-colors"
                            >
                                Voltar para os planos
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-1">
                        <p className="text-emerald-400 font-bold text-lg uppercase animate-pulse">🚀 Acesso Liberado!</p>
                        <p className="text-xs text-neutral-400">Preparando seu ambiente...</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// ==========================================
// 2. TELA DE PLANOS PRINCIPAL
// ==========================================


const TelaPlanos = ({ emailDoUsuario, whatsappDoUsuario }) => {
    const [aguardandoPagamento, setAguardandoPagamento] = useState(() => {
        return localStorage.getItem("pagamento_iniciado") === "true";
    });

    const planos = [
        {
            nome: "Trimestral",
            periodo: "3 Meses",
            precoMensal: "17,90",
            total: "53,70",
            destaque: false,
            linkKiwify: "https://pay.kiwify.com.br/bphu4Hm"
        },
        {
            nome: "Semestral",
            periodo: "6 Meses",
            precoMensal: "11,90",
            total: "71,40",
            destaque: true,
            linkKiwify: "https://pay.kiwify.com.br/7P3T9XB"
        },
        {
            nome: "Anual",
            periodo: "1 Ano",
            precoMensal: "7,90",
            total: "94,80",
            destaque: false,
            linkKiwify: "https://pay.kiwify.com.br/akNIH4p"
        }
    ];

    if (aguardandoPagamento) {
        return (
            <TelaAguardandoPagamento
                emailDoUsuarioLogado={emailDoUsuario}
                whatsappDoUsuarioLogado={whatsappDoUsuario} // 🔥 2. Passe o WhatsApp para a sala
                tipoUsuario="aluno" // 🔥 3. Avise que é a tela do Aluno!
                setAguardando={setAguardandoPagamento}
            />
        );
    }

    return (
        <div className="w-full text-center px-4 py-4">
            <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-400 uppercase">Acesso VIP Ilimitado</h2>
                <p className="text-neutral-400 font-medium text-sm mt-1">Liberação imediata via Cartão ou PIX</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {planos.map((plano, index) => (
                    <div
                        key={index}
                        className={`relative p-5 rounded-3xl border flex flex-col justify-between transition-all ${plano.destaque
                            ? 'border-emerald-500 border-2 bg-neutral-900 shadow-[0_0_30px_rgba(16,185,129,0.12)]'
                            : 'border-white/5 bg-neutral-900 opacity-80 hover:opacity-100'
                            }`}
                    >
                        {plano.destaque && (
                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-neutral-950 text-xs font-bold px-4 py-1 rounded-full uppercase">
                                Mais Vendido
                            </span>
                        )}

                        <div>
                            <h3 className="text-xl font-bold text-neutral-50">{plano.nome}</h3>
                            <div className="my-4">
                                <span className="text-4xl font-bold tabular-nums text-neutral-50">R$ {plano.precoMensal}</span>
                                <span className="text-neutral-400 font-medium text-base"> /mês</span>
                            </div>
                            <p className="text-xs font-medium text-neutral-400 mb-1 uppercase tracking-wide">Pagamento único de R$ {plano.total} à vista</p>
                            {/* ✅ Deixa claro que o "/mês" é só a divisão do valor à vista */}
                            <p className="text-[11px] text-neutral-500 mb-6">No PIX ou cartão (equivale a R$ {plano.precoMensal}/mês). Parcelado no cartão pode ter juros.</p>
                        </div>

                        <ul className="text-left text-sm font-medium space-y-3 mb-6 text-neutral-200">
                            <li>✅ IA desbloqueada sem limites</li>
                            <li>✅ Cardápio completo (Almoço/Jantar)</li>
                            <li>✅ Planilha de Treino personalizada</li>
                            <li>✅ Liberação automática após o pagamento</li>
                        </ul>

                        <a
                            href={plano.linkKiwify}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                                // Salva que o pagamento foi iniciado
                                localStorage.setItem("pagamento_iniciado", "true");
                                setAguardandoPagamento(true);
                            }}
                            className={`w-full h-12 leading-[3rem] rounded-xl font-semibold text-base uppercase tracking-wide text-center block transition-all active:scale-95 ${plano.destaque
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950 shadow-lg shadow-emerald-500/20'
                                : 'bg-neutral-800 text-neutral-50 hover:bg-neutral-700'
                                }`}
                        >
                            Assinar Agora
                        </a>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TelaPlanos;