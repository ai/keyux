import { JSDOM } from 'jsdom'
import { equal } from 'node:assert'
import { test } from 'node:test'

import { type MinimalWindow, hotkeyMacCompat } from '../index.js'

const MAC_WINDOW = {
  navigator: {
    platform: 'Mac',
    userAgent: 'Mac'
  }
} as MinimalWindow

let [transformForward, transformReverse] = hotkeyMacCompat()

test('applies hotkey compatibility for Mac platform', () => {
  equal(transformForward('meta+shift+b', MAC_WINDOW), 'ctrl+shift+b')
  equal(transformForward('meta+ctrl+shift+b', MAC_WINDOW), 'meta+ctrl+shift+b')
  equal(transformForward('ctrl+k', MAC_WINDOW), false)
  equal(transformForward('alt+k', MAC_WINDOW), 'alt+k')
})

test('applies hint compatibility for Mac platform', () => {
  equal(transformReverse('ctrl+shift+b', MAC_WINDOW), 'meta+shift+b')
  equal(transformReverse('meta+ctrl+shift+b', MAC_WINDOW), 'meta+ctrl+shift+b')
})

test('does nothing for non-Mac platform', () => {
  equal(transformForward('meta+shift+b', new JSDOM().window), 'meta+shift+b')
  equal(transformReverse('ctrl+shift+b', new JSDOM().window), 'ctrl+shift+b')
})
