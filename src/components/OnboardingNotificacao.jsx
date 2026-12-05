import React, { useState } from 'react';

// ✅ aoPermitir: chamado quando o aluno aceita. Ele ASSINA o push e salva no banco
// (antes este modal só pedia permissão e o aluno ainda tinha que achar o botão
// "Ativar Alertas" lá embaixo — a maioria nunca achava).
export default function OnboardingNotificacao({ aoConcluir, aoPermitir }) {
    const [passo, setPasso] = useState(1);
    const [carregando, setCarregando] = useState(false);

    const ehIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
    const instaladoComoApp = typeof window !== 'undefined' &&
        (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
    const precisaInstalarNoIphone = ehIOS && !instaladoComoApp;

    const solicitarPermissao = async () => {
        try {
            setCarregando(true);
            const permissao = await Notification.requestPermission();
            if (permissao === 'granted') {
                if (typeof aoPermitir === 'function') await aoPermitir();
                alert("✅ Tudo pronto! Você vai receber os lembretes de água. Ajuste os horários no card de Hidratação.");
            } else {
                alert("❌ Permissão negada. Você pode liberar depois nas configurações do navegador.");
            }
        } catch (error) {
            console.error("Erro ao pedir permissão:", error);
        } finally {
            setCarregando(false);
            aoConcluir();
        }
    };

    return (
        <div className="fixed inset-0 bg-neutral-950/80 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-white/5 w-full max-w-md rounded-3xl p-6 shadow-2xl shadow-black/50 relative overflow-hidden">

                <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue-600/20 blur-3xl rounded-full"></div>

                {passo === 1 && (
                    <div className="flex flex-col items-center text-center animate-fade-in">
                        <div className="text-6xl mb-4 animate-bounce">💧</div>
                        <h2 className="text-2xl font-bold tracking-tight text-neutral-50 mb-2">
                            Não deixe sua performance cair!
                        </h2>
                        <p className="text-neutral-400 text-sm mb-6 leading-relaxed">
                            Para garantir que você atinja sua meta diária de água, preparamos alertas inteligentes.
                            <strong> Nós avisamos, você bebe.</strong> Simples assim.
                        </p>

                        <button
                            onClick={() => setPasso(precisaInstalarNoIphone ? 3 : 2)}
                            className="w-full h-12 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/30"
                        >
                            Quero receber os avisos
                        </button>
                        <button
                            onClick={aoConcluir}
                            className="mt-3 h-12 px-4 text-sm text-neutral-400 hover:text-neutral-50 transition-colors"
                        >
                            Pular esta etapa (Não recomendado)
                        </button>
                    </div>
                )}

                {passo === 2 && (
                    <div className="flex flex-col items-center text-center animate-fade-in">
                        <div className="bg-neutral-800/50 p-4 rounded-2xl border border-white/5 w-full mb-6">
                            <p className="text-neutral-300 text-sm font-medium mb-3">
                                Fique atento ao aviso do seu navegador:
                            </p>
                            <div className="bg-neutral-50 rounded-lg p-3 text-left shadow-lg">
                                <p className="text-black text-xs font-bold mb-2">treinofit quer enviar notificações</p>
                                <div className="flex justify-end gap-2">
                                    <span className="text-[10px] text-gray-500 bg-gray-100 px-2 py-1 rounded">Bloquear</span>
                                    <span className="text-[10px] text-white bg-blue-600 px-2 py-1 rounded font-bold animate-pulse">Permitir</span>
                                </div>
                            </div>
                        </div>

                        <h3 className="text-lg font-bold text-neutral-50 mb-2">
                            Clique em "Permitir"
                        </h3>
                        <p className="text-neutral-400 text-xs mb-6">
                            Ao clicar no botão abaixo, o seu celular vai pedir uma autorização. Clique em <strong>Permitir</strong> para habilitar o alerta.
                        </p>

                        <button
                            onClick={solicitarPermissao}
                            disabled={carregando}
                            className="w-full h-12 bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-60 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/30"
                        >
                            {carregando ? "Ativando..." : "Habilitar Notificações Agora"}
                        </button>
                    </div>
                )}

                {/* ✅ NOVO: no iPhone, push só funciona com o app instalado na tela inicial */}
                {passo === 3 && (
                    <div className="flex flex-col items-center text-center animate-fade-in">
                        <div className="text-5xl mb-4">📱</div>
                        <h3 className="text-lg font-bold text-neutral-50 mb-3">Primeiro, instale o app</h3>
                        <ol className="text-neutral-300 text-sm text-left space-y-2 mb-6 bg-neutral-800/50 p-4 rounded-2xl border border-white/5 w-full list-decimal ml-4">
                            <li>Toque no botão <strong>Compartilhar</strong> (quadrado com seta) do Safari.</li>
                            <li>Escolha <strong>"Adicionar à Tela de Início"</strong>.</li>
                            <li>Abra o Treino Fit pelo novo ícone e ative os lembretes.</li>
                        </ol>
                        <p className="text-neutral-500 text-xs mb-6">É uma regra da Apple: sem isso, o iPhone não entrega notificações de sites.</p>
                        <button onClick={aoConcluir} className="w-full h-12 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-semibold rounded-xl transition-all">
                            Entendi
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
