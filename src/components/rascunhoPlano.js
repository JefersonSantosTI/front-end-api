// O plano da IA chega em aluno.planoRascunho e só vira o plano do aluno depois da aprovação.
// Para revisar, o editor abre o rascunho; sem rascunho, abre o plano atual.
export const planoParaRevisar = (aluno) => {
    const r = aluno?.planoRascunho;
    if (!r) return aluno;
    return { ...aluno, treinoSemanal: r.treinoSemanal, dietaPrescrita: r.dietaPrescrita, metaAgua: r.metaAgua || aluno.metaAgua, resumoIA: r.resumoIA };
};
