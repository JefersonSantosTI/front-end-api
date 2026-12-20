// =========================================================================
// 💡 SUGESTÃO AUTOMÁTICA DE CARGA
// Regra simples, só olha as 2 últimas séries registradas do exercício:
//  • 2x "Fácil" seguidas com a mesma carga  → sugere subir (+1kg até 10kg, +2kg acima)
//  • 2x "Difícil" seguidas com a mesma carga → sugere manter, ou reduzir um passo
//  • qualquer outra combinação                → nenhuma sugestão
// A sugestão é só um convite: o aluno decide se usa ou não.
// =========================================================================

export const passoDeCarga = (carga) => (Number(carga) < 10 ? 1 : 2);

const formatar = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function sugerirCarga(historico = []) {
    const validos = (historico || []).filter((h) => Number.isFinite(Number(h?.carga)) && h?.esforco);
    if (validos.length < 2) return null;

    const [penultimo, ultimo] = validos.slice(-2);
    const carga = Number(ultimo.carga);
    if (Number(penultimo.carga) !== carga || penultimo.esforco !== ultimo.esforco) return null;

    const passo = passoDeCarga(carga);

    if (ultimo.esforco === 'facil') {
        const nova = carga + passo;
        return {
            tipo: 'subir',
            cargaSugerida: nova,
            titulo: `Tente +${formatar(passo)}kg`,
            texto: `Você marcou Fácil 2 vezes seguidas com ${formatar(carga)}kg. Que tal tentar ${formatar(nova)}kg?`,
        };
    }

    if (ultimo.esforco === 'dificil') {
        const nova = Math.max(carga - passo, 0);
        return {
            tipo: 'manter',
            cargaSugerida: nova,
            titulo: 'Segure a carga',
            texto: `Você marcou Difícil 2 vezes seguidas com ${formatar(carga)}kg. Mantenha e capriche na execução, ou reduza para ${formatar(nova)}kg se a postura estiver sofrendo.`,
        };
    }

    return null;
}
