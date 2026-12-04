/* 人物の窓の特典カードに出す文を決める。
 *
 *   tier       … 配布物の段に、Control Plane の設定を重ねたもの（PublicPageConfig で合流済み）
 *   definition … runtime の benefitDisplays[段のキー]（無ければ undefined）
 *   value      … その人のその列の値
 *
 * 戻り値: 文字列。null は「文を出さない」（カードと絵は出す）。
 *
 *   tier.cardText === 'hidden'  … 文を出さない
 *   tier.cardText === 'literal' … 表示文をそのまま出す（{value} を置き換えない）
 *   tier.checkOnly === true     … 印で持つ特典。表示文が無いときの既定の文は名前だけ
 *   どれも無い                  … 今までどおり
 *
 * 配布物の表示文には、値を出さない指定 isBoolean が別に付いている。Control Plane から
 * 届いた表示文では isBoolean を見ない（値を出すかどうかは {value} の有無で決まる）。 */
export function resolveBenefitCardText(tier, definition, value) {
  if (tier.cardText === 'hidden') return null
  /* そのまま出す指定は、表示文が空でも空のまま出す（旧サイトの isBoolean の段と同じ。空なら文なし）。 */
  if (tier.cardText === 'literal') return typeof tier.displayTemplate === 'string' ? tier.displayTemplate : ''
  const hasDefinition = typeof definition?.title === 'string'
  /* 印で持つかは、管理画面から届いた値（真偽値）を正にする。届かなければ配布物の isBoolean。
   * 管理画面の表示文が空文字のときは「自動で作る」の意味なので、印の特典は名前だけになる。
   * 名前（definition.title）が届いていないときは配布物の表示文の道に落ちる（配る側は名前を必ず配る）。 */
  const nameOnly = typeof tier.checkOnly === 'boolean' ? tier.checkOnly : Boolean(tier.isBoolean)
  const autoText = hasDefinition
    ? (tier.checkOnly === true ? definition.title : `${definition.title}: ${value}${definition.unit ?? ''}`)
    : ''
  const template = tier.displayTemplate
  if (tier.templateFromControlPlane) {
    /* Control Plane で決めた表示文。空文字なら自動生成という意思表示。 */
    if (typeof template === 'string' && template !== '') {
      return template.includes('{value}') ? template.replaceAll('{value}', value) : template
    }
    return autoText
  }
  if (hasDefinition) {
    /* 表示文が未設定でも、定義が届いていれば自動生成を使う。
     * ここで配布物の表示文へ落とすと、すでに本番へ出ている
     * 「強制リクエスト権: 3曲」が「強制リクエスト: 3曲」へ戻ってしまう。
     * 配布物が「値を出さない」と指定している特典では、値を出さない
     * （出すと権利表の内部値がそのまま見える。20kが「招待: TRUE回」になる）。 */
    return nameOnly ? definition.title : autoText
  }
  return tier.isBoolean
    ? template
    : String(template ?? '').replace('{value}', value)
}
