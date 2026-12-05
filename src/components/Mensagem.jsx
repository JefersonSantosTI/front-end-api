import ReactMarkdown from 'react-markdown'

const Mensagem = ({ mensagem }) => {
    const isBot = mensagem.remetente === "bot";

    return (
        <div className={`flex w-full ${isBot ? "justify-start" : "justify-end"}`}>
            <div
                className={`max-w-[85%] sm:max-w-md px-4 py-3 rounded-2xl shadow-sm
            ${isBot
                        ? "bg-neutral-800 text-neutral-100 border border-white/5 rounded-bl-md"
                        : "bg-emerald-500 text-neutral-950 rounded-br-md"
                    }`}
            >
                <div className="text-sm sm:text-base leading-relaxed break-words">
                    <ReactMarkdown
                        components={{
                            // Removido o 'node' para o VS Code parar de mostrar vermelho
                            strong: ({ ...props }) => (
                                <strong className={`font-bold ${isBot ? "text-neutral-50" : "text-neutral-950"}`} {...props} />
                            ),
                            p: ({ ...props }) => (
                                <p className="mb-2 last:mb-0" {...props} />
                            ),
                            li: ({ ...props }) => (
                                <li className="ml-4 list-disc" {...props} />
                            ),
                            ul: ({ ...props }) => (
                                <ul className="mb-2" {...props} />
                            )
                        }}
                    >
                        {mensagem.texto}
                    </ReactMarkdown>
                </div>
            </div>
        </div>
    );
};

export default Mensagem;