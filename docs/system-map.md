# 地図（今のコードの形）

このリポジトリの地図は 2026-12-04 に書き始めた。まだ全体は載っていない。載っていない所は、コードを読んで足す。

## 人物の窓の特典カードの文

- 使っている所：`src/components/PersonPopup.jsx` が、持ち主を出す段ごとにカードを描く。カードの文は `src/lib/benefitCardText.js` の `resolveBenefitCardText` が決める。持っている段で戻りが null なら、文の行を描かない（カードと絵は描く）。使い終わった段は、戻りに関係なく「（使用済み）」を出す。
- 同じ意味の物：TSUMUEN（SLT）の `functions/_shared/legacyCutover.ts` の `cardText` が、切り替えの見比べのために同じ決め方を書き写している。決め方を変えたら、SLT の側も同じに直す。'hidden'・'literal'・`checkOnly` の道を SLT の写しへ入れるのは、SLT 側の別の commit（サーバー側で 2 つの値を配る直し）で行う。
- 変わる元：
  - 配布物の段（config.js の benefitTiers）の `displayTemplate`・`isBoolean`。
  - TSUMUEN の runtime-config の `benefitDisplays[段のキー]`。`src/context/PublicPageConfig.jsx` が段へ重ねる。`template` が文字なら表示文にして `templateFromControlPlane` を立てる。`cardText` は `'hidden'` か `'literal'` のときだけ、`checkOnly` は真偽値のときだけ重ねる。ほかの値は段の値のまま。
- 決め方（上から順）：
  1. `cardText` が `'hidden'` → 文なし。
  2. `cardText` が `'literal'` → 表示文をそのまま（{value} を置き換えない。空なら空）。
  3. 管理画面の表示文が来ている → 空でなければ {value} を全部その人の値に置き換える。空なら自動の文：届いた `checkOnly` が true なら名前だけ、ほかは「名前: 値単位」。この道では段の `isBoolean` は見ない。名前が届いていなければ空の文になる。
  4. 名前が届いている → 印で持つ特典なら名前、ほかは「名前: 値単位」。印で持つかは、届いた `checkOnly` を正にし、無ければ段の `isBoolean`。
  5. どちらも無い（旧サイトと同じ）→ `isBoolean` なら表示文そのまま、ほかは表示文の最初の {value} を置き換える。
- 状態と環境：まぐろふぉんも同じ本体を使う。新しい 2 つの値が届かない特典の文は、2026-12-04 より前と同じ（`tests/benefit-card-text.test.mjs` の総当たりの試し）。
- 前提：TSUMUEN は、`checkOnly` を配る特典には名前（`title`）も配る。名前が届かないと `checkOnly` は効かない。
