import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // 🔥 1. Importamos o motor das rotas aqui!
import './index.css'
import App from './App.jsx'

// 📱 App instalado no iPhone: às vezes o iOS abre o app com a página de trás
// deslocada (rolada) atrás das telas fixas, e o arrasto do dedo vai para ela,
// dando a sensação de tela congelada. Ao abrir (ou voltar do segundo plano
// pelo histórico), a página de trás volta para o topo.
if (document.documentElement.classList.contains('app-instalado')) {
  const voltarAoTopo = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0)
  }
  window.addEventListener('pageshow', voltarAoTopo)
  window.addEventListener('orientationchange', () => setTimeout(voltarAoTopo, 300))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* 🔥 2. Abraçamos o App com o BrowserRouter */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)