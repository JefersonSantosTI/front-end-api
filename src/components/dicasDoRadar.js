// =========================================================
// DICAS PRONTAS DO RADAR
// Usadas no plano grátis (uma por dia, em rodízio) e como reserva do plano pago
// quando a análise da IA não chega. A primeira de cada lista é a mensagem original.
// "extra" sempre começa com um verbo no infinitivo: ele completa "... para {extra}."
// =========================================================

const DICAS_POR_META = {
    emagrecimento: [
        { destaque: "a oxidação de gordura ativa", extra: "priorizar a ingestão de proteínas na sua dieta de hoje" },
        { destaque: "a saciedade ao longo do dia", extra: "colocar legumes e salada no almoço e no jantar" },
        { destaque: "a hidratação constante", extra: "manter uma garrafa de água sempre por perto" },
        { destaque: "a preservação dos músculos", extra: "manter a carga do treino mesmo comendo um pouco menos" },
        { destaque: "o gasto de energia fora do treino", extra: "caminhar um pouco mais e usar as escadas hoje" },
        { destaque: "o sono de qualidade", extra: "deixar o celular de lado um pouco antes de dormir" },
        { destaque: "as escolhas simples", extra: "trocar o suco pela fruta inteira, que tem mais fibras" },
        { destaque: "o planejamento das refeições", extra: "deixar o lanche da tarde pronto e evitar a fome de última hora" },
        { destaque: "a constância acima da perfeição", extra: "fazer o básico bem feito hoje, sem pular refeições" },
        { destaque: "a mastigação e o ritmo", extra: "comer com calma e perceber quando já está satisfeito" },
    ],
    hipertrofia: [
        { destaque: "o ganho de massa magra", extra: "garantir proteína e calorias suficientes na sua dieta de hoje" },
        { destaque: "a progressão de carga", extra: "tentar uma repetição a mais no primeiro exercício, com boa técnica" },
        { destaque: "a recuperação muscular", extra: "dormir bem hoje, porque é no descanso que o músculo cresce" },
        { destaque: "a energia para treinar", extra: "comer um carboidrato de fácil digestão antes do treino" },
        { destaque: "o controle do movimento", extra: "descer o peso devagar e sentir o músculo trabalhar" },
        { destaque: "a proteína bem distribuída", extra: "incluir uma fonte de proteína em cada refeição do dia" },
        { destaque: "o descanso entre as séries", extra: "respeitar o tempo de pausa e manter a força até o fim" },
        { destaque: "a hidratação no treino", extra: "beber água antes, durante e depois da sessão" },
        { destaque: "as calorias de qualidade", extra: "somar alimentos densos como aveia, castanhas e azeite" },
        { destaque: "a amplitude completa", extra: "reduzir um pouco a carga se o movimento estiver ficando curto" },
    ],
    performance: [
        { destaque: "o condicionamento e a saúde", extra: "equilibrar carboidratos e proteínas na sua dieta de hoje" },
        { destaque: "a mobilidade das articulações", extra: "caprichar no aquecimento antes de começar o treino" },
        { destaque: "a energia estável", extra: "manter horários parecidos para as suas refeições" },
        { destaque: "a recuperação ativa", extra: "fazer um alongamento leve no fim do dia" },
        { destaque: "a hidratação ao longo do dia", extra: "distribuir a água da manhã até a noite, sem deixar para o fim" },
        { destaque: "a respiração no esforço", extra: "soltar o ar na fase mais difícil de cada repetição" },
        { destaque: "a variedade no prato", extra: "colocar cores diferentes de legumes e frutas nas refeições" },
        { destaque: "o sono que rende", extra: "ir para a cama em um horário parecido todos os dias" },
        { destaque: "a postura e a estabilidade", extra: "manter o abdômen firme em todos os exercícios" },
        { destaque: "a constância da rotina", extra: "reservar um horário fixo para se movimentar hoje" },
    ],
};

const listaDaMeta = (meta = "") => {
    const m = String(meta).toLowerCase();
    if (/hipertrof|massa/.test(m)) return DICAS_POR_META.hipertrofia;
    if (/perform|manuten|condicion|sa[uú]de/.test(m)) return DICAS_POR_META.performance;
    return DICAS_POR_META.emagrecimento;
};

// Mesmo fuso do servidor: a mensagem vira à meia-noite de São Paulo
export const diaDeHoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export const dicaDoDia = (meta, dia = diaDeHoje(), recomposicao = false) => {
    // Na recomposição corporal não há superávit: ficam de fora as dicas de comer mais calorias
    const lista = listaDaMeta(meta).filter((d) => !recomposicao || !/calorias|calóricos|densos/.test(d.destaque + d.extra));
    return lista[Math.floor(Date.parse(`${dia}T00:00:00Z`) / 86400000) % lista.length];
};
