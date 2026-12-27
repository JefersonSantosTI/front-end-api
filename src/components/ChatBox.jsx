import { useState } from "react"

const ChatBox = ({ onEnviarMensagem, desabilitado, textoInicial, aguardando }) => {
    // Atalhos do Radar da IA: o campo já nasce preenchido (sem enviar)
    const [mensagem, setMensagem] = useState(textoInicial || '')

    const handleSubmit = (event) => {
        if (event) event.preventDefault();
        if (!mensagem.trim() || desabilitado) return;

        onEnviarMensagem(mensagem)
        setMensagem('')
    }

    return (
        <div className="bg-transparent py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-all">
            <form className="flex gap-2 sm:gap-3 items-end" onSubmit={handleSubmit}>
                <textarea
                    rows={1}
                    value={mensagem}
                    onChange={(e) => setMensagem(e.target.value)}
                    placeholder={aguardando ? "Aguarde a resposta da IA..." : desabilitado ? "FAÇA O UPGRADE PARA CONTINUAR 🔒" : "Pergunte sobre treino ou dieta..."}
                    disabled={desabilitado}
                    className={`flex-1 px-4 py-3 rounded-2xl outline-none text-base font-medium transition-all border resize-none min-h-[48px] max-h-[150px]
                        ${desabilitado
                            ? 'bg-neutral-900/50 border-white/5 text-neutral-500 cursor-not-allowed opacity-50'
                            : 'bg-neutral-900 border-white/5 text-neutral-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 placeholder-neutral-500'
                        }`}
                />

                <button
                    type="submit"
                    disabled={desabilitado || !mensagem.trim()}
                    className={`h-12 px-6 rounded-2xl shadow-lg transition-all font-semibold uppercase text-xs tracking-wide flex-shrink-0
                        ${desabilitado
                            ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                            : 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400 active:scale-95 shadow-emerald-500/10'
                        }`}
                >
                    {aguardando ? "..." : desabilitado ? "🔒" : "Enviar"}
                </button>
            </form>
        </div>
    )
}

export default ChatBox