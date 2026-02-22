import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

// Mock window.storage for local development (uses localStorage)
if (!window.storage) {
  window.storage = {
    _store: {},
    get: async (key, shared) => {
      const k = (shared ? 'shared:' : 'local:') + key
      const val = localStorage.getItem(k)
      if (val === null) throw new Error('Key not found')
      return { key, value: val, shared: !!shared }
    },
    set: async (key, value, shared) => {
      const k = (shared ? 'shared:' : 'local:') + key
      localStorage.setItem(k, value)
      return { key, value, shared: !!shared }
    },
    delete: async (key, shared) => {
      const k = (shared ? 'shared:' : 'local:') + key
      localStorage.removeItem(k)
      return { key, deleted: true, shared: !!shared }
    },
    list: async (prefix, shared) => {
      const p = (shared ? 'shared:' : 'local:') + (prefix || '')
      const keys = Object.keys(localStorage)
        .filter(k => k.startsWith(p))
        .map(k => k.replace(shared ? 'shared:' : 'local:', ''))
      return { keys, prefix, shared: !!shared }
    },
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
