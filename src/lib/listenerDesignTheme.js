// Listener appearance only. Source and rights come from the existing Control Plane API.
const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o);
const validColor=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const oldColor=x=>{if(typeof x!=='string')return;let c=x.trim().toLowerCase();if(validColor(c))return c;if(/^#[0-9a-f]{3}$/.test(c))return '#'+[...c.slice(1)].map(a=>a+a).join('');};
const cleanObj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const themeFields={
 'colorOverrides.backgroundMain':['ページの背景','ページ全体の地色。','#f7f3e9','--paper'],
 'colorOverrides.primaryText':['見出し・基本の文字','ページ見出しと個別設定のない文字。','#22201d','--ink'],
 'colors.accent':['差し色','リンクやボタンなどの基準色。','#963820','--hot'],
 'palette.surface':['カード・検索パネルの背景','特典カード、イベントカード、検索パネルなどの面。','#ede7da','--ui-soft'],
 'palette.field':['入力欄の背景','名前検索などの入力欄。','#fffdf6','--ts-field'],
 'palette.fieldText':['入力欄の文字','名前検索などで入力する文字。','#22201d','--ts-field-ink'],
 'palette.placeholder':['入力前の案内文字','入力を始めると消える案内。','#665a4e','--ts-placeholder'],
 'palette.muted':['説明・補足の文字','特典の説明、検索の補足など。','#665a4e','--low'],
 'palette.line':['区切り線・枠線','一覧の区切り、カードや入力欄の枠線。','#d4c8b6','--rule'],
 'palette.perkTitle':['特典名','ホームとメニューの一覧に出る特典名。','#22201d','--ts-perk'],
 'palette.heading':['各ページの見出し','セクションと各ページのタイトル。','#22201d','--ts-heading'],
 'palette.heroTitle':['ホームのサイト名','ホームの大きなサイト名。','#22201d','--ts-hero-ink'],
 'palette.footer':['フッターの文字','フッター内の文字。','#665a4e','--ts-footer-ink'],
 'palette.navDesktop':['PCのナビ背景','PCの横にあるページメニュー。','#f7f3e9','--ts-nav-desktop'],
 'palette.perkBackdrop':['特典行の背景','ホームと特典メニューの特典の背景。','#ede7da','--ts-perk-backdrop'],
 'palette.tier':['1k・5kなどの数字','特典一覧・詳細の達成条件。','#963820','--ts-tier'],
 'palette.link':['リンクの文字・矢印','「すべて見る」など、移動するリンク。','#963820','--ts-link'],
 'palette.button':['ボタンの背景','「探す」「写真に保存」などの主ボタン。','#963820','--ts-button'],
 'palette.buttonText':['ボタンの文字','背景付きの主ボタン内の文字。','#ffffff','--ts-button-ink'],
 'palette.header':['ヘッダーの背景','サイト名のある上部。','#f7f3e9','--ts-header'],
 'palette.headerText':['ヘッダーの文字','サイト名や更新リンク。','#665a4e','--ts-header-ink'],
 'palette.nav':['ナビの背景','スマホの下部、PCの横にあるページメニュー。','#f7f3e9','--ts-nav'],
 'palette.navText':['ナビの文字・アイコン','選択されていないタブ。','#665a4e','--ts-nav-ink'],
 'palette.navActive':['選択中のタブの文字・アイコン','開いているページを示す色。','#963820','--ts-nav-active'],
 'palette.navActiveSurface':['選択中のタブの背景','開いているページのタブの面。','#eee7da','--ts-nav-active-surface'],
 'palette.dialog':['詳細画面の背景','特典詳細、画像を開いたときの面。','#fffdf6','--light'],
 'palette.dialogText':['詳細画面の文字','特典詳細や画像の情報。','#22201d','--ts-dialog-ink'],
};
const areaFields=[["rightsSurface","一覧の行の背景","特典一覧の各リスナーの行。","palette.surface"],["rightsLine","一覧の区切り線","特典一覧の行と行の境目。","palette.line"],["rightsName","一覧の名前","特典一覧に並ぶリスナー名。","colorOverrides.primaryText"],["rightsIcon","一覧の特典マーク","単色のマーク。絵文字や画像自体の色は変えません。","palette.tier"],["rightsAction","「特典・履歴を見る」の文字","特典一覧から詳細を開く文字と矢印。","palette.link"],["rankSurface","ランキングカードの背景","歌推しランキングのカード。","palette.surface"],["rankLine","ランキングカードの枠線","順位カードの輪郭。","palette.line"],["rankAvatar","ランキング画像の縁","プロフィール画像の外側の線。","palette.line"],["rankName","ランキングの名前","カード内のリスナー名。","colorOverrides.primaryText"],["rankPoints","ランキングのポイント数","「15k」などのポイント数。","palette.tier"],["rankLabel","「歌推しPt」の文字","ポイント数の下のラベル。","palette.muted"],["eventUpcoming","新着イベントの背景","ホームに表示する新着イベントのカード。","palette.surface"],["eventPast","過去イベントの背景","イベント履歴のカード。","palette.surface"],["eventLine","イベントカードの枠線","新着と過去イベントのカードを囲む線。","palette.line"],["eventTitle","イベント名","新着・過去イベントのタイトル。","colorOverrides.primaryText"],["eventDate","イベントの日付","新着・過去イベントの日付。","palette.link"],["eventNotes","イベントの説明","新着・過去イベントの補足。","palette.muted"],["eventSongs","曲名・曲リストの記号","セットリストの文字と先頭の記号。","colorOverrides.primaryText"],["eventToggle","セットリストを開く文字","イベント履歴の開閉ボタンの文字と矢印。","palette.link"],["goalSurface","目標カードの背景","今旬・今月など、目標カードの色。","palette.surface"],["goalLine","目標カードの枠線","目標カードを囲む線。","palette.line"],["goalTitle","目標カードの見出し","「今旬の目標」など、カード上の見出し。","colorOverrides.primaryText"],["goalCopy","目標リストの文字","歌推し15人など、目標の本文。","colorOverrides.primaryText"],["goalMark","目標の三角マーク","目標の行の先頭に付く記号。","palette.tier"],["eventMark","新着イベントの三角マーク","ホームの新着イベントに出る曲名の先頭の記号。","palette.tier"]];
areaFields.push(
 ["dialogBackdrop","詳細を開いたときの周囲","詳細画面の後ろに重なる色。","colorOverrides.primaryText"],
 ["footerSub","フッターの補足文","フッターの2行目の文字。","palette.muted"],
 ["footerNote","フッターの注記","フッターの3行目の文字。","palette.muted"],
 ["footerLine","フッターの区切り線","フッター上の線。","palette.line"],
 ["navActiveMobileSurface","スマホの選択中タブの背景","下のナビの選択中の面だけ。","palette.navActiveSurface"],
 ["navActiveBorder","選択中のタブの枠線","PCの選択タブを囲む線。","palette.navActive"],
 ["eventUpcomingLine","ホームの新着イベントの枠線","イベント一覧の枠線とは別。","palette.eventLine"],
 ["eventUpcomingTitle","ホームの新着イベント名","イベント一覧のタイトルとは別。","palette.eventTitle"],
 ["perkCopy","特典の説明文","特典名の下の説明。","palette.muted"],
 ...[["menu","特典メニュー"],["rights","特典権利者"],["icons","枠内アイコン"],["events","イベント"],["rank","ランキング"],["goals","目標"]].map(([id,label])=>[id+"Heading",label+"の見出し","この場所の見出しだけを変更します。","palette.heading"]),
 ["backgroundMid","背景の中央色","両端と別の色にするとグラデーションになります。","colorOverrides.backgroundMain"],
 ["rankFirstLine","1位のカードの枠線","1位の輪郭だけ。","palette.rankLine"],
 ["rankFirstPoints","1位のポイント数","1位の数字だけ。","palette.rankPoints"],
 ["rankSecondPoints","2位のポイント数","2位の数字だけ。","palette.rankPoints"],
 ["rankThirdPoints","3位のポイント数","3位の数字だけ。","palette.rankPoints"],
 ["perkMark","特典マーク","特典名の横の単色マーク。","palette.perkTitle"],
 ["findPanel","検索パネルの背景","ホームの検索パネルの面。","palette.surface"],
 ["findTitle","検索パネルの見出し","「自分の特典を探す」の文字。","palette.heading"],
 ["findLine","検索パネルの上線","パネルの一番上の線。","palette.line"],
 ["iconSurface","枠内アイコンのカード背景","配布カードの面。","palette.surface"],
 ["iconLine","枠内アイコンの枠線","画像やカードの輪郭。","palette.line"],
 ["iconName","枠内アイコンの名前","画像の下の名前。","colorOverrides.primaryText"],
 ["heroGradientStart","サイト名のグラデーション・左","グラデーション表示時の左端。","palette.heroTitle"],
 ["heroGradientMid","サイト名のグラデーション・中央","グラデーション表示時の中央。","palette.heroTitle"],
 ["heroGradientEnd","サイト名のグラデーション・右","グラデーション表示時の右端。","palette.heroTitle"]
);
const opacityRoles=new Set(["surface","field","line","rankSurface","rankLine","rankFirstLine","rightsSurface","rightsLine","goalSurface","goalLine","eventUpcoming","eventPast","eventLine","iconSurface","iconLine","perkBackdrop","findPanel","findLine","navDesktop","nav","navActiveSurface","navActiveBorder","navActiveMobileSurface","rankAvatar","footerLine","eventUpcomingLine","dialogBackdrop"]);
const opacityValue=(x,f=100)=>Number.isInteger(x)&&x>=0&&x<=100?x:f;
for(const [id,label,desc,parent] of areaFields)themeFields["palette."+id]=[label,desc,themeFields[parent][2],"--ts-"+id];
const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
const mix=(a,b,t)=>'#'+rgb(a).map((n,i)=>Math.round(n*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');
const luminance=x=>rgb(x).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((v,w)=>v-w);return (y+.05)/(x+.05);};
const mono=bg=>contrast(bg,'#ffffff')>=contrast(bg,'#161419')?'#ffffff':'#161419';
function paletteValues(raw){
 const keys=Object.keys(themeFields);
 const first=keys.slice(0,3), chosen=k=>{const x=get(raw,k);return validColor(x)?x:validColor(raw.legacyPalette?.[k])?raw.legacyPalette[k]:undefined};
 const out=Object.fromEntries(keys.map(k=>[k,chosen(k)||themeFields[k][2]]));
 const [bg,fg,hot]=first.map(k=>out[k]);const auto=(k,x)=>{if(!chosen('palette.'+k))out['palette.'+k]=x;};
 if(first.some(k=>chosen(k))){
  const reading=contrast(bg,fg)>=4.5?fg:mono(bg);
  const accessible=(color,bg,goal=4.5)=>{const target=mono(bg);for(let i=0;i<=10;i++){const c=mix(color,target,i/10);if(contrast(bg,c)>=goal)return c;}return target;};
  const muted=accessible(mix(bg,reading,.69),bg);
  const focus=accessible(hot,bg);
  const light=mix(bg,'#ffffff',luminance(bg)<.25?.09:.38);
  auto('surface',mix(bg,reading,luminance(bg)<.25?.085:.055));auto('line',mix(bg,reading,.24));
  auto('muted',muted);auto('perkTitle',fg);auto('tier',focus);auto('link',focus);auto('button',hot);
  auto('field',light);auto('dialog',light);auto('header',bg);auto('nav',bg);
 }
 const adapt=(preferred,base)=>contrast(preferred,base)>=4.5?preferred:mono(base);
 if(first.some(chosen)||chosen('palette.field')){auto('fieldText',adapt(fg,out['palette.field']));auto('placeholder',adapt(out['palette.muted'],out['palette.field']));}
 if(first.some(chosen)||chosen('palette.dialog')) auto('dialogText',adapt(fg,out['palette.dialog']));
 if(first.some(chosen)||chosen('palette.header')) auto('headerText',adapt(out['palette.muted'],out['palette.header']));
 if(first.some(chosen)||chosen('palette.nav')){auto('navText',adapt(out['palette.muted'],out['palette.nav']));auto('navActiveSurface',mix(out['palette.nav'],hot,.10));}
 if(first.some(chosen)||chosen('palette.nav')||chosen('palette.navActiveSurface'))auto('navActive',adapt(out['palette.link'],out['palette.navActiveSurface']));
 if(first.some(chosen)||chosen('palette.button'))auto('buttonText',mono(out['palette.button']));
 auto('heading',fg);auto('heroTitle',out['palette.heading']);auto('footer',out['palette.muted']);auto('navDesktop',out['palette.nav']);auto('perkBackdrop',out['palette.surface']);
 for(const [id,,,parent] of areaFields)auto(id,out[parent]);
 return out;
}
function importMeasuredParts(dst,src){
 const c=src.colors||{},o=src.colorOverrides||{}, b=src.brand||{};
 const dark=c.brightness==='dark', exact=src.measuredParts||{};
 const color=(...values)=>values.map(oldColor).find(Boolean);
 const bg=color(o.backgroundMain,c.deepBlue)||'#f7f3e9';
 const fg=dark?'#ffffff':'#2c1810', name=color(o.nameText)||'#614332', heading=color(o.primaryText)||fg;
 const surface=color(o.glassBgColor,c.deepBlue)||bg;
 const alpha=(v,f)=>typeof v==='number'&&v>=0&&v<=1?Math.round(v*100):f;
 const glassAlpha=alpha(o.glassBgOpacity,dark?60:85), border=color(o.cardBorder,c.lightBlue)||heading;
 const t1=color(o.rank1Card,c.accent)||heading,pNext=color(o.accentText,c.amber)||heading;
 const values={
  'colorOverrides.backgroundMain':bg,'colorOverrides.primaryText':fg,'colors.accent':heading,
  heading,menuHeading:heading,rightsHeading:heading,iconsHeading:heading,eventsHeading:heading,rankHeading:heading,goalsHeading:heading,backgroundMid:color(o.backgroundMid,c.oceanTeal)||bg,
  surface,dialog:dark?mix(bg,surface,.82):mix(bg,surface,.68),dialogText:fg,dialogBackdrop:dark?surface:mix(heading,fg,.68),field:surface,fieldText:fg,placeholder:dark?'#6b7280':'#b8a090',line:border,
  rankSurface:surface,rankLine:border,rankFirstLine:t1,rankFirstPoints:t1,rankPoints:pNext,rankSecondPoints:pNext,rankThirdPoints:pNext,rankName:name,rankLabel:dark?'#9ca3af':'#6b5a4e',
  rightsSurface:surface,rightsLine:border,rightsName:exact.rankName||name,rightsIcon:exact.rightsMark||name,rightsAction:name,
  goalSurface:surface,goalLine:color(c.amber)||border,goalTitle:heading,goalCopy:color(o.contentText)||fg,goalMark:pNext,
  eventUpcoming:surface,eventPast:surface,eventLine:border,eventTitle:name,eventNotes:color(o.contentText)||fg,eventDate:heading,eventSongs:fg,eventToggle:name,
  iconSurface:surface,iconLine:border,iconName:name,perkBackdrop:surface,perkTitle:color(o.contentText)||fg,perkMark:heading,tier:heading,
  findPanel:surface,findTitle:fg,findLine:border,button:dark?mix(bg,surface,.8):mix(bg,heading,.18),buttonText:dark?heading:fg,link:name,
  navDesktop:color(o.sidebarBgColor)||surface,nav:color(o.bottomNavBgColor)||surface,navText:dark?'#9ca3af':'#6b5a4e',navActive:heading,navActiveSurface:heading,navActiveMobileSurface:heading,
  heroTitle:color(o.titleColor,o.primaryText)||heading,heroGradientStart:color(o.titleGradientStart),heroGradientMid:color(o.titleGradientMid),heroGradientEnd:color(o.titleGradientEnd),
 };
 const strengths={surface:glassAlpha,field:glassAlpha,line:30,rankSurface:glassAlpha,rankLine:30,rightsSurface:glassAlpha,rightsLine:30,goalSurface:glassAlpha,goalLine:30,eventUpcoming:glassAlpha,eventPast:glassAlpha,eventLine:30,iconSurface:glassAlpha,iconLine:20,perkBackdrop:glassAlpha,findPanel:glassAlpha,findLine:30,navDesktop:alpha(o.sidebarBgOpacity,glassAlpha),nav:alpha(o.bottomNavBgOpacity,glassAlpha),dialogBackdrop:60,navActiveSurface:20,navActiveMobileSurface:0,navActiveBorder:50,rankAvatar:0,footerLine:30,eventUpcomingLine:opacityValue(src.measuredOpacity?.eventUpcomingLine,30)};
 const palette={};
 for(const [k,v] of Object.entries(values))if(v)palette[k.includes('.')?k:'palette.'+k]=v;
 for(const [k,v] of Object.entries(exact)){const key='palette.'+k;if(Object.hasOwn(themeFields,key)&&oldColor(v))palette[key]=oldColor(v);}
 // The sticky TSUMUEN header is new. Its text theme is separate from the image title.
 const headerText=oldColor(src.newParts?.headerText);
 if(headerText)palette['palette.headerText']=headerText;
 dst.legacyPalette=palette;
 dst.paintOpacity={...strengths,...dst.paintOpacity};
 dst.brand={...dst.brand,showHeader:b.showHeader!==false,showTitle:b.showTitle!==false,strictHeaderSize:true,heroTitlePosition:b.titlePosition==='bottom-right'?'bottom-right':'center',
  heroTitleTreatment:b.titleStyle==='glass'?'glass':color(o.titleGradientStart)&&color(o.titleGradientMid)&&color(o.titleGradientEnd)?'gradient':'plain',
  heroOverlay:alpha(b.headerOverlayOpacity,0),heroGlass:alpha(b.titleGlassBg,0),heroGlow:b.titleGlow===true};
}

export function resolveListenerTheme(settings, overrides = {}) {
  const src = cleanObj(settings);
  const raw = {};
  importMeasuredParts(raw, {brand: cleanObj(src.brand), colors: cleanObj(src.colors), colorOverrides: cleanObj(src.colorOverrides)});
  raw.palette=cleanObj(overrides.palette);
  raw.paintOpacity={...raw.paintOpacity,...cleanObj(overrides.paintOpacity)};
  const colors=paletteValues(raw), vars={};
  for(const [path,[,,,prop]] of Object.entries(themeFields)) {
    const role=path.split('.')[1], opacity=opacityRoles.has(role)?opacityValue(raw.paintOpacity[role]):100;
    vars[prop]=opacity===100?colors[path]:'color-mix(in srgb, '+colors[path]+' '+opacity+'%, transparent)';
  }
  return {vars, brand:raw.brand, gradient:colors['palette.backgroundMid']!==colors['colorOverrides.backgroundMain']};
}
