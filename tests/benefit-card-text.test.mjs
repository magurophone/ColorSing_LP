import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveBenefitCardText } from '../src/lib/benefitCardText.js'

const def = { title: '招待', unit: '回' }

test('カード文: 値が無いときは今までどおり（配布物の表示文・isBoolean・自動文）', () => {
  assert.equal(resolveBenefitCardText({ displayTemplate: '{value}曲' }, undefined, 3), '3曲')
  assert.equal(resolveBenefitCardText({ displayTemplate: '済', isBoolean: true }, undefined, 'TRUE'), '済')
  assert.equal(resolveBenefitCardText({ displayTemplate: '' }, def, 2), '招待: 2回')
  assert.equal(resolveBenefitCardText({ isBoolean: true }, def, 'TRUE'), '招待')
  assert.equal(resolveBenefitCardText({ displayTemplate: '{value}曲', templateFromControlPlane: true }, def, 4), '4曲')
  assert.equal(resolveBenefitCardText({ displayTemplate: '固定', templateFromControlPlane: true }, def, 4), '固定')
  assert.equal(resolveBenefitCardText({ displayTemplate: '', templateFromControlPlane: true }, def, 4), '招待: 4回')
})

test('カード文: hidden は文を出さない', () => {
  assert.equal(resolveBenefitCardText({ cardText: 'hidden', displayTemplate: '{value}曲', templateFromControlPlane: true }, def, 3), null)
  assert.equal(resolveBenefitCardText({ cardText: 'hidden' }, undefined, 3), null)
})

test('カード文: literal は {value} を置き換えず表示文をそのまま出す', () => {
  assert.equal(resolveBenefitCardText({ cardText: 'literal', displayTemplate: '残り{value}曲', templateFromControlPlane: true }, def, 3), '残り{value}曲')
  assert.equal(resolveBenefitCardText({ cardText: 'literal', displayTemplate: '残り{value}曲' }, undefined, 3), '残り{value}曲')
})

test('カード文: checkOnly は表示文が無いとき名前だけ', () => {
  assert.equal(resolveBenefitCardText({ checkOnly: true, displayTemplate: '' }, def, 'TRUE'), '招待')
  assert.equal(resolveBenefitCardText({ checkOnly: true, displayTemplate: '', templateFromControlPlane: true }, def, 'TRUE'), '招待')
  assert.equal(resolveBenefitCardText({ checkOnly: true, displayTemplate: '済', templateFromControlPlane: true }, def, 'TRUE'), '済')
  assert.equal(resolveBenefitCardText({ checkOnly: false, displayTemplate: '' }, def, 2), '招待: 2回')
})

test('カード文: literal は表示文が空なら空のまま（旧サイトの isBoolean の段と同じ）', () => {
  assert.equal(resolveBenefitCardText({ cardText: 'literal', displayTemplate: '', templateFromControlPlane: true }, def, 'TRUE'), '')
  assert.equal(resolveBenefitCardText({ cardText: 'literal', displayTemplate: '', isBoolean: true }, undefined, 'TRUE'), '')
  assert.equal(resolveBenefitCardText({ cardText: 'literal' }, def, 'TRUE'), '')
})

test('カード文: 届いた checkOnly:false は配布物の isBoolean より強い', () => {
  assert.equal(resolveBenefitCardText({ checkOnly: false, isBoolean: true }, def, 2), '招待: 2回')
  assert.equal(resolveBenefitCardText({ checkOnly: true, isBoolean: false }, def, 2), '招待')
})

/* 直す前の PersonPopup の決め方（2026-12-04 の aabb734）。新しい値が届かないとき、これと 1 文字も違わないことを総当たりで見る。 */
function before(tier, definition, value) {
  const hasDefinition = typeof definition?.title === 'string'
  const autoText = hasDefinition ? `${definition.title}: ${value}${definition.unit ?? ''}` : ''
  const template = tier.displayTemplate
  if (tier.templateFromControlPlane) {
    return typeof template === 'string' && template !== ''
      ? (template.includes('{value}') ? template.replaceAll('{value}', value) : template)
      : autoText
  }
  if (hasDefinition) return tier.isBoolean ? definition.title : autoText
  return tier.isBoolean ? template : String(template ?? '').replace('{value}', value)
}

test('カード文: 新しい値が届かないときは、直す前と総当たりで同じ', () => {
  const templates = [undefined, null, '', '固定', '{value}曲', '{value}と{value}']
  const flags = [undefined, false, true, 1]
  const defs = [undefined, { title: '招待' }, { title: '招待', unit: '回' }, { title: '', unit: '' }]
  const values = ['TRUE', 3, '']
  let cases = 0
  for (const displayTemplate of templates) for (const isBoolean of flags) for (const templateFromControlPlane of [undefined, true])
    for (const d of defs) for (const v of values) {
      const tier = { displayTemplate, isBoolean, templateFromControlPlane }
      assert.equal(resolveBenefitCardText(tier, d, v), before(tier, d, v), JSON.stringify({ tier, d, v }))
      cases += 1
    }
  assert.ok(cases > 500)
})
