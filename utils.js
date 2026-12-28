const CLICK_INPUTS = /^(button|checkbox|file|radio|reset|submit)$/

export function isMac(window) {
  return window.navigator.platform.indexOf('Mac') === 0
}

export function isRtl(window) {
  return window.document.dir === 'rtl'
}

export function isTextField(node) {
  return (
    node.isContentEditable ||
    node.tagName === 'TEXTAREA' ||
    (node.tagName === 'INPUT' && !CLICK_INPUTS.test(node.type))
  )
}

export function getKeys(window, axis) {
  if (axis === 'block') return ['ArrowUp', 'ArrowDown']
  return isRtl(window)
    ? ['ArrowRight', 'ArrowLeft']
    : ['ArrowLeft', 'ArrowRight']
}
