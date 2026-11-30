// =========================================================
// Carregado pelo Service Worker do VitePWA (ver vite.config.js -> workbox.importScripts)
// Mostra a notificação de água que o back-end envia e abre o app ao tocar nela.
// Botão "✅ Bebi": registra a água sem abrir o app (Android e computador).
// No iPhone o iOS não mostra botões em notificação web: o aluno toca e marca no app.
// =========================================================

const avisarJanelas = (mensagem) =>
  self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then((janelas) => janelas.forEach((j) => j.postMessage(mensagem)));

self.addEventListener("push", (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = { body: event.data ? event.data.text() : "" };
  }

  const opcoes = {
    body: dados.body || "Hora de beber água 💧",
    icon: dados.icon || "/logo192.png",
    badge: "/logo192.png",
    tag: dados.tag || "lembrete-agua", // substitui a anterior em vez de empilhar
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: dados.url || "/", bebiUrl: dados.bebiUrl || "", ml: Number(dados.ml) || 0 },
  };
  if (dados.bebiUrl && dados.ml) {
    opcoes.actions = [{ action: "bebi", title: `✅ Bebi ${dados.ml}ml` }];
  }

  event.waitUntil(self.registration.showNotification(dados.title || "Treino Fit", opcoes));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const dados = event.notification.data || {};

  // Tocou no botão "✅ Bebi": registra direto no servidor, sem abrir o app
  if (event.action === "bebi" && dados.bebiUrl) {
    event.waitUntil(
      fetch(dados.bebiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ml: dados.ml }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((agua) => {
          avisarJanelas({ tipo: "agua-atualizada", agua });
          const litros = (n) => (n / 1000).toFixed(1).replace(".", ",");
          return self.registration.showNotification(agua.metaBatida ? "🏆 Meta de água batida!" : "✅ Anotado!", {
            body: agua.metaBatida
              ? `Você bebeu ${litros(agua.ml)} L hoje. Os lembretes param até amanhã.`
              : `Hoje: ${litros(agua.ml)} L de ${litros(agua.meta)} L. Faltam ${litros(agua.falta)} L.`,
            icon: "/logo192.png",
            badge: "/logo192.png",
            tag: "lembrete-agua",
            silent: true,
          });
        })
        .catch(() => self.clients.openWindow(dados.url || "/"))
    );
    return;
  }

  const url = dados.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if ("focus" in janela) return janela.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
