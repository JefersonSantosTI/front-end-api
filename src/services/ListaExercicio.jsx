import { useState, useEffect, useRef } from "react";
import AvisoAjuste from "../components/AvisoAjuste";
import { nomeExercicio } from "../components/nomeExercicio";
import DicaAltura from "../components/DicaAltura";
import { alturaValida, parseAltura, AVISO_ALTURA } from "../components/altura";

const ListaExercicios = ({ whatsapp, aoFechar, API_URL, modalidade, perfil, treinoIA, aoReavaliar, aoAbrirChat }) => {
  const [etapaIA, setEtapaIA] = useState('escolher_objetivo');
  const [treinoFixosAtivo, setTreinoFixosAtivo] = useState('A');
  const [carregandoIA, setCarregandoIA] = useState(false);
  const [faseTreino, setFaseTreino] = useState("");

  // O gifAtivo agora pode receber um .mp4 ou .gif (e até a url2)
  const [gifAtivo, setGifAtivo] = useState(null);

  const [planoSemanalIA, setPlanoSemanalIA] = useState([]);
  // ✅ Reavaliação: atualiza peso/objetivo/dias/lesões antes de gerar o treino novo
  const [reavaliacao, setReavaliacao] = useState(null);
  const [resultadoReavaliacao, setResultadoReavaliacao] = useState(null);
  // O treino novo já está na tela: quando o painel relê a conta, não pode fechar o "antes e depois"
  const reavaliouRef = useRef(false);
  const abrirReavaliacao = () => {
    setReavaliacao({
      peso: String(perfil?.peso || "").replace(".", ","),
      altura: Number(perfil?.altura) > 0 ? String(perfil.altura).replace(".", ",") : "",
      meta: /hipertrof/i.test(perfil?.meta) ? "Hipertrofia" : /manuten/i.test(perfil?.meta) ? "Manutenção" : "Emagrecimento",
      diasTreino: String(perfil?.diasTreino || "5").match(/\d+/)?.[0] || "5",
      nivel: perfil?.nivel || "Intermediário",
      genero: perfil?.genero || "",
      lesoes: perfil?.lesoes || "",
      horarioTreino: perfil?.horarioTreino || "",
      trabalhoInicio: perfil?.trabalhoInicio || "",
      trabalhoFim: perfil?.trabalhoFim || "",
      rotinaDia: perfil?.rotinaDia || "",
    });
    setResultadoReavaliacao(null);
    setEtapaIA('reavaliar');
  };

  const enviarReavaliacao = async (e) => {
    e.preventDefault();
    if (!alturaValida(reavaliacao.altura)) return alert(AVISO_ALTURA);
    setCarregandoIA(true);
    try {
      const response = await fetch(`${API_URL}/usuarios/reavaliar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp, ...reavaliacao, altura: parseAltura(reavaliacao.altura), diasTreino: `${reavaliacao.diasTreino}` })
      });
      const dados = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(dados.treinoSemanal)) return alert(dados.erro || "Não foi possível reavaliar agora.");
      setPlanoSemanalIA(dados.treinoSemanal);
      setFaseTreino(dados.fase || "Plano Elite IA");
      const temHoje = dados.treinoSemanal.some(t => t.dia === diaAtualSistema && t.exercicios?.length);
      setDiaSelecionado(temHoje ? diaAtualSistema : dados.treinoSemanal[0]?.dia);
      setResultadoReavaliacao(dados);
      setEtapaIA('resultado_reavaliacao');
      reavaliouRef.current = true;
      aoReavaliar?.(); // água, IMC, calorias, radar e chat passam a usar os dados novos na hora
    } catch { alert("Erro de conexão."); } finally { setCarregandoIA(false); }
  };
  const [diaSelecionado, setDiaSelecionado] = useState("");

  const diasSemanas = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const diaAtualSistema = diasSemanas[new Date().getDay()];

  useEffect(() => {
    if (reavaliouRef.current) return;
    // ✅ Só aceita lista de dias (antes podia chegar um TEXTO do chat e a tela quebrava no .find)
    if (modalidade === 'ia' && Array.isArray(treinoIA) && treinoIA.length > 0) {
      setPlanoSemanalIA(treinoIA);
      setDiaSelecionado(diaAtualSistema);
      setEtapaIA('treino_ia');
    } else {
      setDiaSelecionado(diaAtualSistema);
    }
  }, [treinoIA, modalidade, diaAtualSistema]);

  // 🔥 SUA LÓGICA DE VÍDEOS DE ALTA PERFORMANCE (Adaptada para rodar aqui dentro)
  const handleAbrirVideo = async (ex) => {
    const nomeLimpo = ex.nome.toLowerCase().trim()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, '-');

    const urlVideoMp4 = `/videos/${nomeLimpo}.mp4`;
    const urlVideoMp4_2 = `/videos/${nomeLimpo}-2.mp4`;
    const urlGif = `/exercicios/${nomeLimpo}.gif`;

    // 1. TENTA O VÍDEO MP4 PRIMEIRO
    try {
      const checkVideo = await fetch(urlVideoMp4, { method: 'HEAD' });
      if (checkVideo.ok) {
        let segundoVideo = null;
        try {
          const checkVideo2 = await fetch(urlVideoMp4_2, { method: 'HEAD' });
          if (checkVideo2.ok) {
            segundoVideo = urlVideoMp4_2;
          }
        } catch {
          // Ignora erro do segundo vídeo silenciosamente
        }

        setGifAtivo({ nome: ex.nome, url: urlVideoMp4, url2: segundoVideo });
        return;
      }
    } catch {
      console.log("Tentando fallback para GIF...");
    }

    // 2. SE NÃO ACHOU O MP4, TENTA O GIF ANTIGO
    const img = new Image();
    img.src = urlGif;

    img.onload = () => setGifAtivo({ nome: ex.nome, url: urlGif });

    // 3. SE NÃO ACHOU NEM O MP4 E NEM O GIF, VAI PRO YOUTUBE
    img.onerror = () => {
      if (ex.videoUrl && ex.videoUrl.trim() !== "") {
        window.open(ex.videoUrl, '_blank');
      } else {
        window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(ex.nome)}+shorts+execução`, '_blank');
      }
    };
  };

  const treinosFixosData = {
    A: [
      { nome: "Supino Reto", series: 4, reps: "10" },
      { nome: "Supino Inclinado Halter", series: 3, reps: "12" },
      { nome: "Peck Deck (Voador)", series: 3, reps: "15" },
      { nome: "Desenvolvimento Ombro", series: 3, reps: "10" },
      { nome: "Elevação Lateral", series: 4, reps: "12" },
      { nome: "Tríceps Corda", series: 4, reps: "12" }
    ],
    B: [
      { nome: "Puxada Pulley", series: 4, reps: "12" },
      { nome: "Remada Curvada", series: 3, reps: "10" },
      { nome: "Rosca Direta Barra W", series: 4, reps: "12" },
      { nome: "Rosca Martelo", series: 3, reps: "12" }
    ],
    C: [
      { nome: "Leg Press 45", series: 4, reps: "12" },
      { nome: "Cadeira Extensora", series: 3, reps: "15" },
      { nome: "Mesa Flexora", series: 3, reps: "12" },
      { nome: "Panturrilha Sentado", series: 4, reps: "20" }
    ],
    Casa: [
      { nome: "Agachamento Livre", series: 4, reps: "20" },
      { nome: "Flexão de Braços", series: 3, reps: "12" },
      { nome: "Afundo", series: 3, reps: "12" },
      { nome: "Polichinelos", series: 4, reps: "40" }
    ]
  };

  const gerarTreinoIA = async (objetivo) => {
    setCarregandoIA(true);
    try {
      const response = await fetch(`${API_URL}/usuarios/gerar-treino-ia`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp, objetivo, perfil })
      });
      const dadosIA = await response.json();
      if (Array.isArray(dadosIA.treinoSemanal) && dadosIA.treinoSemanal.length) {
        setPlanoSemanalIA(dadosIA.treinoSemanal);
        setFaseTreino(dadosIA.fase || "Plano Elite IA");
        setEtapaIA('treino_ia');
        // ✅ Abre direto no primeiro dia com treino (se hoje for descanso)
        const temHoje = dadosIA.treinoSemanal.some(t => t.dia === diaAtualSistema && t.exercicios?.length);
        if (!temHoje) setDiaSelecionado(dadosIA.treinoSemanal[0].dia);
      } else { alert(dadosIA.erro || "Tente novamente."); }
    } catch { alert("Erro de conexão."); } finally { setCarregandoIA(false); }
  };

  return (
    <div className="fixed inset-0 z-[800] bg-neutral-950 flex flex-col px-4 py-4 overflow-y-auto text-white">
      <header className="flex justify-between items-center mb-6">
        <button onClick={aoFechar} className="text-emerald-400 font-semibold text-xs uppercase tracking-wide hover:text-neutral-50 h-12 pr-4">← Sair</button>
        <h3 className="font-black italic text-emerald-400 uppercase tracking-widest">{modalidade === 'ia' ? 'Mentor IA Pro' : 'Treino Fixo'}</h3>
      </header>

      {/* 🔥 MODAL DE VÍDEO ATUALIZADO (RODA MP4 E GIF) */}
      {gifAtivo && (
        <div className="fixed inset-0 z-[9999] bg-neutral-950/95 flex flex-col items-center justify-end sm:justify-center p-0 sm:p-4" onClick={() => setGifAtivo(null)}>
          <div className="w-full max-w-sm bg-neutral-900 rounded-t-3xl sm:rounded-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border border-white/5 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h4 className="text-center font-black uppercase text-emerald-400 mb-4 text-lg">{nomeExercicio(gifAtivo.nome)}</h4>

            {/* Verifica se a URL é um MP4 ou um GIF */}
            {gifAtivo.url?.includes('.mp4') ? (
              <video src={gifAtivo.url} autoPlay loop muted playsInline className="w-full rounded-xl mb-2" />
            ) : (
              <img src={gifAtivo.url} className="w-full rounded-xl mb-2" onError={(e) => { e.target.src = "https://media.giphy.com/media/3o7TKMGpxxS06DclhS/giphy.gif"; }} />
            )}

            {/* Se houver o 2º ângulo da câmera (-2.mp4), ele renderiza aqui embaixo! */}
            {gifAtivo.url2 && (
              <video src={gifAtivo.url2} autoPlay loop muted playsInline className="w-full rounded-xl mt-2" />
            )}

            <button onClick={() => setGifAtivo(null)} className="w-full h-12 mt-4 bg-emerald-500 text-neutral-950 rounded-xl font-black uppercase hover:bg-emerald-500 transition-all text-base">Fechar</button>
          </div>
        </div>
      )}

      {modalidade === 'ia' && etapaIA === 'reavaliar' && reavaliacao ? (
        <form onSubmit={enviarReavaliacao} className="flex flex-col gap-4 pb-10 max-w-md w-full mx-auto">
          <div className="text-center">
            <div className={`text-5xl mb-2 ${carregandoIA ? 'animate-pulse' : ''}`}>📋</div>
            <h2 className="text-xl font-black uppercase tracking-tighter">{carregandoIA ? "Recalculando seu plano..." : "Reavaliação"}</h2>
            <p className="text-xs text-neutral-400 mt-1">Atualize seus dados: a IA recalcula calorias e água, monta um treino novo e atualiza o radar e o cardápio.</p>
          </div>

          <label className="text-[11px] font-black uppercase text-neutral-400">Peso de hoje (kg)
            <input required inputMode="decimal" value={reavaliacao.peso} onChange={e => setReavaliacao({ ...reavaliacao, peso: e.target.value })}
              className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white text-lg font-black text-center outline-none focus:border-emerald-500" placeholder="Ex.: 95,4" />
          </label>

          <div>
            <label className="text-[11px] font-black uppercase text-neutral-400">Altura
              <input required inputMode="decimal" value={reavaliacao.altura} onChange={e => setReavaliacao({ ...reavaliacao, altura: e.target.value })}
                className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white text-lg font-black text-center outline-none focus:border-emerald-500" placeholder="1,60 ou 160" />
            </label>
            <DicaAltura altura={reavaliacao.altura} />
          </div>

          <div>
            <p className="text-[11px] font-black uppercase text-neutral-400 mb-1">Objetivo agora</p>
            <div className="grid grid-cols-3 gap-2">
              {[["Emagrecimento", "🔥"], ["Hipertrofia", "💪"], ["Manutenção", "⚖️"]].map(([valor, icone]) => (
                <button type="button" key={valor} onClick={() => setReavaliacao({ ...reavaliacao, meta: valor })}
                  className={`min-h-12 p-3 rounded-xl text-[11px] font-black uppercase ${reavaliacao.meta === valor ? "bg-emerald-600 text-white" : "bg-neutral-800 text-neutral-300"}`}>{icone}<br />{valor}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-[11px] font-black uppercase text-neutral-400">Dias por semana
              <select value={reavaliacao.diasTreino} onChange={e => setReavaliacao({ ...reavaliacao, diasTreino: e.target.value })}
                className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500">
                {["2", "3", "4", "5", "6"].map(d => <option key={d} value={d}>{d} dias</option>)}
              </select>
            </label>
            <label className="text-[11px] font-black uppercase text-neutral-400">Nível
              <select value={reavaliacao.nivel} onChange={e => setReavaliacao({ ...reavaliacao, nivel: e.target.value })}
                className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500">
                {["Iniciante", "Intermediário", "Avançado"].map(n => <option key={n}>{n}</option>)}
              </select>
            </label>
          </div>

          <label className="text-[11px] font-black uppercase text-neutral-400">Gênero biológico
            <select required value={reavaliacao.genero} onChange={e => setReavaliacao({ ...reavaliacao, genero: e.target.value })}
              className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500">
              <option value="">Selecione...</option>
              <option value="Masculino">Masculino</option>
              <option value="Feminino">Feminino</option>
            </select>
          </label>

          <label className="text-[11px] font-black uppercase text-neutral-400">Horário do treino
            <input type="time" value={reavaliacao.horarioTreino} onChange={e => setReavaliacao({ ...reavaliacao, horarioTreino: e.target.value })}
              className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0 text-[11px] font-black uppercase text-neutral-400">Entra no trabalho
              <input type="time" value={reavaliacao.trabalhoInicio} onChange={e => setReavaliacao({ ...reavaliacao, trabalhoInicio: e.target.value })}
                className="mt-1 w-full min-w-0 bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500" />
            </label>
            <label className="min-w-0 text-[11px] font-black uppercase text-neutral-400">Sai do trabalho
              <input type="time" value={reavaliacao.trabalhoFim} onChange={e => setReavaliacao({ ...reavaliacao, trabalhoFim: e.target.value })}
                className="mt-1 w-full min-w-0 bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500" />
            </label>
          </div>

          <label className="text-[11px] font-black uppercase text-neutral-400">Rotina fora do treino
            <select value={reavaliacao.rotinaDia} onChange={e => setReavaliacao({ ...reavaliacao, rotinaDia: e.target.value })}
              className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-black outline-none focus:border-emerald-500">
              <option value="">Não informado</option>
              <option value="sentado">Sentado a maior parte do dia</option>
              <option value="em_pe">Em pé ou andando bastante</option>
              <option value="pesado">Trabalho braçal pesado</option>
            </select>
          </label>

          <label className="text-[11px] font-black uppercase text-neutral-400">Lesões ou dores
            <input value={reavaliacao.lesoes} onChange={e => setReavaliacao({ ...reavaliacao, lesoes: e.target.value })}
              className="mt-1 w-full bg-neutral-800 border border-white/5 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" placeholder="Ex.: joelho direito, lombar (ou deixe vazio)" />
          </label>

          <button disabled={carregandoIA} className="w-full h-12 bg-emerald-500 text-neutral-950 rounded-xl font-semibold uppercase shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-60">
            {carregandoIA ? "⏳ A IA está montando..." : "🤖 Recalcular meu plano"}
          </button>
          <button type="button" disabled={carregandoIA} onClick={() => setEtapaIA(planoSemanalIA.length ? 'treino_ia' : 'escolher_objetivo')} className="h-12 text-xs font-black uppercase text-neutral-400">Cancelar</button>
        </form>
      ) : modalidade === 'ia' && etapaIA === 'resultado_reavaliacao' && resultadoReavaliacao ? (
        <div className="flex flex-col gap-4 pb-10 max-w-md w-full mx-auto">
          <div className="text-center">
            <div className="text-5xl mb-2">📊</div>
            <h2 className="text-xl font-black uppercase tracking-tighter">Seu plano foi atualizado</h2>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Peso", `${String(resultadoReavaliacao.antes.peso).replace(".", ",")} kg`, `${String(resultadoReavaliacao.depois.peso).replace(".", ",")} kg`],
              ["Calorias", `${resultadoReavaliacao.antes.calorias ?? "--"}`, `${resultadoReavaliacao.depois.calorias ?? "--"} kcal`],
              ["Água", `${resultadoReavaliacao.antes.aguaLitros ?? "--"} L`, `${resultadoReavaliacao.depois.aguaLitros ?? "--"} L`],
            ].map(([rotulo, antes, depois]) => (
              <div key={rotulo} className="bg-neutral-900 border border-white/5 rounded-xl p-3">
                <p className="text-[10px] font-black uppercase text-neutral-400">{rotulo}</p>
                <p className="text-[11px] text-neutral-500 line-through">{antes}</p>
                <p className="text-sm font-black text-white">{depois}</p>
              </div>
            ))}
          </div>
          {resultadoReavaliacao.antes.meta !== resultadoReavaliacao.depois.meta && (
            <p className="text-xs text-center font-bold text-emerald-300">Objetivo: {resultadoReavaliacao.antes.meta} → {resultadoReavaliacao.depois.meta}</p>
          )}
          <div className="bg-emerald-600/10 border border-emerald-500/30 rounded-2xl p-4">
            <p className="text-sm font-bold text-neutral-100">{resultadoReavaliacao.sugestao}</p>
          </div>
          <AvisoAjuste ajuste={resultadoReavaliacao.plano?.ajusteObjetivo} />
          {resultadoReavaliacao.exerciciosRemovidosPorLesao?.length > 0 && (
            <p className="text-[11px] text-amber-300 font-bold">🩹 Evitados por lesão: {resultadoReavaliacao.exerciciosRemovidosPorLesao.join(", ")}</p>
          )}
          {resultadoReavaliacao.cardapioPendente ? (
            <p className="text-[11px] text-neutral-400">🍽️ Seu cardápio também vai mudar: abra o <b>Chat & Consultoria</b> e a IA já monta o novo com estes dados, sem você precisar pedir.</p>
          ) : (
            <p className="text-[11px] text-neutral-400">🍽️ Para o cardápio novo, abra o <b>Chat & Consultoria</b> e peça: "monte meu cardápio novo". Ele já usa o peso e o objetivo atualizados.</p>
          )}
          <button onClick={() => setEtapaIA('treino_ia')} className="w-full h-12 bg-emerald-500 text-neutral-950 rounded-xl font-semibold uppercase shadow-lg shadow-emerald-500/20 active:scale-95 transition-all">🏋️ Ver meu novo treino</button>
          {aoAbrirChat && (
            <button type="button" onClick={() => aoAbrirChat(resultadoReavaliacao.cardapioPendente ? "" : "Monte meu cardápio novo")} className="w-full h-12 bg-neutral-800 border border-white/5 text-neutral-50 rounded-xl font-semibold uppercase active:scale-95 transition-all">🍽️ Ver meu novo cardápio</button>
          )}
        </div>
      ) : modalidade === 'ia' && etapaIA === 'escolher_objetivo' ? (
        <div className="flex-1 flex flex-col justify-center gap-6">
          <div className="text-center mb-4">
            <div className={`text-6xl mb-4 ${carregandoIA ? 'animate-pulse' : ''}`}>🤖</div>
            <h2 className="text-2xl font-black uppercase tracking-tighter">{carregandoIA ? "Calculando..." : "Defina seu Foco"}</h2>
          </div>
          {/* ✅ Mostra o que a IA vai usar do cadastro (dias, nível, lesões) */}
          <div className="bg-neutral-900 border border-emerald-500/30 rounded-2xl p-4 text-center -mt-2">
            <p className="text-[10px] text-emerald-400 uppercase font-black tracking-widest mb-1">A IA vai usar o seu cadastro</p>
            <p className="text-sm font-bold text-neutral-200">
              {perfil?.genero ? `${perfil.genero} · ` : ""}{String(perfil?.diasTreino || "5").match(/\d+/)?.[0] || 5} dias/semana · {perfil?.nivel || "Intermediário"}
              {perfil?.lesoes && !/^\s*(nenhuma?|n[aã]o)?\s*$/i.test(perfil.lesoes) ? ` · Protege: ${perfil.lesoes}` : " · Sem lesões"}
            </p>
            <p className="text-[10px] text-neutral-500 mt-1">Para mudar dias, nível ou lesões, edite seu perfil antes de gerar.</p>
          </div>
          {[
            { valor: "Hipertrofia", rotulo: "💪 Hipertrofia" },
            { valor: "Emagrecimento", rotulo: "🔥 Emagrecimento" },
          ].map(({ valor, rotulo }) => {
            const doCadastro = new RegExp(valor.slice(0, 6), "i").test(String(perfil?.meta || ""));
            return (
              <button key={valor} disabled={carregandoIA} onClick={() => gerarTreinoIA(valor)}
                className={`w-full p-6 rounded-3xl font-black uppercase italic active:scale-95 transition-all text-lg ${doCadastro ? "bg-emerald-500 text-neutral-950 shadow-lg shadow-emerald-500/20" : "bg-neutral-900 border border-white/5"}`}>
                {rotulo}
                {doCadastro && <span className="block text-[10px] not-italic tracking-widest mt-1 opacity-90">✓ Seu objetivo no cadastro</span>}
              </button>
            );
          })}
          <p className="text-[10px] text-center text-neutral-500">O cardápio do chat segue o objetivo do cadastro. Se escolher outro aqui, só o treino muda.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 pb-10">
          {modalidade === 'ia' && planoSemanalIA.length > 0 && (
            <>
              <div className="bg-neutral-900 border border-emerald-500/30 p-4 rounded-2xl mb-2 text-center">
                <p className="text-xs text-emerald-400 uppercase font-black tracking-widest mb-1">Planejamento Ativo</p>
                <h4 className="text-base font-black uppercase italic">{faseTreino || "Plano Elite IA"}</h4>
                {/* ✅ Treino salvo de uma versão antiga (sem descanso): convida a refazer */}
                {!planoSemanalIA.some(d => (d.exercicios || []).some(e => e.descanso)) && (
                  <p className="text-[11px] text-amber-300 font-bold mt-2">⚠️ Este treino é de uma versão antiga. Gere um novo: agora com tempo de descanso, semana equilibrada e proteção para lesões.</p>
                )}
                <button onClick={abrirReavaliacao} className="mt-3 text-[11px] font-black uppercase tracking-wider text-emerald-300 border border-emerald-500/40 rounded-full px-4 py-1.5 hover:bg-emerald-600 hover:text-white transition-colors">🔄 Reavaliar e gerar novo treino</button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none overscroll-x-contain w-full max-w-full">
                {diasSemanas.map((dia) => (
                  <button key={dia} onClick={() => setDiaSelecionado(dia)} className={`px-4 h-12 rounded-full text-xs font-black uppercase transition-all ${diaSelecionado === dia ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30' : 'bg-neutral-800 text-neutral-300'}`}>{dia.slice(0, 3)}</button>
                ))}
              </div>
            </>
          )}

          {modalidade !== 'ia' && (
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-none">
              {['A', 'B', 'C', 'Casa'].map(letra => (
                <button
                  key={letra}
                  onClick={() => setTreinoFixosAtivo(letra)}
                  className={`px-4 h-12 rounded-full text-sm font-black whitespace-nowrap transition-all ${treinoFixosAtivo === letra ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30' : 'bg-white/10 text-neutral-400 hover:bg-white/20'}`}
                >
                  {letra === 'Casa' ? 'Treino Casa ⏱️' : `Ficha ${letra}`}
                </button>
              ))}
            </div>
          )}

          {(() => {
            let exerciciosDoDia = [];
            if (modalidade === 'ia') {
              const rotina = planoSemanalIA.find(t => String(t.dia || "").toLowerCase().includes(diaSelecionado.toLowerCase()));
              exerciciosDoDia = rotina?.exercicios || [];
              if (exerciciosDoDia.length === 0) return <div className="bg-neutral-900 p-8 rounded-3xl text-center border border-white/5"><p className="text-neutral-400 text-sm font-black uppercase">Descanso! 🧘‍♂️</p></div>;
              if (rotina?.foco) {
                exerciciosDoDia = [{ __foco: rotina.foco }, ...exerciciosDoDia];
              }
            } else { exerciciosDoDia = treinosFixosData[treinoFixosAtivo]; }

            return exerciciosDoDia.map((ex, i) => ex.__foco ? (
              <div key="foco" className="bg-emerald-600/10 border border-emerald-500/30 px-5 py-3 rounded-2xl">
                <p className="text-[10px] text-emerald-400 uppercase font-black tracking-widest">Foco do dia</p>
                <p className="text-base font-black uppercase italic text-white">{ex.__foco}</p>
              </div>
            ) : (
              <div key={i} className="bg-neutral-900 border border-white/5 p-5 rounded-3xl shadow-xl">
                <h4 className="text-base font-black uppercase italic text-white mb-3">{nomeExercicio(ex.nome)}</h4>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-black px-3 py-1.5 rounded-lg uppercase tabular-nums">{ex.series}X {ex.reps} REPS</span>
                  {ex.descanso && <span className="bg-white/10 text-neutral-300 text-[10px] font-black px-3 py-1.5 rounded uppercase">⏱ {ex.descanso}</span>}

                  {/* 🔥 BOTÃO QUE ACIONA A INTELIGÊNCIA UNIVERSAL */}
                  <button onClick={() => handleAbrirVideo(ex)} className="bg-neutral-800 text-neutral-50 text-xs font-black px-4 h-12 rounded-full uppercase hover:bg-emerald-500 hover:text-neutral-950 ml-auto transition-all">▶ VER VÍDEO</button>
                </div>
                {ex.obs && <div className="bg-black/50 p-3 rounded-xl mt-3 border-l-4 border-emerald-500"><p className="text-neutral-300 text-xs font-bold uppercase italic"><span className="text-emerald-400 font-black">Coach:</span> {ex.obs}</p></div>}
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  );
};

export default ListaExercicios;