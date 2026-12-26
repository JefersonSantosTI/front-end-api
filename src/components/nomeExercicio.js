// Nome do exercício com acentos, SÓ PARA MOSTRAR NA TELA.
// O nome salvo ("Elevacao Lateral") é a chave que acha o vídeo e o histórico de cargas:
// nunca salve nem envie para a API o texto devolvido por esta função.
const COM_ACENTO = {
    elevacao: "Elevação", pelvica: "Pélvica", gluteo: "Glúteo", gluteos: "Glúteos", maquina: "Máquina",
    avanco: "Avanço", abducao: "Abdução", pe: "Pé", flexao: "Flexão", braco: "Braço",
    biceps: "Bíceps", triceps: "Tríceps", isometrica: "Isométrica", estacionaria: "Estacionária",
};

export const nomeExercicio = (nome) =>
    String(nome ?? "").replace(/[\p{L}]+/gu, (palavra) => {
        const certa = COM_ACENTO[palavra.toLowerCase()];
        if (!certa) return palavra;
        return palavra[0] === palavra[0].toLowerCase() ? certa.toLowerCase() : certa;
    });
