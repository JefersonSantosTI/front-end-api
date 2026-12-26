// =========================================================================
// 🎯 PROGRESSO ATÉ A META (barra do Radar de Evolução)
// Mede o caminho já andado: 0% no peso inicial e 100% na meta.
//  • Emagrecimento: (inicial - atual) / (inicial - meta)
//  • Ganho de massa: (atual - inicial) / (meta - inicial)
// O ponto de partida é a 1ª avaliação do objetivo atual (aluno.avaliacoes).
// Sem histórico, vale o peso do cadastro, ou seja, começa em 0%.
// =========================================================================

const num = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
const fmt = (n) => Number(n).toFixed(1).replace(".", ",");
const limitar = (n) => Math.min(Math.max(n, 0), 100);

const tipoDoObjetivo = (texto) => {
    const t = String(texto || "");
    if (/emagre|defini|perd|secar/i.test(t)) return "emagrecer";
    if (/hipertrof|massa|ganh/i.test(t)) return "ganhar";
    return "manter";
};

const massaMagraDe = (peso, medidas) => {
    const p = num(peso);
    const bf = num(medidas?.percentualGordura);
    return p > 0 && bf > 0 ? p * (1 - bf / 100) : 0;
};

// Avaliações do objetivo atual, da mais antiga para a mais nova. Se o aluno
// trocou de objetivo, as avaliações do objetivo anterior não contam.
const avaliacoesDoObjetivo = (avaliacoes, tipo) => {
    const lista = (Array.isArray(avaliacoes) ? avaliacoes : []).filter((av) => num(av?.peso) > 0);
    let inicio = lista.length;
    while (inicio > 0 && (!lista[inicio - 1].objetivo || tipoDoObjetivo(lista[inicio - 1].objetivo) === tipo)) inicio--;
    // Trocou o objetivo sem mudar o peso: a última avaliação é o ponto de partida
    return inicio === lista.length ? lista.slice(-1) : lista.slice(inicio);
};

// "de 10 a 20 semanas" / "de 6 a 11 meses", perdendo de 0,5 a 1 kg por semana
const tempoEstimado = (kg) => {
    const min = Math.max(Math.ceil(kg), 1);
    const max = Math.max(Math.ceil(kg / 0.5), 1);
    if (max > 20) return `de ${Math.max(Math.round(min / 4.345), 1)} a ${Math.round(max / 4.345)} meses`;
    return min === max ? `cerca de ${min} semana${min > 1 ? "s" : ""}` : `de ${min} a ${max} semanas`;
};

// Quem tem mais de 10% do peso inicial a perder recebe etapas menores no caminho
const metaIntermediaria = (inicial, atual, meta) => {
    if (inicial - meta <= inicial * 0.1) return "";
    const cinco = inicial * 0.95;
    const dez = inicial * 0.9;
    if (atual > cinco) {
        return `Primeira meta: chegar a ${fmt(cinco)} kg (5% do peso) e depois a ${fmt(dez)} kg (10%). Tempo estimado até ${fmt(dez)} kg: ${tempoEstimado(atual - dez)}.`;
    }
    if (atual > dez) {
        return `👏 Já perdeu 5% do peso inicial. Próxima meta: ${fmt(dez)} kg (10%). Tempo estimado: ${tempoEstimado(atual - dez)}.`;
    }
    // Depois dos 10%, segue de 5% em 5% até a meta final
    let proxima = dez;
    while (proxima >= atual) proxima -= inicial * 0.05;
    if (proxima <= meta) return "👏 Já perdeu 10% do peso inicial. Agora é a reta final até a meta.";
    return `👏 Já perdeu 10% do peso inicial. Próxima meta: ${fmt(proxima)} kg. Tempo estimado: ${tempoEstimado(atual - proxima)}.`;
};

const textoDoCaminho = (tipo, andou, total, oque = "") => {
    const emagrecer = tipo === "emagrecer";
    if (andou <= -0.05) return `${emagrecer ? "Ganhou" : "Perdeu"} ${fmt(-andou)} kg${oque} desde o início`;
    const valor = fmt(Math.max(andou, 0));
    return `${emagrecer ? "Perdeu" : "Ganhou"} ${valor} kg${total > 0 ? ` de ${fmt(total)} kg` : ""}${oque}`;
};

/**
 * progresso: 0 a 100, ou null quando não dá para medir.
 * caminho: "Perdeu X kg de Y kg". etapa: meta intermediária (texto vazio = não mostrar).
 */
