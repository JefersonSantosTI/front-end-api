// Funções do lembrete de água usadas no Portal do Aluno e no painel do usuário final

// 💧 Mesma conta do servidor: divide a meta pelos avisos do horário escolhido
export const metaAguaEmMl = (meta) => {
    const n = parseFloat(String(meta || "").replace(",", ".").match(/[\d.]+/)?.[0]);
    if (!n) return 3000;
    return n < 100 ? Math.round(n * 1000) : Math.round(n);
};
export const previaLembretes = (meta, { horaInicio, horaFim, intervaloHoras }) => {
    const ini = Number(horaInicio), fim = Number(horaFim), passo = Math.max(Number(intervaloHoras) || 1, 1);
    if (!Number.isFinite(ini) || !Number.isFinite(fim)) return null;
    const horas = ((fim - ini) % 24 + 24) % 24;
    const avisos = Math.floor(horas / passo) + 1;
    // Igual ao servidor: arredonda de 10 em 10 para cima, mínimo 150ml e máximo 750ml por aviso
    const metaMl = metaAguaEmMl(meta);
    const ml = Math.min(Math.max(Math.ceil(metaMl / avisos / 10) * 10, 150), 750, Math.ceil(metaMl / 10) * 10);
    const lista = Array.from({ length: avisos }, (_, i) => `${(ini + i * passo) % 24}h`);
    return { avisos, ml, lista };
};
export const litros = (ml) => (ml / 1000).toFixed(1).replace(".", ",");

// ✅ FUNÇÃO OBRIGATÓRIA PARA O PUSH FUNCIONAR NO IPHONE/ANDROID
export const urlBase64ToUint8Array = (base64String) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
};
