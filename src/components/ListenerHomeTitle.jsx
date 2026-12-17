import { defaultTitleParts, readHomeTitle, titleLines } from '../lib/listenerHomeTitle.js'

export default function ListenerHomeTitle({ brand, className='', gradient=false }) {
 const {style,text,rows}=readHomeTitle(brand)
 const parts=rows?null:style==='simple'?null:defaultTitleParts(text)
 return <h1 className={className} data-page-setting-target="brand.homeTitle"
    data-title-style={style} data-title-parts={rows?'':undefined}
    data-gradient={gradient?'':undefined} aria-label={rows||parts?text:undefined}>
  {rows?titleLines(rows).map(({phoneOnly,rows:line})=><span className="listener-title-line"
    key={line[0].start} data-phone-only={phoneOnly?'':undefined}
    data-pc-join={rows.find(row=>row.start===line.at(-1).end)?.phoneNewline?'':undefined}>
    {line.map(row=><span key={row.start} data-title-part={rows.indexOf(row)} data-font={row.font}
      data-page-setting-target={"brand.homeTitle:"+rows.indexOf(row)}
      style={{
        '--title-base':row.size===undefined?undefined:row.size/100,
        '--title-mobile':row.sizePhone===undefined?undefined:row.sizePhone/100,
        '--title-pc':row.sizePc===undefined?undefined:row.sizePc/100,
        '--title-ink':row.color,
      }} data-custom-ink={row.color?'':undefined}>{row.text}</span>)}
  </span>):parts?<><span className="listener-title-main">{parts.prefix}<span className="listener-title-accent">{parts.accent}</span></span>
    {parts.signature?<span className="listener-title-signature">{parts.signature}</span>:null}</>:text}
 </h1>
}
export function ListenerPosterLabels({ brand }) {
 const {style,labels}=readHomeTitle(brand)
 if(style!=='poster'||!(labels.left||labels.right))return null
 return <div className="listener-poster-labels" aria-hidden="true"><span>{labels.left}</span><span>{labels.right}</span></div>
}
