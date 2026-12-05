// =========================================================
// DUAS "ÁREAS" (DOIS APPS) NO MESMO DOMÍNIO
//  - Treino Fit      -> usuário final       -> treinofit.app.br/
//  - Treino Fit PRO  -> personal e aluno    -> treinofit.app.br/pro
//
// Cada área tem o SEU manifest (nome, ícone, start_url, id). Assim, quando o
// aluno instala o app a partir de /pro, o ícone abre direto no Portal do Aluno,
// e não na página de vendas do usuário comum.
//
// A mesma regra está duplicada (em versão mínima) no <head> do index.html,
// porque o manifest precisa ser escolhido ANTES do React carregar.
// =========================================================

export const CAMINHO_PRO = "/pro";

// Telas que pertencem a cada área (usadas para manter a URL coerente)
export const ETAPAS_PRO = new Set(["login_personal", "personal", "login_aluno", "aluno", "matricula_externa"]);
export const ETAPAS_USUARIO = new Set(["login", "onboarding", "home"]);

const MANIFEST_PRO = "/manifest-pro.webmanifest";
const MANIFEST_USUARIO = "/manifest-usuario.webmanifest";

// /pro, /pro/..., /personal (link antigo) ou link de matrícula (?ref=)
export function ehAreaPro(loc = window.location) {
    return /^\/(pro|personal)(\/|$)/i.test(loc.pathname) || new URLSearchParams(loc.search).has("ref");
}

// true quando aberto pelo ícone instalado (iPhone e Android)
export function rodandoComoApp() {
    return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

// Troca nome, título e manifest da página para a área atual
export function aplicarIdentidadeDoApp(pro = ehAreaPro()) {
    const nome = pro ? "Treino Fit PRO" : "Treino Fit";
    document.title = nome;

    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
        link = document.createElement("link");
        link.rel = "manifest";
        document.head.appendChild(link);
    }
    const href = pro ? MANIFEST_PRO : MANIFEST_USUARIO;
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);

    // Nome que o iPhone usa no ícone da tela de início
    let titulo = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (!titulo) {
        titulo = document.createElement("meta");
        titulo.name = "apple-mobile-web-app-title";
        document.head.appendChild(titulo);
    }
    titulo.content = nome;
}

// Mantém a URL na área certa conforme a tela aberta.
// Ex.: o aluno termina a matrícula -> URL vira /pro (e o "Adicionar à Tela de
// Início" instala o app PRO). Usa replaceState: não recarrega nem cria histórico.
export function sincronizarUrlComEtapa(etapa) {
    const naPro = ehAreaPro();
    if (ETAPAS_PRO.has(etapa) && !naPro) {
        window.history.replaceState({}, "", CAMINHO_PRO);
    } else if (ETAPAS_USUARIO.has(etapa) && naPro) {
        window.history.replaceState({}, "", "/");
    } else if (naPro && !/^\/pro(\/|$)/i.test(window.location.pathname)) {
        // link antigo (/personal ou /?ref=) -> endereço oficial /pro, mantendo o ?ref=
        window.history.replaceState({}, "", CAMINHO_PRO + window.location.search);
    }
    aplicarIdentidadeDoApp();
}
