import { JSDOM } from 'jsdom'
import { equal } from 'node:assert'
import { test } from 'node:test'
import { setTimeout } from 'node:timers/promises'

import { hotkeyKeyUX, jumpKeyUX, jumpTo, startKeyUX } from '../index.js'
import { keyboardClick, mouseClick, press } from './utils.ts'

test('jumps to next area by click and back by escape', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button aria-controls="step3"></button></div>' +
    '<div id="step3"><label tabindex="0" aria-controls="step4">' +
    '</label><a href="#"></a></div>' +
    '<div id="step4"><input type="text" aria-controls="step5" /></div>' +
    '<div id="step5"><input type="radio" name="a" value="1">' +
    ' <input type="radio" name="a" value="2" checked></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let step2button = window.document.querySelector('#step2 button')!
  let step3label = window.document.querySelector('#step3 label')!
  let step4input = window.document.querySelector('#step4 input')!
  let step5checked = window.document.querySelector('#step5 input:last-child')!

  step1.focus()
  keyboardClick(window, step1)
  equal(window.document.activeElement, step1)
  await setTimeout(50)
  equal(window.document.activeElement, step2button)

  keyboardClick(window, step2button)
  await setTimeout(50)
  equal(window.document.activeElement, step3label)

  keyboardClick(window, step3label)
  await setTimeout(50)
  equal(window.document.activeElement, step4input)

  press(window, 'Enter')
  await setTimeout(50)
  equal(window.document.activeElement, step5checked)

  press(window, 'Escape')
  equal(window.document.activeElement, step4input)

  press(window, 'Escape')
  equal(window.document.activeElement, step3label)

  press(window, 'Escape')
  equal(window.document.activeElement, step2button)

  press(window, 'Escape')
  equal(window.document.activeElement, step1)

  press(window, 'Escape')
  equal(window.document.activeElement, window.document.body)
})

test('stops event tracking', async () => {
  let window = new JSDOM().window
  let stop = startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button></button></div>'

  let step1 = window.document.querySelector('#step1')!
  stop()

  keyboardClick(window, step1)
  await setTimeout(50)
  equal(window.document.activeElement, window.document.body)
})

test('ignores mouse click', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button></button></div>'

  let step1 = window.document.querySelector('#step1')!
  let step2button = window.document.querySelector('#step2 button')!

  mouseClick(window, step1)
  await setTimeout(50)
  equal(window.document.activeElement, window.document.body)

  keyboardClick(window, step1)
  await setTimeout(50)
  equal(window.document.activeElement, step2button)
})

test('ignores links without data attribute', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#"></a><div id="step2"><button></button></div>'

  keyboardClick(window, window.document.querySelector('#step1')!)
  await setTimeout(50)
  equal(window.document.activeElement, window.document.body)
})

test('is ready for missed next area', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])

  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>'
  keyboardClick(window, window.document.querySelector('#step1')!)
  await setTimeout(50)
  equal(window.document.activeElement, window.document.body)

  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"></div>'
  keyboardClick(window, window.document.querySelector('#step1')!)
  await setTimeout(50)
  equal(window.document.activeElement, window.document.body)
})

test('is ready for missed previous area', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2">1</a>' +
    '<div id="step2"><a href="#" aria-controls="step3">2</a></div>' +
    '<div id="step3"><a href="#">3</a></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let step2link = window.document.querySelector('#step2 a')!
  let step3link = window.document.querySelector('#step3 a')!

  step1.focus()
  keyboardClick(window, step1)
  await setTimeout(50)
  equal(window.document.activeElement, step2link)

  keyboardClick(window, step2link)
  await setTimeout(50)
  equal(window.document.activeElement, step3link)

  step2link.remove()
  await setTimeout(50)
  press(window, 'Escape')
  equal(window.document.activeElement, step1)
})

test('ignores keys during IME composition', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button></button></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let step2button = window.document.querySelector('#step2 button')!

  step1.focus()
  press(window, { isComposing: true, key: 'Enter' }, step1)
  await setTimeout(50)
  equal(window.document.activeElement, step1)

  press(window, { isComposing: false, key: 'Enter' }, step1)
  await setTimeout(50)
  equal(window.document.activeElement, step2button)

  press(window, { isComposing: true, key: 'Escape' })
  equal(window.document.activeElement, step2button)

  press(window, { isComposing: false, key: 'Escape' })
  equal(window.document.activeElement, step1)
})

test('fires event on jump', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button></button></div>'

  let jumped = 0
  window.document.body.addEventListener('keyuxJump', e => {
    let el = e.target as HTMLElement
    equal(el.id, 'step2')
    jumped += 1
  })

  keyboardClick(window, window.document.querySelector('#step1')!)
  await setTimeout(50)
  equal(jumped, 1)
})

test('does not limit the number of jumps', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2"><button></button></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let step2button = window.document.querySelector('#step2 button')!

  for (let i = 0; i < 100; i++) {
    step1.focus()
    keyboardClick(window, step1)
    t.mock.timers.tick(50)
    equal(window.document.activeElement, step2button)
  }
})

test('jumps after previous area was not found', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  step1.focus()
  keyboardClick(window, step1)
  t.mock.timers.tick(10_000)

  step1.insertAdjacentHTML(
    'afterend',
    '<div id="step2"><button></button></div>'
  )
  t.mock.timers.tick(10_000)
  equal(window.document.activeElement, step1)

  keyboardClick(window, step1)
  t.mock.timers.tick(50)
  equal(
    window.document.activeElement,
    window.document.querySelector('#step2 button')
  )
})

