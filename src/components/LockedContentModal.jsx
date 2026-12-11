import { useState } from 'react'
import { Lock } from '@phosphor-icons/react'
import { convertDriveUrl } from '../lib/sheets'
import { openLockedContent, rememberedLockedContent } from '../lib/platformData'

const ERROR_MESSAGES = {
  wrong: 'アクセスキーが違います',
  busy: '試す回数が多すぎます。少し待ってからお試しください',
  closed: 'この特典は今は開けません',
  unavailable: '確かめられませんでした。少し待ってからもう一度お試しください',
}

/* 合言葉で開く中身。サーバーで確かめる段（lockedOnServer）は、入れた合言葉をサーバーへ送り、正しいときに返る中身を出す
 * （合言葉と中身はページに入っていない）。配布物に合言葉を持つ段（旧の配布物）は、今までどおりページの中で比べる。 */
const LockedContentModal = ({ tier, onClose }) => {
  /* 一度開けた中身はページを開いている間は覚えておき、開き直しのたびに入れ直さない（サーバーの回数を使わない）。 */
  const remembered = tier.lockedOnServer ? rememberedLockedContent(tier.lockedOnServer, tier.key) : null
  const [input, setInput] = useState('')
  const [unlocked, setUnlocked] = useState(Boolean(remembered))
  const [opened, setOpened] = useState(remembered)
  const [error, setError] = useState(null)
  const [checking, setChecking] = useState(false)
  const content = (tier.lockedOnServer ? opened : tier.lockedContent) || {}
  const imageUrl = content.imageUrl ? convertDriveUrl(content.imageUrl, 800) : null

  const verify = async () => {
    if (checking) return
    if (!tier.lockedOnServer) {
      if (input === tier.accessKey) {
        setUnlocked(true)
        setError(null)
      } else {
        setError('wrong')
      }
      return
    }
    /* 空のままは送らない（サーバーの試す回数を使わない）。 */
    if (!input.trim()) {
      setError('wrong')
      return
    }
    setChecking(true)
    const result = await openLockedContent(tier.lockedOnServer, tier.key, input)
    setChecking(false)
    if (result.ok) {
      setOpened({ text: result.text, imageUrl: result.imageUrl })
      setUnlocked(true)
      setError(null)
    } else {
      setError(result.reason)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 flex items-center justify-center p-4 z-[70]"
      style={{ backgroundColor: 'var(--popup-overlay-bg)' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-effect rounded-2xl p-6 border border-gold/30 box-glow-soft max-w-md w-full relative"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-xl text-sub-text hover:text-white transition-colors"
        >
          ×
        </button>

        <div className="flex items-center gap-2 mb-4">
          <Lock size={20} className="text-gold" weight="fill" />
          <span className="text-gold font-bold font-body">{tier.key}</span>
        </div>

        {!unlocked ? (
          <div>
            <p className="text-sm text-gray-300 mb-3">アクセスキーを入力してください</p>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && verify()}
              className="w-full px-3 py-2 glass-effect border border-gold/40 rounded-lg text-white text-sm focus:outline-none focus:border-gold mb-2"
              placeholder="アクセスキー"
              autoFocus
            />
            {error && <p className="text-red-400 text-xs mb-2">{ERROR_MESSAGES[error] || ERROR_MESSAGES.unavailable}</p>}
            <button
              onClick={verify}
              disabled={checking}
              className="w-full py-2 bg-gold/20 hover:bg-gold/30 border border-gold/50 rounded-lg text-gold text-sm font-bold transition-all disabled:opacity-60"
            >
              {checking ? '確かめています…' : '確認'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {imageUrl && (
              <img src={imageUrl} alt="" className="w-full rounded-xl object-cover" />
            )}
            {content.text && (
              <p className="text-sm text-gray-200 whitespace-pre-line leading-relaxed">{content.text}</p>
            )}
            {!imageUrl && !content.text && (
              <p className="text-sm text-gray-500">（コンテンツなし）</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default LockedContentModal