export function calcularProgressoMeta(aluno) {
    const p = num(aluno?.peso);
    let a = num(aluno?.altura);
    if (a > 3) a = a / 100; // digitou 189 (cm) em vez de 1,89 (m)
    const feminino = /^f/i.test(String(aluno?.genero || ""));
    const idade = num(aluno?.idade);
    const menorDeIdade = idade > 0 && idade < 18;
    const tipo = tipoDoObjetivo(aluno?.objetivo || aluno?.meta);
    const massaMagra = massaMagraDe(p, aluno?.medidas);
    const bfIdealMax = feminino ? 24 : 17; // faixa "em forma" (ACE)

    const r = {
        textMeta: "Manutenção / Saúde",
        detalheMeta: "Foco em manter o peso e melhorar a composição corporal.",
        progresso: 100, pesoInicial: null, caminho: "", etapa: "",
    };
    if (tipo === "manter") return r;
    if (!(p > 0 && a > 0)) {
        return { ...r, textMeta: "Meta: não calculada", detalheMeta: "Preencha o peso e a altura para acompanhar o progresso até a meta.", progresso: null };
    }

    const historico = avaliacoesDoObjetivo(aluno?.avaliacoes, tipo);
    const pesoInicial = num(historico[0]?.peso) || p;
    r.pesoInicial = pesoInicial;

    if (tipo === "emagrecer") {
        // Com dobras: peso em que ele chega no %BF ideal mantendo a massa magra.
        // Sem dobras: limite de cima do IMC saudável (24,9).
        const meta = massaMagra ? Math.max(massaMagra / (1 - bfIdealMax / 100), 20 * a * a) : 24.9 * a * a;
        const total = pesoInicial - meta;
        r.textMeta = massaMagra ? `Meta: ${fmt(meta)}kg` : `Meta de IMC saudável: até ${fmt(meta)}kg`;
        r.caminho = textoDoCaminho(tipo, pesoInicial - p, total);
        if (p <= meta) {
            r.progresso = 100;
            r.detalheMeta = "🎉 Meta de peso atingida! Agora o foco é manter e definir.";
            return r;
        }
        r.progresso = total > 0 ? limitar(((pesoInicial - p) / total) * 100) : 0;
        const falta = p - meta;
        r.detalheMeta = `Faltam ${fmt(falta)} kg${massaMagra ? ` para chegar a ${bfIdealMax}% de gordura mantendo ${fmt(massaMagra)} kg de massa magra` : " para entrar na faixa de IMC saudável (até 24,9)"}. Ritmo seguro: 0,5 a 1 kg por semana`;
        // O IMC de adulto e as metas de perda não valem para menores de 18 anos
        if (menorDeIdade) {
            r.detalheMeta += ". Para menores de 18 anos, a meta de peso precisa de acompanhamento profissional.";
            return r;
        }
        r.detalheMeta += `. Nesse ritmo, leva ${tempoEstimado(falta)}.`;
        r.etapa = metaIntermediaria(pesoInicial, p, meta);
        return r;
    }

    if (massaMagra) {
        const ganho = feminino ? 2 : 4; // ganho realista de massa magra em ~12 meses
        const primeira = historico.find((av) => massaMagraDe(av.peso, av.medidas) > 0);
        const inicial = primeira ? massaMagraDe(primeira.peso, primeira.medidas) : massaMagra;
        const andou = massaMagra - inicial;
        r.textMeta = `Meta: ${fmt(inicial + ganho)}kg de massa magra`;
        r.progresso = limitar((andou / ganho) * 100);
        r.caminho = textoDoCaminho(tipo, andou, ganho, " de massa magra");
        r.detalheMeta = `Massa magra atual: ${fmt(massaMagra)} kg. ${andou >= ganho ? "🎉 Meta de massa magra atingida!" : `Objetivo: +${ganho} kg de músculo em cerca de 12 meses.`}`;
        return r;
    }

    const meta = 25 * a * a;
    const total = meta - pesoInicial;
    if (total <= 0) {
        // Já começou acima da referência: só o peso não mostra se ganhou músculo
        r.textMeta = "Meta: ganhar massa magra";
        r.detalheMeta = "Faça a avaliação de dobras para acompanhar a massa magra.";
        r.progresso = null;
        return r;
    }
    r.textMeta = `Meta: ${fmt(meta)}kg`;
    r.caminho = textoDoCaminho(tipo, p - pesoInicial, total);
    r.progresso = limitar(((p - pesoInicial) / total) * 100);
    r.detalheMeta = p < meta
        ? `Faltam ${fmt(meta - p)} kg. Ritmo saudável: 0,25 a 0,5 kg por semana.`
        : "🎉 Meta de peso atingida! Faça a avaliação de dobras para acompanhar a massa magra.";
    return r;
}