test('waits for busy area', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a>' +
    '<div id="step2" aria-busy="true"><button></button></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let step2 = window.document.querySelector('#step2')!
  step1.focus()
  keyboardClick(window, step1)
  t.mock.timers.tick(10_000)
  equal(window.document.activeElement, step1)

  step2.setAttribute('aria-busy', 'false')
  t.mock.timers.tick(50)
  equal(window.document.activeElement, step2.querySelector('button'))
})

test('does not take focus back from user', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<a id="step1" href="#" aria-controls="step2"></a><a id="other" href="#"></a>' +
    '<div id="step2"><button></button><input></div>'

  let step1 = window.document.querySelector<HTMLElement>('#step1')!
  let other = window.document.querySelector<HTMLElement>('#other')!
  let input = window.document.querySelector('input')!
  step1.focus()
  keyboardClick(window, step1)
  other.focus()
  t.mock.timers.tick(100)
  equal(window.document.activeElement, other)

  step1.focus()
  keyboardClick(window, step1)
  input.focus()
  t.mock.timers.tick(100)
  equal(window.document.activeElement, input)

  press(window, 'Escape')
  equal(window.document.activeElement, step1)
})

test('allows to set where focus should go', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML =
    '<div id="list"><a href="#"></a><ul data-keyux-jump>' +
    '<li tabindex="-1"><a href="#" tabindex="-1"></a></li><li tabindex="0"></li>' +
    '</ul></div>' +
    '<div id="text"><a href="#"></a><p tabindex="-1" data-keyux-jump></p></div>' +
    '<div id="empty"><a href="#"></a><ul data-keyux-jump></ul></div>'

  jumpTo(window, 'list')
  t.mock.timers.tick(50)
  equal(
    window.document.activeElement,
    window.document.querySelector('li:last-child')
  )

  jumpTo(window, 'text')
  t.mock.timers.tick(50)
  equal(window.document.activeElement, window.document.querySelector('p'))

  jumpTo(window, 'empty')
  t.mock.timers.tick(50)
  equal(
    window.document.activeElement,
    window.document.querySelector('#empty a')
  )

  press(window, 'Escape')
  equal(window.document.activeElement, window.document.querySelector('p'))
})

test('jumps after hotkey', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX(), jumpKeyUX()])
  window.document.body.innerHTML =
    '<button id="step1" aria-keyshortcuts="alt+a" aria-controls="step2"></button>' +
    '<div id="step2"><button></button></div>'

  press(window, { altKey: true, key: 'a' })
  t.mock.timers.tick(50)
  equal(
    window.document.activeElement,
    window.document.querySelector('#step2 button')
  )
})

test('closes dialog by hotkey and jumps back', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX(), jumpKeyUX()])
  window.document.body.innerHTML =
    '<nav role="menu"><a id="menu" href="#" role="menuitem" aria-controls="list">' +
    '</a></nav><div id="list"><a href="#" aria-controls="popup"></a></div>'

  let menu = window.document.querySelector<HTMLElement>('#menu')!
  let link = window.document.querySelector<HTMLElement>('#list a')!
  menu.focus()
  keyboardClick(window, menu)
  t.mock.timers.tick(50)
  equal(window.document.activeElement, link)

  function open(tag: string): void {
    window.document.body.insertAdjacentHTML(
      'beforeend',
      `<${tag} id="popup" role="dialog" open><input>` +
        `<button aria-keyshortcuts="Escape"></button></${tag}>`
    )
    let popup = window.document.querySelector('#popup')!
    popup.querySelector('button')!.addEventListener('click', () => {
      popup.remove()
    })
  }

  for (let tag of ['dialog', 'div']) {
    open(tag)
    keyboardClick(window, link)
    t.mock.timers.tick(50)
    equal(
      window.document.activeElement,
      window.document.querySelector('#popup input')
    )

    press(window, { cancelable: true, key: 'Escape' })
    equal(window.document.querySelector('#popup'), null)
    equal(window.document.activeElement, link)

    press(window, { cancelable: true, key: 'Escape', repeat: true })
    equal(window.document.activeElement, link)
  }

  open('dialog')
  press(window, { cancelable: true, key: 'Escape' })
  equal(window.document.querySelector('#popup'), null)
  equal(window.document.activeElement, link)

  open('dialog')
  menu.focus()
  press(window, { cancelable: true, key: 'Escape' })
  equal(window.document.querySelector('#popup'), null)
  equal(window.document.activeElement, menu)
})

test('does not jump after hotkey without jumpKeyUX', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<button id="step1" aria-keyshortcuts="alt+a" aria-controls="step2"></button>' +
    '<div id="step2"><button></button></div>'

  press(window, { altKey: true, key: 'a' })
  t.mock.timers.tick(50)
  equal(window.document.activeElement, window.document.body)
})

test('allows to prevent jump back', () => {
  let window = new JSDOM().window
  startKeyUX(window, [jumpKeyUX()])
  window.document.body.innerHTML = '<button></button>'
  let button = window.document.querySelector('button')!
  button.addEventListener('keydown', e => {
    e.preventDefault()
  })
  button.focus()
  button.dispatchEvent(
    new window.KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Escape'
    })
  )
  equal(window.document.activeElement, button)
})
