import { useEffect, useRef } from "react"
import Mensagem from "./Mensagem"

const ListaMessagens = ({ mensagens, loading }) => {
    const mensagemRef = useRef(null)

    const scrollbaixo = () => {
        mensagemRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    useEffect(() => {
        scrollbaixo()
    }, [mensagens, loading])

    return (
        <div className="flex flex-col space-y-4 w-full font-medium">
            {mensagens.map((mensagem) => (
                <Mensagem key={mensagem.id} mensagem={mensagem} />
            ))}

            {loading && (
                <div className="flex justify-start">
                    <div className="bg-neutral-900 border border-white/5 px-5 py-4 rounded-2xl rounded-bl-md shadow-lg">
                        <div className="flex space-x-2">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
                        </div>
                    </div>
                </div>
            )}

            <div ref={mensagemRef} className="h-2"></div>
        </div>
    )
}

export default ListaMessagens;