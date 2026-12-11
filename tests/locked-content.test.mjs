import assert from 'node:assert/strict'
import test from 'node:test'
import { applyLockedDisplay, openLockedContent, rememberedLockedContent, resolveLpRuntime, tierHasLockedContent } from '../src/lib/platformData.js'

const SOURCE = { baseUrl: 'https://example.test/', tenantSlug: 'magurophone' }

function withFetch(handler, run) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init })
    return handler(String(url), init)
  }
  return Promise.resolve(run(calls)).finally(() => { globalThis.fetch = original })
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

test('合言葉はサーバーへ送り、正しいときだけ中身を受け取る', () => withFetch(
  () => json(200, { text: 'ひらいた中身', imageUrl: 'https://img.test/a.png' }),
  async (calls) => {
    const result = await openLockedContent(SOURCE, '15k', 'ひらけ')
    assert.deepEqual(result, { ok: true, text: 'ひらいた中身', imageUrl: 'https://img.test/a.png' })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, 'https://example.test/api/public/v1/locked-content')
    assert.equal(calls[0].init.method, 'POST')
    assert.deepEqual(JSON.parse(calls[0].init.body), { tenant: 'magurophone', key: '15k', accessKey: 'ひらけ' })
  },
))

test('違う合言葉・回数超え・届かないときは中身なしで理由だけ返す', async () => {
  for (const [status, reason] of [[403, 'wrong'], [429, 'busy'], [404, 'closed'], [503, 'unavailable']]) {
    await withFetch(() => json(status, { error: 'x' }), async () => {
      assert.deepEqual(await openLockedContent(SOURCE, '15k', 'x'), { ok: false, reason })
    })
  }
  await withFetch(() => { throw new Error('offline') }, async () => {
    assert.deepEqual(await openLockedContent(SOURCE, '15k', 'x'), { ok: false, reason: 'unavailable' })
  })
})

test('聞きに行く先が無いときは送らない', () => withFetch(
  () => { throw new Error('should not fetch') },
  async (calls) => {
    assert.deepEqual(await openLockedContent(null, '15k', 'x'), { ok: false, reason: 'unavailable' })
    assert.deepEqual(await openLockedContent({ baseUrl: '', tenantSlug: 't' }, '15k', 'x'), { ok: false, reason: 'unavailable' })
    assert.deepEqual(await openLockedContent(SOURCE, '', 'x'), { ok: false, reason: 'unavailable' })
    assert.equal(calls.length, 0)
  },
))

test('runtime-config を受け取れたら、合言葉を聞きに行く先が付く', () => withFetch(
  () => json(200, { lpReadSource: 'db', benefitDisplays: {} }),
  async () => {
    const runtime = await resolveLpRuntime({ publicApiBaseUrl: 'https://example.test/', tenantSlug: 'magurophone-lc' })
    assert.deepEqual(runtime.lockedContentSource, { baseUrl: 'https://example.test', tenantSlug: 'magurophone-lc' })
  },
))

test('合言葉の入口を出す段: サーバーで確かめる段と、旧の配布物で合言葉を持つ段', () => {
  assert.equal(tierHasLockedContent({ useKey: true, lockedOnServer: SOURCE }), true)
  assert.equal(tierHasLockedContent({ useKey: true, accessKey: 'あいことば' }), true)
  assert.equal(tierHasLockedContent({ useKey: true }), false)
  assert.equal(tierHasLockedContent({ useKey: false, lockedOnServer: SOURCE, accessKey: 'x' }), false)
  assert.equal(tierHasLockedContent(null), false)
})

test('開けた中身はページを開いている間だけ覚え、開けなかったときは覚えない', async () => {
  const source = { baseUrl: 'https://memo.test', tenantSlug: 'memo' }
  assert.equal(rememberedLockedContent(source, 'a'), null)
  await withFetch(() => json(403, {}), async () => { await openLockedContent(source, 'a', 'x') })
  assert.equal(rememberedLockedContent(source, 'a'), null)
  await withFetch(() => json(200, { text: '中', imageUrl: '' }), async () => { await openLockedContent(source, 'a', 'ok') })
  assert.deepEqual(rememberedLockedContent(source, 'a'), { text: '中', imageUrl: '' })
  assert.equal(rememberedLockedContent(source, 'b'), null)
  assert.equal(rememberedLockedContent({ ...source, tenantSlug: 'other' }, 'a'), null)
})

test('locked が届いた段は、配布物に残る合言葉と中身を使わず、サーバーで確かめる段になる', () => {
  const bundled = { key: '15k', useKey: false, accessKey: '古い合言葉', lockedContent: { text: '古い中身' }, label: '15k' }
  const locked = applyLockedDisplay(bundled, true, SOURCE)
  assert.equal('accessKey' in locked, false)
  assert.equal('lockedContent' in locked, false)
  assert.equal(locked.useKey, true)
  assert.deepEqual(locked.lockedOnServer, SOURCE)
  assert.equal(locked.label, '15k')
  assert.equal(tierHasLockedContent(locked), true)
  const unlocked = applyLockedDisplay({ ...bundled, useKey: true }, false, SOURCE)
  assert.equal(unlocked.useKey, false)
  assert.equal(tierHasLockedContent(unlocked), false)
  assert.equal(applyLockedDisplay(bundled, undefined, SOURCE), bundled)
})
