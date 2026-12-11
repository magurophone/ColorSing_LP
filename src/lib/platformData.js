function buildApiUrl(baseUrl, path, tenantSlug) {
  const normalizedBase = String(baseUrl || '').trim().replace(/\/+$/, '')
  const normalizedTenant = String(tenantSlug || '').trim()
  if (!normalizedBase || !normalizedTenant) return ''
  const url = new URL(`${normalizedBase}${path}`)
  url.searchParams.set('tenant', normalizedTenant)
  return url.toString()
}

// 同じ読み込みの中で runtime-config を欲しがる箇所が2つある（データ取得元の判定と、
// 公開ページ設定の適用）。同時に走った分は1回の要求にまとめる。完了したら捨てるので、
// 「再読み込み」を押したときはサーバーへ改めて聞きに行く。
const inFlight = new Map()

async function requestRuntimeConfig(url) {
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

function fetchRuntimeConfig(url) {
  const pending = inFlight.get(url)
  if (pending) return pending
  const request = requestRuntimeConfig(url)
  inFlight.set(url, request)
  request.then(() => {
    if (inFlight.get(url) === request) inFlight.delete(url)
  })
  return request
}

export async function resolveLpRuntime(platformConfig = {}) {
  const fallback = {
    lpReadSource: platformConfig.readSource === 'db' ? 'db' : 'sheets',
    shadowCompareEnabled: platformConfig.shadowCompareEnabled === true,
    resolvedFromServer: false,
    pageSettings: null,
    settingsRevision: null,
    benefitDisplays: null,
  }
  const baseUrl = String(platformConfig.publicApiBaseUrl || '').trim()
  const tenantSlug = String(platformConfig.tenantSlug || '').trim()
  if (!baseUrl || !tenantSlug || platformConfig.useRuntimeConfig === false) return fallback

  const data = await fetchRuntimeConfig(buildApiUrl(
    baseUrl,
    '/api/public/v1/runtime-config',
    platformConfig.tenantSlug,
  ))
  if (!data) return fallback
  return {
    lpReadSource: data.lpReadSource === 'db' ? 'db' : 'sheets',
    shadowCompareEnabled: data.shadowCompareEnabled === true,
    resolvedFromServer: true,
    // 公開ページの見た目と文言の正本。写しより優先する。
    pageSettings: data.pageSettings ?? null,
    settingsRevision: data.settingsRevision ?? null,
    /* 権利一覧に出す特典の名前と単位。設定ではなく特典の定義が正本なので、
     * ページ設定とは別に受け取る。 */
    benefitDisplays: data.benefitDisplays ?? null,
    /* 合言葉で開く特典（benefitDisplays の locked）の中身を聞きに行く先。合言葉と中身は runtime-config に入らず、
     * 入れた合言葉をここへ送って、サーバーが正しいと確かめたときだけ中身が返る（openLockedContent）。 */
    lockedContentSource: { baseUrl: String(baseUrl).replace(/\/+$/, ''), tenantSlug },
  }
}

/* 開けた中身を、ページを開いている間だけ覚える（ページの外へは書かない）。 */
const openedLockedContent = new Map()
const lockedContentMemoKey = (source, key) => `${String(source?.baseUrl || '')}|${String(source?.tenantSlug || '')}|${String(key || '')}`

export function rememberedLockedContent(source, key) {
  return openedLockedContent.get(lockedContentMemoKey(source, key)) ?? null
}

/**
 * 合言葉で開く特典の中身を、合言葉をサーバーで確かめてから受け取る。
 * 返す値: { ok: true, text, imageUrl } / { ok: false, reason: 'wrong' | 'busy' | 'closed' | 'unavailable' }
 *   wrong … 合言葉が違う（403）
 *   busy … 試す回数が多すぎる（429）
 *   closed … 合言葉で開く特典が見つからない（404）
 *   unavailable … 届かない・サーバーが確かめられない
 */
export async function openLockedContent(source, key, accessKey) {
  const baseUrl = String(source?.baseUrl || '').trim().replace(/\/+$/, '')
  const tenant = String(source?.tenantSlug || '').trim()
  if (!baseUrl || !tenant || !key) return { ok: false, reason: 'unavailable' }
  try {
    const response = await fetch(`${baseUrl}/api/public/v1/locked-content`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ tenant, key, accessKey }),
    })
    if (response.status === 403) return { ok: false, reason: 'wrong' }
    if (response.status === 429) return { ok: false, reason: 'busy' }
    if (response.status === 404) return { ok: false, reason: 'closed' }
    if (!response.ok) return { ok: false, reason: 'unavailable' }
    const body = await response.json()
    const opened = {
      text: typeof body?.text === 'string' ? body.text : '',
      imageUrl: typeof body?.imageUrl === 'string' ? body.imageUrl : '',
    }
    openedLockedContent.set(lockedContentMemoKey(source, key), opened)
    return { ok: true, ...opened }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

/**
 * runtime-config の見せ方の locked を段に重ねる。locked が true の段は、配布物に残っている合言葉と中身を使わず、
 * 入れた合言葉をサーバーで確かめる（lockedOnServer に聞きに行く先）。false は鍵を外す。届かないときは段のまま。
 */
export function applyLockedDisplay(tier, locked, source) {
  if (locked === true) {
    const { accessKey: _accessKey, lockedContent: _lockedContent, ...rest } = tier
    return { ...rest, useKey: true, lockedOnServer: source ?? null }
  }
  if (locked === false) return { ...tier, useKey: false }
  return tier
}

/** 段に「合言葉で開く中身」の入口を出すか。サーバーで確かめる段（lockedOnServer）と、配布物に合言葉を持つ段（旧の配布物）。 */
export function tierHasLockedContent(tier) {
  return Boolean(tier?.useKey && (tier?.lockedOnServer || tier?.accessKey))
}

export async function fetchDatabaseLpData(platformConfig = {}) {
  const url = buildApiUrl(
    platformConfig.publicApiBaseUrl,
    '/api/public/v1/lp-data',
    platformConfig.tenantSlug,
  )
  if (!url) throw new Error('Public LP API is not configured')
  const response = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Public LP API error: ${response.status}`)
  const payload = await response.json()
  if (!payload?.data || typeof payload.data !== 'object') {
    throw new Error('Public LP API returned an invalid payload')
  }
  return payload.data
}

export function countSemanticDifferences(left, right, limit = 500) {
  let count = 0
  function visit(a, b) {
    if (count >= limit || Object.is(a, b)) return
    const aArray = Array.isArray(a)
    const bArray = Array.isArray(b)
    if (aArray || bArray) {
      if (!aArray || !bArray) {
        count += 1
        return
      }
      if (a.length !== b.length) count += 1
      for (let index = 0; index < Math.max(a.length, b.length); index += 1) visit(a[index], b[index])
      return
    }
    const aObject = a !== null && typeof a === 'object'
    const bObject = b !== null && typeof b === 'object'
    if (aObject || bObject) {
      if (!aObject || !bObject) {
        count += 1
        return
      }
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) visit(a[key], b[key])
      return
    }
    count += 1
  }
  visit(left, right)
  return count
}
