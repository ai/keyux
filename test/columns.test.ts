import { type DOMWindow, JSDOM } from 'jsdom'
import { equal } from 'node:assert'
import { beforeEach, mock, test } from 'node:test'

import {
  columnsKeyUX,
  focusArrowsKeyUX,
  focusGroupKeyUX,
  focusGroupPolyfill,
  jumpKeyUX,
  startKeyUX
} from '../index.js'
import { press } from './utils.ts'

const HTML =
  '<nav role="menu">' +
  '<a href="#" role="menuitem" aria-controls="page">1</a>' +
  '<a href="#" role="menuitem" aria-controls="page" aria-current="page">2</a>' +
  '</nav>' +
  '<main id="page"><ul focusgroup="toolbar block">' +
  '<li tabindex="0"><a href="#" tabindex="-1" aria-keyshortcuts="enter" aria-haspopup="dialog"></a></li>' +
  '<li tabindex="0"><a href="#" tabindex="-1" aria-keyshortcuts="enter" aria-haspopup="dialog"></a></li>' +
  '</ul><button aria-controls="page">Next</button><input>' +
  '<div role="toolbar"><button type="button">A</button></div></main>'

let window: DOMWindow
let stop: () => void

function get(selector: string): HTMLElement {
  return window.document.querySelector<HTMLElement>(selector)!
}

function getArrows(): null | string {
  return window.document.documentElement.getAttribute('data-keyux-arrows')
}

function openPopup(): void {
  window.document.body.insertAdjacentHTML(
    'beforeend',
    '<dialog open><a href="#">Text</a></dialog>'
  )
}

beforeEach(() => {
  mock.timers.reset()
  mock.timers.enable({ apis: ['setInterval'] })
  window = new JSDOM().window
  window.document.body.innerHTML = HTML
  stop = startKeyUX(window, [
    focusGroupKeyUX(),
    focusGroupPolyfill(),
    jumpKeyUX(),
    columnsKeyUX(() => ['nav', '#page', 'dialog']),
    focusArrowsKeyUX()
  ])
})

test('opens item and moves focus to the next column', () => {
  let clicked = 0
  get('nav a').addEventListener('click', () => {
    clicked += 1
  })
  get('nav a').focus()
  press(window, 'ArrowRight')
  mock.timers.tick(50)
  equal(clicked, 1)
  equal(window.document.activeElement, get('li'))

  get('li a').addEventListener('click', openPopup)
  press(window, 'ArrowRight')
  mock.timers.tick(50)
  equal(window.document.activeElement, get('dialog a'))

  press(window, 'ArrowRight')
  equal(window.document.activeElement, get('dialog a'))

  press(window, 'Escape')
  equal(window.document.activeElement, get('li'))
})

test('returns to the same place', () => {
  let clicked = 0
  get('nav a:last-child').addEventListener('click', () => {
    clicked += 1
  })
  get('li:last-child').focus()
  press(window, 'ArrowLeft')
  equal(window.document.activeElement, get('nav a:last-child'))

  press(window, 'ArrowLeft')
  equal(window.document.activeElement, get('nav a:last-child'))

  press(window, 'ArrowRight')
  equal(window.document.activeElement, get('li:last-child'))
  equal(clicked, 0)

  openPopup()
  get('dialog a').focus()
  press(window, 'ArrowLeft')
  equal(window.document.activeElement, get('li:last-child'))
})

test('goes back to the start of unknown column', () => {
  openPopup()
  get('dialog a').focus()
  press(window, 'ArrowLeft')
  mock.timers.tick(50)
  equal(window.document.activeElement, get('li'))
})

test('does not press buttons of the same column', () => {
  let clicked = 0
  let next = get('main > button')
  next.addEventListener('click', () => {
    clicked += 1
  })
  next.focus()
  press(window, 'ArrowRight')
  mock.timers.tick(50)
  equal(clicked, 0)
  equal(window.document.activeElement, next)

  openPopup()
  press(window, 'ArrowRight')
  mock.timers.tick(50)
  equal(clicked, 0)
  equal(window.document.activeElement, get('dialog a'))
})

test('ignores elements with own arrows and modifiers', () => {
  for (let selector of ['input', '[role=toolbar] button']) {
    get(selector).focus()
    press(window, 'ArrowLeft')
    equal(window.document.activeElement, get(selector))
  }

  get('li').focus()
  press(window, { altKey: true, key: 'ArrowLeft' })
  press(window, { key: 'ArrowLeft', repeat: true })
  equal(window.document.activeElement, get('li'))

  window.getComputedStyle = () => ({ overflowX: 'auto' }) as CSSStyleDeclaration
  Object.defineProperty(get('li'), 'scrollWidth', { value: 100 })
  press(window, 'ArrowLeft')
  equal(window.document.activeElement, get('li'))
})

test('supports RTL', () => {
  window.document.dir = 'rtl'
  get('li').focus()
  press(window, 'ArrowRight')
  equal(window.document.activeElement, get('nav a:last-child'))
})

test('tells about working arrows', () => {
  get('nav a').focus()
  equal(getArrows(), 'up down forward')

  get('li').focus()
  equal(getArrows(), 'down back forward')

  get('li:last-child').focus()
  equal(getArrows(), 'up back forward')

  get('main > button').focus()
  equal(getArrows(), 'back')

  get('input').focus()
  equal(getArrows(), null)

  get('li').focus()
  get('li').blur()
  equal(getArrows(), null)
})

test('stops event tracking', () => {
  get('nav a').focus()
  stop()
  equal(getArrows(), null)

  get('li').focus()
  press(window, 'ArrowLeft')
  equal(window.document.activeElement, get('li'))
  equal(getArrows(), null)
})
