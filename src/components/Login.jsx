import { useState } from "react";

export default function Login({ aoLogar, aoVoltar }) {
    const [whatsapp, setWhatsapp] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        if (whatsapp.length < 10) {
            alert("Por favor, digite um WhatsApp válido.");
            return;
        }
        localStorage.setItem("usuario_whatsapp", whatsapp);
        aoLogar(whatsapp);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 text-neutral-50 px-4 py-6">
            <div className="bg-neutral-900 p-6 sm:p-8 rounded-3xl shadow-2xl shadow-black/40 w-full max-w-md border border-white/5">
                <h1 className="text-3xl font-black tracking-tight mb-4 text-center text-emerald-400">🦾 Treino Fit</h1>
                <p className="text-neutral-400 font-medium text-sm mb-6 text-center">Digite seu WhatsApp para acessar sua consultoria personalizada.</p>

                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="Ex: 61992956621"
                        className="h-14 px-4 rounded-xl bg-neutral-800 border border-white/5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40 outline-none text-xl font-bold tabular-nums text-neutral-50 placeholder-neutral-500 transition"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="h-12 bg-emerald-500 hover:bg-emerald-400 active:scale-95 transition rounded-xl font-semibold text-neutral-950 text-base uppercase tracking-wide"
                    >
                        Entrar no Treino
                    </button>
                    <button
                        type="button"
                        onClick={aoVoltar}
                        className="h-12 bg-neutral-800 hover:bg-neutral-700 active:scale-95 transition rounded-xl font-semibold text-neutral-50 text-base uppercase tracking-wide"
                    >
                        Voltar
                    </button>
                </form>
            </div>
        </div>
    );
}
