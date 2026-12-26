// ✅ Altura sempre em METROS: aceita 1.60, "1,60", 160, "160 cm" e "1m60"
export const parseAltura = (val) => {
    const texto = String(val ?? "").trim().replace(/^(\d)\s*m\s*(\d{2})$/i, "$1.$2").replace(",", ".");
    const n = parseFloat(texto) || 0;
    return n > 3 ? Number((n / 100).toFixed(2)) : n;
};

// Mesma faixa que o servidor aceita. Fora dela, ele usaria 1,70 m como estimativa.
export const alturaValida = (val) => {
    const a = parseAltura(val);
    return a >= 1.2 && a <= 2.3;
};

export const AVISO_ALTURA = "Confira a altura: digite em metros (1,60) ou em centímetros (160).";
