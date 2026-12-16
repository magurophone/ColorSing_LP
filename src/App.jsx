import { useState, useEffect, useLayoutEffect, useMemo } from 'react'
import { useConfig } from './context/ConfigContext'
import { usePreviewState } from './context/PublicPageConfig'
import { usePortalData } from './hooks/useSheetData'
import Sidebar from './components/Sidebar'
import BottomNav from './components/BottomNav'
import Header from './components/Header'
import Footer from './components/Footer'
import ListenerBenefitsHome, { ListenerTopBar } from './components/ListenerBenefitsHome.jsx'
import { resolveListenerTheme } from './lib/listenerDesignTheme.js'
import './listener-design.css'
import PersonPopup from './components/PersonPopup'
import BenefitPopup from './components/BenefitPopup'
import ParticleEffect from './components/ParticleEffect'
import VIEW_REGISTRY from './views/registry'
import { resolveTenantSlug } from './productization/tenant'

function App() {
  const config = useConfig()
  const previewState = usePreviewState()
  const enabledViews = config.views.filter(v => v.enabled)

  // 最初の有効なビューをデフォルトに
  const [currentView, setCurrentView] = useState(enabledViews[0]?.id || 'home')
  const [rightsSearch, setRightsSearch] = useState('')
  // The selected design must come from the approved server deployment. No
  // query parameter, browser storage, membership mutation, or status shortcut.
  const useListenerDesign = config.platform?.configAuthority === 'control_plane'
    && config.platform?.listenerDesign === 'benefits-v44'
  const theme = useMemo(() => useListenerDesign ? resolveListenerTheme(config, config.brand?.listenerAppearance) : null, [config, useListenerDesign])
  useLayoutEffect(() => {
    if (!theme) return
    const root = document.documentElement
    document.body.dataset.edition = 'new'
    root.setAttribute('data-ts-listener-design', '')
    root.setAttribute('data-ts-custom-palette', '')
    root.toggleAttribute('data-ts-background-gradient', theme.gradient)
    const previous = {}
    for (const [k,v] of Object.entries(theme.vars)) {
      previous[k] = root.style.getPropertyValue(k)
      root.style.setProperty(k,v)
    }
    return () => {
      delete document.body.dataset.edition
      for (const k of ['data-ts-listener-design','data-ts-custom-palette','data-ts-background-gradient']) root.removeAttribute(k)
      for (const [k,v] of Object.entries(previous)) root.style.setProperty(k,v)
    }
  }, [theme])
  const navigateListener = (view,query='') => {
    if (!enabledViews.some(item => item.id === view)) return
    setRightsSearch(view === 'rights' ? query : '')
    setCurrentView(view)
    window.scrollTo(0,0)
  }

  const {
    ranking, goals, rights, specialIndex, benefits, history, events, icons,
    loading, loadingIcons, iconError, error, lastUpdate,
    loadData, loadIcons,
  } = usePortalData(config.sheets, {
    ...config.platform,
    tenantSlug: resolveTenantSlug(config, window.location.pathname),
  })

  // ポップアップ状態
  const [selectedPerson, setSelectedPerson] = useState(null)
  const [selectedBenefit, setSelectedBenefit] = useState(null)

  // アイコンギャラリー状態（selectedMonthはデフォルト月選択のためApp管理）
  const [selectedMonth, setSelectedMonth] = useState(null)

  // 現在のビューが無効化されていたらフォールバック
  const effectiveView = enabledViews.some(v => v.id === currentView)
    ? currentView
    : (enabledViews[0]?.id || 'home')

  // アイコンビューに切り替えた時にデータ読み込み + デフォルト月選択
  useEffect(() => {
    if (effectiveView === 'icons') {
      loadIcons()
    }
  }, [effectiveView, loadIcons])

  // アイコンデータ読み込み後にデフォルト表示を設定
  useEffect(() => {
    if (!selectedMonth && Object.keys(icons).length > 0) {
      const keys = Object.keys(icons).filter(k => k !== '_orderedKeys' && icons[k].length > 0)
      if (keys.length === 0) return
      // yyyymmキーがあれば最新月をデフォルト、なければ_orderedKeysの先頭カテゴリ
      const monthKeys = keys.filter(k => /^\d{6}$/.test(k))
      if (monthKeys.length > 0) {
        setSelectedMonth(monthKeys.sort().reverse()[0])
      } else {
        const orderedKeys = icons._orderedKeys || keys
        const firstValid = orderedKeys.find(k => icons[k] && icons[k].length > 0)
        if (firstValid) setSelectedMonth(firstValid)
      }
    }
  }, [icons, selectedMonth])

  // Escキーでポップアップを閉じる
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (selectedBenefit) setSelectedBenefit(null)
        else if (selectedPerson) setSelectedPerson(null)
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [selectedPerson, selectedBenefit])

  // ポップアップ表示時のスクロール防止
  useEffect(() => {
    document.body.style.overflow = (selectedPerson || selectedBenefit) ? 'hidden' : 'unset'
    return () => { document.body.style.overflow = 'unset' }
  }, [selectedPerson, selectedBenefit])

  /* Control Planeのpreviewが状態を指定しているときは、その画面を出す。
   * 普段は出ない文字を、実物を見ながら直せるようにするため。
   * 一般公開では previewState は常に 'normal' なので、何も変わらない。 */
  if (previewState === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div data-page-setting-target="brand.loadingEmoji" className="text-4xl mb-4 animate-pulse">{config.brand.loadingEmoji}</div>
          <div data-page-setting-target="brand.loadingText" className="text-xl text-primary animate-shimmer">{config.brand.loadingText}</div>
        </div>
      </div>
    )
  }

  if (previewState === 'error' || error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-effect rounded-2xl p-8 border border-tuna-red/30 max-w-md w-full text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 data-page-setting-target="ui.errorTitle" className="text-2xl font-body mb-4 text-tuna-red">{config.ui.errorTitle}</h2>
          <p data-page-setting-target="ui.errorMessage" className="text-gray-300 mb-6">{config.ui.errorMessage || error}</p>
          <button
            onClick={loadData}
            className="px-6 py-3 bg-amber/20 hover:bg-amber/30 border border-amber/50 rounded-xl transition-all text-amber font-body"
          >
            <span data-page-setting-target="ui.retryButton">{config.ui.retryButton}</span>
          </button>
        </div>
      </div>
    )
  }

  /* アイコンが無いときの文字は、実際にはアイコンのページで、条件が揃った
   * ときにしか出ない。4つとも同時には出ないので、preview では並べて出す。
   * 一般公開では previewState は常に 'normal' なので、ここへは来ない。 */
  if (previewState === 'icons-empty') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="text-4xl mb-4">📭</div>
          <div data-page-setting-target="ui.iconEmpty" className="text-xl text-sub-text">{config.ui.iconEmpty}</div>
          <div data-page-setting-target="ui.iconLoading" className="text-sub-text">読み込み中：{config.ui.iconLoading}</div>
          <div data-page-setting-target="ui.iconNoImages" className="text-sub-text">1枚も無いとき：{config.ui.iconNoImages}</div>
          <div data-page-setting-target="ui.imageError" className="text-sub-text">画像が出せないとき：{config.ui.imageError}</div>
        </div>
      </div>
    )
  }

  // 現在のビューのコンポーネントを取得
  const ActiveView = VIEW_REGISTRY[effectiveView]

  // ビューに渡すprops
  const viewProps = {
    home: { ranking, goals, events },
    menu: { benefits, onSelectBenefit: setSelectedBenefit },
    rights: { rights, history, benefits, onSelectPerson: setSelectedPerson, specialIndex, initialSearch: useListenerDesign ? rightsSearch : '' },
    icons: {
      icons, selectedMonth, setSelectedMonth,
      loading: loadingIcons, iconError,
    },
    events: { events },
  }

  return (
    /* ページ全体には編集の目印を付けない。目印の無い所を押したときは、Control Plane
     * で何も出さない（ページ全体にかかる設定は Control Plane の「全体設定」から開く）。 */
    <div className="min-h-screen relative">
      <ParticleEffect />

      <Sidebar currentView={effectiveView} onViewChange={useListenerDesign ? navigateListener : setCurrentView} lastUpdate={lastUpdate} />

      <div className="md:ml-64">
        {useListenerDesign ? <ListenerTopBar config={config} onRefresh={loadData} loading={loading} /> : effectiveView === 'home' && (
          <Header lastUpdate={lastUpdate} loading={loading} onRefresh={loadData} />
        )}

        <div className="max-w-7xl mx-auto px-4 py-6 md:py-12 pb-24 md:pb-12 space-y-8 md:space-y-16" data-v3-view={useListenerDesign ? effectiveView : undefined}>
          {useListenerDesign && effectiveView === 'home' && <ListenerBenefitsHome config={config} brand={theme.brand} benefits={benefits} navigate={navigateListener} openDetail={setSelectedBenefit}/>}
          {ActiveView && <ActiveView key={useListenerDesign && effectiveView === 'rights' ? 'rights:' + rightsSearch : effectiveView} {...(viewProps[effectiveView] || {})} />}
          <Footer />
        </div>

        <PersonPopup
          person={selectedPerson}
          benefits={benefits}
          history={history}
          specialIndex={specialIndex}
          onClose={() => setSelectedPerson(null)}
          onSelectBenefit={setSelectedBenefit}
        />
        <BenefitPopup
          benefit={selectedBenefit}
          onClose={() => setSelectedBenefit(null)}
        />
      </div>

      <BottomNav currentView={effectiveView} onViewChange={useListenerDesign ? navigateListener : setCurrentView} />
    </div>
  )
}

export default App
