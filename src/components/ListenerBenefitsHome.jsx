import { useState } from 'react'
import { BENEFIT_FIELDS as field } from '../lib/rights.js'
import { convertDriveUrl } from '../lib/sheets.js'
import IconRenderer from './IconRenderer.jsx'
import ListenerHomeTitle, { ListenerPosterLabels } from './ListenerHomeTitle.jsx'

export function ListenerTopBar({ config, onRefresh, loading }) {
  return (
    <header className="v3-top">
      <div className="v3-identity">
        <img src="/icons/tsumuen/icon-192.png" width="28" height="28" alt="" />
        <span className="v3-wordmark">TSUMUEN<small className="v3-wordmark-tagline">応援を、関係に。</small></span>
      </div>
      <span className="v3-brand-div" aria-hidden="true" />
      <span className="v3-top-title">{config.brand.name || '歌推し特典'}</span>
      <button type="button" className="v3-refresh" onClick={onRefresh} disabled={loading}
        data-page-setting-target="ui.refreshButton">
        {config.ui.refreshButton || '更新'}
      </button>
    </header>
  )
}

function coverUrl(input) {
  if (typeof input !== 'string' || !input.trim()) return null
  const candidate = convertDriveUrl(input, 1200)
  try {
    const url = new URL(candidate, window.location.origin + '/p-app/')
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.origin !== window.location.origin && !['drive.google.com','lh3.googleusercontent.com'].includes(url.hostname)) return null
    return url.href
  } catch { return null }
}

function ListenerCover({ config, brand }) {
  const displayTitle = { ...config.brand, showTitle: brand.showTitle }
  const desktop = coverUrl(config.images?.headerDesktop)
  const mobile = coverUrl(config.images?.headerMobile)
  if (brand.showHeader === false || !(desktop || mobile)) return brand.showTitle ? (
    <div className="v3-intro"><ListenerPosterLabels brand={displayTitle} /><ListenerHomeTitle brand={displayTitle} /></div>
  ) : null
  return (
    <div className="review-cover" data-position={brand.heroTitlePosition}
      data-glass={brand.heroTitleTreatment === 'glass' ? '' : undefined}
      data-glow={brand.heroGlow ? '' : undefined} data-mobile-only={desktop ? undefined : ''}
      data-desktop-only={mobile ? undefined : ''}
      style={{ '--review-opacity': brand.heroOverlay / 100, '--review-glass': brand.heroGlass / 100, '--review-blur': '6px' }}>
      <picture>
        {mobile && <source media="(max-width:767px)" srcSet={mobile} />}
        <img alt="" src={desktop || mobile} style={{objectFit: brand.headerImageFit === 'contain' ? 'contain' : 'cover'}}
          data-page-setting-target="images.headerDesktop" />
      </picture>
      {brand.showTitle && <ListenerHomeTitle className="review-cover-title" brand={displayTitle}
        gradient={brand.heroTitleTreatment === 'gradient'} />}
    </div>
  )
}

function ListenerNotices({ notices }) {
  const items=(Array.isArray(notices?.items)?notices.items.slice(0,3):[])
    .filter(row=>typeof row?.title==='string'&&row.title.trim())
    .map(row=>({title:row.title.trim().slice(0,100),body:typeof row.body==='string'?row.body.trim().slice(0,600):'',
      date:typeof row.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(row.date)?row.date:'',pin:row.pin===true}))
    .sort((a,b)=>Number(b.pin)-Number(a.pin)||b.date.localeCompare(a.date))
  if(notices?.enabled===false||!items.length)return null
  return <section className="listener-notices" data-home-section="notices" aria-labelledby="listener-notices-heading">
    <h2 id="listener-notices-heading">お知らせ</h2>
    {items.map((row,i)=>{
      const line=<>{row.date&&<time dateTime={row.date}>{row.date.replaceAll('-','.')}</time>}<span>{row.title}</span>{row.pin&&<small>固定</small>}</>
      return row.body
        ? <details key={i}><summary>{line}</summary><p>{row.body}</p></details>
        : <div className="listener-notice-line" key={i}>{line}</div>
    })}
  </section>
}

export default function ListenerBenefitsHome({ config, brand, benefits, navigate, openDetail }) {
  const [query, setQuery] = useState('')
  const isEnabled = id => config.views.some(view => view.id === id && view.enabled)
  const enabled=id=>config.home?.sections?.[id]!==false
  const showPerks=isEnabled('menu')&&enabled('benefits')
  const showSearch=isEnabled('rights')&&enabled('search')
  const showIcons=isEnabled('icons')&&enabled('icons')
  const rows = benefits.filter(row => row[field.TITLE] && row[field.NAME]).slice(0, 3)
  return (
    <div className="v3-start">
      <ListenerCover config={config} brand={brand} />
      <ListenerNotices notices={config.home?.notices} />
      {(showPerks||showSearch||showIcons)&&<div className="v3-start-layout" data-single-column={showPerks&&(showSearch||showIcons)?undefined:''}>
        {showPerks && <section className="v3-start-perks" data-home-section="benefits">
          <div className="v3-section-label"><h2>歌推し特典</h2><span>到達条件・特典内容</span></div>
          <div className="v3-list">
            {rows.map((row,index) => {
              const tier = config.benefitTiers.find(item => item.key === row[field.TITLE])
              return <button type="button" className="v3-perk" key={index} onClick={() => openDetail(row)}>
                <span className="v3-k">{row[field.TITLE]}<span className="v3-k-emoji">
                  {tier?.icon && <IconRenderer icon={tier.icon} size={20} />}
                </span></span>
                <span className="v3-copy">
                  <strong>{row[field.NAME]}</strong>
                  {row[field.LABEL] && <span className="v3-alias">{row[field.LABEL]}</span>}
                  {row[field.DESCRIPTION] && <span className="v3-desc">{row[field.DESCRIPTION]}</span>}
                </span>
                <span aria-hidden="true" className="v3-arrow">↗</span>
              </button>
            })}
            {!rows.length && <p className="v3-search-hint">公開中の特典は、特典メニューから確認できます。</p>}
          </div>
          <button type="button" className="v3-linked" onClick={() => navigate('menu')}>{config.ui.openBenefitsLabel||'特典メニューをすべて見る'} <span aria-hidden="true">→</span></button>
        </section>}
        {(showSearch||showIcons) && <section className="v3-find">
          {showSearch && <>
            <h2 data-home-section="search">自分の特典を探す</h2>
            <form className="v3-search" onSubmit={event => { event.preventDefault(); navigate('rights', query.trim()) }}>
              <label className="v3-inline-label" htmlFor="listener-home-name">表示名で探す</label>
              <div className="v3-input-shell">
                <input id="listener-home-name" value={query} type="search"
                  onChange={event => setQuery(event.target.value)}
                  placeholder={config.ui.searchPlaceholder || '名前で検索'} />
                <button className="v3-solid" type="submit">探す</button>
              </div>
              <p className="v3-search-hint">この枠が公開している特典の一覧を検索します。</p>
            </form>
          </>}
          {showIcons && <button className="v3-linked v3-icon-link" data-home-section="icons" type="button" onClick={() => navigate('icons')}>{config.ui.openFrameIconsLabel||'枠内アイコンを探す'} <span aria-hidden="true">→</span></button>}
        </section>}
      </div>}
    </div>
  )
}
