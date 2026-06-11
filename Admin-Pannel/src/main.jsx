import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Global CSS - urutan penting!
import "./assets/css/public.css";   // 1. variabel & reset
import "./assets/css/navbar.css";   // 2. sidebar

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
