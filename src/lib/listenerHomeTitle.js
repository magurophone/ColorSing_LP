// Home title is display-only. The site's identity (brand.name) and browser-tab label are separate.
export const homeTitleFonts=Object.freeze({
 auto:'テーマに合わせる',sans:'ゴシック',serif:'明朝',latin:'英字セリフ',italic:'英字セリフ（斜体）',
})
export const homeTitleStyles=Object.freeze([
 ['simple','シンプル'],['sign','看板'],['poster','ポスター'],
])
export const titleUnits=text=>typeof Intl.Segmenter==='function'
 ? [...new Intl.Segmenter('ja',{granularity:'grapheme'}).segment(text)].map(x=>x.segment)
 : text.match(/(?:\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)|[^\p{Mark}]\p{Mark}*|\p{Mark}+/gu)||[]

const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const safeText=(value, max)=>typeof value==='string'?value.replace(/[\r\n]/g,' ').slice(0,max).trim():''
const percent=n=>Number.isInteger(n)&&n>=35&&n<=160
const color=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)
export function readHomeTitle(brand){
 const text=safeText(brand?.homeTitle,160)||safeText(brand?.name,160)||'歌推し特典'
 const style=homeTitleStyles.some(([k])=>k===brand?.homeTitleStyle)?brand.homeTitleStyle:'simple'
 const labels={left:safeText(brand?.homePosterLabels?.left,72),right:safeText(brand?.homePosterLabels?.right,72)}
 const spec=brand?.homeTitleParts,chars=titleUnits(text),rows=[]
 if(object(spec)&&text===spec.text&&Array.isArray(spec.rows)&&spec.rows.length<=chars.length){
  let start=0
  for(const raw of spec.rows){
   if(!object(raw)||!Number.isInteger(raw.end)||raw.end<=start||raw.end>chars.length)break
   const row={start,end:raw.end,text:chars.slice(start,raw.end).join('')}
   if(typeof raw.font==='string'&&Object.hasOwn(homeTitleFonts,raw.font)&&raw.font!=='auto')row.font=raw.font
   for(const key of ['size','sizePhone','sizePc'])if(percent(raw[key]))row[key]=raw[key]
   if(color(raw.color))row.color=raw.color.toLowerCase()
   if(start&&raw.newline===true)row.newline=true
   else if(start&&raw.phoneNewline===true)row.phoneNewline=true
   rows.push(row);start=raw.end
  }
  if(start===chars.length)return {style,text,labels,rows}
 }
 return {style,text,labels,rows:null}
}
export function titleLines(rows){
 const grouped=[{phoneOnly:false,rows:[]}]
 for(const row of rows){
  if(row.newline||row.phoneNewline)grouped.push({phoneOnly:!!row.phoneNewline,rows:[]})
  grouped.at(-1).rows.push(row)
 }
 return grouped
}
// Uncustomized variants split by language and graphemes, not a tenant slug.
export function defaultTitleParts(text){
 const chars=titleUnits(text),units=chars.join('')
 if(chars.length<8)return {prefix:'',accent:units,signature:''}
 const words=[...units.matchAll(/[\p{Script=Latin}\p{Number}]+|\s+/gu)]
 const candidates=words.flatMap(w=>[w.index,w.index+w[0].length])
    .filter(i=>i>units.length*.25&&i<units.length*.8)
 const pivot=candidates.sort((a,b)=>Math.abs(a-units.length*.61)-Math.abs(b-units.length*.61))[0]
 const main=(pivot===undefined?chars.slice(0,Math.floor(chars.length*.61)).join(''):units.slice(0,pivot)).trimEnd()
 const match=/[\p{Script=Latin}\p{Number}]+$/u.exec(main)
 const accent=match?.[0]||titleUnits(main).at(-1)||''
 return {prefix:main.slice(0,main.length-accent.length),accent,signature:units.slice(main.length).trim()}
}
