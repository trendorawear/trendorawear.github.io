import { createRoot } from 'react-dom/client'
import './base.css'
import { App } from './App'

// Bebas must be measurable before the first layout: the giant word is fitted from its real width.
document.fonts.load("100px 'Bebas Neue'").finally(() => createRoot(document.getElementById('root')!).render(<App />))
