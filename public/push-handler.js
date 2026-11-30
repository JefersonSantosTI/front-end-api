// =========================================================
// Carregado pelo Service Worker do VitePWA (ver vite.config.js -> workbox.importScripts)
// Mostra a notificação de água que o back-end envia e abre o app ao tocar nela.
// =========================================================

self.addEventListener("push", (event) => {
    let dados = {};
    try {
      dados = event.data ? event.data.json() : {};
    } catch {
      dados = { body: event.data ? event.data.text() : "" };
    }
  
    event.waitUntil(
      self.registration.showNotification(dados.title || "Treino Fit", {
        body: dados.body || "Hora de beber água 💧",
        icon: dados.icon || "/logo192.png",
        badge: "/logo192.png",
        tag: dados.tag || "lembrete-agua", // substitui a anterior em vez de empilhar
        renotify: true,
        vibrate: [120, 60, 120],
        data: { url: dados.url || "/" },
      })
    );
  });
  
  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || "/";
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
        for (const janela of janelas) {
          if ("focus" in janela) return janela.focus();
        }
        return self.clients.openWindow(url);
      })
    );
  });
  