import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
const url='http://127.0.0.1:17698'
const publicUrl=url+'/p/test-slot/'
const state=process.env.ROUNDTRIP_JSON
 ? JSON.parse(readFileSync(process.env.ROUNDTRIP_JSON,'utf8'))
 : {
  brand:{name:'登録したサイト名',pageTitle:'タブに登録した名前',homeTitle:'深海BAR🪼',homeTitleStyle:'poster',
   homePosterLabels:{left:'DEEP SEA BAR',right:'STAGE'},
   homeTitleParts:{text:'深海BAR🪼',rows:[{end:2,font:'serif',color:'#fff0d2'},{end:5,font:'italic',size:87,color:'#f3654e'},{end:6,font:'serif',sizePhone:49,sizePc:38,phoneNewline:true}]}},
  images:{headerDesktop:'',headerMobile:''},
 }
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
try{
 for(const w of [390,1280]){
  let current=state
  const p=await b.newPage({viewport:{width:w,height:820}})
  const errors=[];p.on('pageerror',err=>errors.push(err.message))
  await p.route('**/*',r=>{
   const req=new URL(r.request().url())
   if(req.origin!==url)return r.abort()
   if(req.pathname==='/api/public/v1/runtime-config')return r.fulfill({json:{lpReadSource:'db',pageSettings:current,settingsRevision:9}})
   if(req.pathname==='/api/public/v1/lp-data')return r.fulfill({json:{ok:true,configured:true,data:{ranking:[],goals:[],benefits:[],rights:[],history:[]}}})
   if(req.pathname==='/editor-test'){
     return r.fulfill({contentType:'text/html',body:
      '<iframe title="試写" style="border:0;width:100%;height:800px" src="'+publicUrl+'"></iframe><script>'+
      'window.answers=[];const frame=document.querySelector("iframe");const env={schema:"slt.page-settings-preview.v1",protocolVersion:1,nonce:"12345678-1234-1234-1234-123456789012",tenantId:"fixture-test",tenantSlug:"test-slot",publicUrl:"'+publicUrl+'"};'+
      'function post(type,extra={}){frame.contentWindow.postMessage({...env,type,...extra},location.origin)};window.sendDraft=draft=>post("slt.page-preview.state",{payload:{draft,mode:"edit",selectedTarget:null}});'+
      'const t=setInterval(()=>post("slt.page-preview.hello"),100);window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===frame.contentWindow){answers.push(e.data);if(e.data.type==="slt.page-preview.ready")clearInterval(t)}});</script>'})
   }
   if(req.pathname==='/p/test-slot/customer/config.js')return r.fulfill({contentType:'application/javascript',body:'window.DASHBOARD_CONFIG='+
    JSON.stringify({brand:{name:'旧ページ名',showHeader:false,showTitle:true},views:[{id:'home',label:'Home',enabled:true}],platform:{
     configAuthority:'control_plane',listenerDesign:'benefits-v44',tenantSlug:'test-slot',tenantId:'fixture-test',publicApiBaseUrl:url,
     controlPlaneOrigin:url,publicUrl,useRuntimeConfig:true,readSource:'db',
    }})})
   const rel=req.pathname==='/p/test-slot/'?'index.html':req.pathname.replace(/^\/p\/test-slot\//,'')
   const f=path.resolve('dist',rel)
   if(f.startsWith(path.resolve('dist')+path.sep)&&existsSync(f))return r.fulfill({path:f})
   return r.fulfill({status:404,body:''})
  })
  const expectHeading=async(view,text)=>view.locator('.v3-intro h1').getByText(text,{exact:true}).waitFor()
  await p.goto(publicUrl);await expectHeading(p,'BAR')
  const h=p.locator('.v3-intro h1')
  assert.equal(await p.locator('.v3-top-title').textContent(),state.brand.name)
  assert.equal(await h.getAttribute('aria-label'),state.brand.homeTitle)
  const [[,base,top], [ink],[,small,lower]]=await h.locator('[data-title-part]').evaluateAll(xs=>xs.map(e=>[getComputedStyle(e).color,
    parseFloat(getComputedStyle(e).fontSize),e.closest('.listener-title-line').offsetTop]))
  assert.equal(ink,'rgb(243, 101, 78)')
  assert.ok(Math.abs(small/base-(w===390?.49:.38))<.02)
  assert.equal(lower>top,w===390)
  assert.equal(await p.locator('.listener-poster-labels').innerText(),'DEEP SEA BAR\nSTAGE')
  if(state.home?.notices){
   assert.equal(await p.locator('[data-home-section="ranking"],[data-home-section="event"],[data-home-section="search"],[data-home-section="benefits"]').count(),0)
   assert.equal(await p.locator('[data-home-section="targets"]').count(),1)
   assert.equal(await p.locator('[data-home-section="icons"]').count(),1)
   assert.equal(await p.locator('.v3-start-layout[data-single-column]').count(),1)
   assert.deepEqual(await p.locator('.listener-notices summary span').allTextContents(),['固定のお知らせ','新しいお知らせ'])
   assert.deepEqual(await p.locator('[data-home-section]').evaluateAll(xs=>xs.map(x=>x.dataset.homeSection)),['notices','icons','targets'])
   await p.locator('.listener-notices summary').first().click()
   await p.getByText('先頭に置く',{exact:true}).waitFor()
   assert.equal(await p.locator('[data-v3-nav=menu]:visible').count(),1)
   await p.locator('[data-v3-nav=menu]:visible').click()
   await p.locator('[data-v3-view=menu]').waitFor()
  }
  await p.goto(url+'/editor-test')
  await p.waitForFunction(()=>answers.some(v=>v.type==='slt.page-preview.ready'&&v.homeComposition))
  await p.evaluate(s=>window.sendDraft(s),state)
  const frame=p.frameLocator('iframe');await expectHeading(frame,'BAR')
  await frame.locator('[data-title-part="1"]').click()
  await p.waitForFunction(()=>answers.some(v=>v.type==='slt.page-preview.selection'&&v.target==='brand.homeTitle:1'))
  assert.equal(await p.evaluate(()=>answers.find(v=>v.target==='brand.homeTitle:1').title),state.brand.homeTitle)
  const draft=structuredClone(state);draft.brand.homeTitleParts.rows[1].color='#aabbcc'
  if(draft.home?.notices){
   draft.home.sections.benefits=true
   draft.home.sections.ranking=true
   draft.home.notices.enabled=false
  }
  await p.evaluate(s=>window.sendDraft(s),draft);
  await frame.locator('[data-title-part="1"][style*="#aabbcc"]').waitFor()
  if(state.home?.notices){
   await frame.locator('[data-home-section="benefits"]').waitFor()
   await frame.locator('[data-home-section="ranking"]').waitFor()
   assert.equal(await frame.locator('.listener-notices').count(),0)
  }
  current={...state,brand:{...state.brand,homeTitle:'',homeTitleParts:null,homeTitleStyle:'simple',homePosterLabels:{left:'',right:''}}}
  await p.goto(publicUrl)
  await p.locator('.v3-intro h1').getByText(state.brand.name,{exact:true}).waitFor()
  assert.equal(await p.locator('[data-title-part]').count(),0)
  assert.equal(await p.locator('.listener-poster-labels').count(),0)
  assert.deepEqual(errors,[])
  await p.close()
  console.log(w,'saved settings, title colors and device sizes, private draft update, independently scoped click, reset'+(state.home?.notices?', Home visibility and order, fixed notices and tab access':''))
 }
} finally { await b.close() }
