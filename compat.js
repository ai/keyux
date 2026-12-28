import { isMac } from './utils.js'

function isBoth(code) {
  return code.includes('meta+ctrl')
}

export function hotkeyMacCompat() {
  return [
    (code, window) => {
      if (!isMac(window) || isBoth(code)) return code
      // Real Ctrl on Mac is for text editing, like Ctrl+K
      if (code.includes('ctrl+')) return false
      return code.replace('meta+', 'ctrl+')
    },
    (code, window) => {
      if (!isMac(window) || isBoth(code)) return code
      return code.replace('ctrl+', 'meta+')
    }
  ]
}
