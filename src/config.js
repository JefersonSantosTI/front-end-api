// =========================================================
// CONFIGURAÇÃO ÚNICA DO FRONT-END
// Antes o App.jsx usava "api-backend-treino-fit.onrender.com" e o chat/pagamentos
// usavam "api.treinofit.app.br". Agora todo mundo lê daqui.
// Para trocar sem mexer no código, crie um arquivo .env na raiz do front com:
//   VITE_API_URL=https://api.treinofit.app.br
//   VITE_VAPID_PUBLIC_KEY=<a chave PÚBLICA nova gerada no back-end>
// =========================================================

export const API_BASE = (import.meta.env.VITE_API_URL || "https://api.treinofit.app.br").replace(/\/+$/, "");
export const API_URL = `${API_BASE}/api`;

export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || "";
