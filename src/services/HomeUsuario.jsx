import React from 'react';
import { Bot, Apple, MessageCircle, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function HomeUsuario({ setEtapa }) {
    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-50 font-sans">

            {/* 1. HERO SECTION (O topo de impacto) */}
            <header className="bg-gradient-to-b from-neutral-900 to-neutral-950 text-neutral-50 py-16 px-4 text-center rounded-b-3xl border-b border-white/5 shadow-xl">
                <div className="max-w-4xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 text-emerald-400 text-sm font-semibold mb-6">
                        <Zap size={16} />
                        <span>Treinos e Dietas com Inteligência Artificial</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-tight">
                        Atingir sua melhor forma <br className="hidden md:block" /> nunca foi tão inteligente.
                    </h1>
                    <p className="text-base md:text-xl text-neutral-400 mb-8 max-w-2xl mx-auto">
                        Nossa Inteligência Artificial analisa seu perfil e cria uma rotina de treinos e uma base alimentar 100% personalizadas para você alcançar seus resultados em tempo recorde.
                    </p>
                    <button
                        onClick={() => setEtapa('login')}
                        className="h-12 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-neutral-950 font-semibold text-base px-8 rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 mx-auto w-full md:w-auto"
                    >
                        Começar Minha Transformação
                        <ArrowRight size={20} />
                    </button>
                </div>
            </header>

            {/* 2. PROVA SOCIAL (Antes e Depois) */}
            <section className="py-12 px-4 max-w-6xl mx-auto">
                <div className="text-center mb-10">
                    <h2 className="text-2xl md:text-4xl font-bold tracking-tight mb-3">Eles testaram e comprovaram</h2>
                    <p className="text-neutral-400 text-base">Resultados reais de quem seguiu o plano da nossa IA.</p>
                </div>

                <div className="grid md:grid-cols-3 gap-4">

                    {/* Card 1 - Lucas */}
                    <div className="bg-neutral-900 rounded-2xl p-4 shadow-lg border border-white/5 hover:border-emerald-500/30 transition-colors">
                        <div className="flex gap-2 mb-4 h-64">                            {/* Mostra a montagem inteira */}
                            <div className="w-full bg-neutral-800 rounded-xl overflow-hidden relative">
                                <img src="/lucas-transformacao.jpg" alt="Transformação do Lucas" className="w-full h-full object-cover object-top" />                            </div>
                        </div>
                        <h3 className="font-bold text-xl text-neutral-50 mb-1">Lucas M.</h3>
                        <p className="text-sm text-emerald-400 font-semibold mb-3 uppercase tracking-wide">-8kg em 45 dias</p>
                        <p className="text-neutral-400 text-sm font-medium leading-relaxed">"A base alimentar gerada pela IA foi o que mudou meu jogo. Nunca foi tão fácil seguir a dieta."</p>
                    </div>

                    {/* Card 2 - Mariana */}
                    <div className="bg-neutral-900 rounded-2xl p-4 shadow-lg border border-white/5 hover:border-emerald-500/30 transition-colors">
                        <div className="flex gap-2 mb-4 h-64">                            {/* Mostra a montagem inteira */}
                            <div className="w-full bg-neutral-800 rounded-xl overflow-hidden relative">
                                <img src="/mariana-transformacao.jpg" alt="Transformação de Mariana S." className="w-full h-full object-cover object-top" />
                            </div>
                        </div>
                        <h3 className="font-bold text-xl text-neutral-50 mb-1">Mariana S.</h3>
                        <p className="text-sm text-emerald-400 font-semibold mb-3 uppercase tracking-wide">Hipertrofia Acelerada</p>
                        <p className="text-neutral-400 text-sm font-medium leading-relaxed">"Eu estava estagnada. O treino gerado pelo Treino Fit me tirou do platô na segunda semana."</p>
                    </div>

                    {/* Card 3 - Rafael */}
                    <div className="bg-neutral-900 rounded-2xl p-4 shadow-lg border border-white/5 hover:border-emerald-500/30 transition-colors">
                        <div className="flex gap-2 mb-4 h-64">                            {/* Mostra a montagem inteira */}
                            <div className="w-full bg-neutral-800 rounded-xl overflow-hidden relative">
                                <img src="/lais-transformacao.jpg" alt="Transformação da lais" className="w-full h-full object-contain" />                            </div>
                        </div>
                        <h3 className="font-bold text-xl text-neutral-50 mb-1">Lais T.</h3>
                        <p className="text-sm text-emerald-400 font-semibold mb-3 uppercase tracking-wide">Rotina Adaptada</p>
                        <p className="text-neutral-400 text-sm font-medium leading-relaxed">"Treino em casa com pouco equipamento. A IA adaptou meus exercícios perfeitamente!"</p>
                    </div>

                </div>
            </section>

            {/* 3. RECURSOS DA IA (O que o app faz) */}
            <section className="bg-neutral-900 text-neutral-50 py-12 px-4 border-y border-white/5">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-2xl md:text-4xl font-bold tracking-tight mb-10 text-center">Tudo que você precisa em um só lugar</h2>

                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="text-center flex flex-col items-center">
                            <div className="bg-blue-500/20 p-6 rounded-full text-blue-400 mb-6">
                                <Bot size={48} />
                            </div>
                            <h3 className="text-2xl font-bold text-neutral-50 mb-3">Treinos com IA</h3>
                            <p className="text-neutral-400 leading-relaxed">
                                Esqueça treinos genéricos. Receba fichas estruturadas de acordo com seu objetivo, biotipo e disponibilidade de tempo.
                            </p>
                        </div>

                        <div className="text-center flex flex-col items-center">
                            <div className="bg-emerald-500/20 p-6 rounded-full text-emerald-400 mb-6">
                                <Apple size={48} />
                            </div>
                            <h3 className="text-2xl font-bold text-neutral-50 mb-3">Base Alimentar</h3>
                            <p className="text-neutral-400 leading-relaxed">
                                Nossa IA calcula seus macronutrientes ideais e sugere opções de refeições diárias estritamente focadas na sua meta.
                            </p>
                        </div>

                        <div className="text-center flex flex-col items-center">
                            <div className="bg-purple-500/20 p-6 rounded-full text-purple-400 mb-6">
                                <MessageCircle size={48} />
                            </div>
                            <h3 className="text-2xl font-bold text-neutral-50 mb-3">Chat Tira-Dúvidas</h3>
                            <p className="text-neutral-400 leading-relaxed">
                                Surgiu alguma dúvida no meio do exercício? Nosso assistente virtual está disponível 24h para te orientar.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. FOOTER E CHAMADA FINAL */}
            <section className="py-12 px-4 text-center">
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-6">Pronto para dar o primeiro passo?</h2>
                <div className="flex flex-col md:flex-row justify-center items-center gap-6 mb-12">
                    <div className="flex items-center gap-2 text-neutral-400 font-medium">
                        <CheckCircle2 className="text-emerald-500" size={24} /> Sem planilhas confusas
                    </div>
                    <div className="flex items-center gap-2 text-neutral-400 font-medium">
                        <CheckCircle2 className="text-emerald-500" size={24} /> Acesso imediato
                    </div>
                    <div className="flex items-center gap-2 text-neutral-400 font-medium">
                        <CheckCircle2 className="text-emerald-500" size={24} /> Cancele quando quiser
                    </div>
                </div>
                <button
                    onClick={() => setEtapa('login')}
                    className="h-12 bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-neutral-50 font-semibold text-base px-10 rounded-xl border border-white/5 shadow-xl transition-all"
                >
                    Criar Minha Conta Agora
                </button>
            </section>

            <footer className="border-t border-white/5 py-8 text-center text-neutral-500 text-sm">
                <p>© 2026 Treino Fit. Todos os direitos reservados.</p>
            </footer>
        </div>
    );
}