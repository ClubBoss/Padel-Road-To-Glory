/** Original procedural pixel scenery. No simulation coordinates or rewards depend on this art. */
const clubs = [
 {sky:'#a7bec0',wall:'#b28c70',roof:'#654f45',court:'#397776',accent:'#d5b77c',floor:'#806d59'},
 {sky:'#a8cfdf',wall:'#648a9f',roof:'#405965',court:'#3a8296',accent:'#b8dce3',floor:'#71848a'},
 {sky:'#e5cba2',wall:'#cf9d68',roof:'#785943',court:'#498d8e',accent:'#f6dfab',floor:'#b39a75'},
 {sky:'#454961',wall:'#65637b',roof:'#302e42',court:'#477397',accent:'#f7d592',floor:'#5e5967'},
] as const;
export function ClubDiorama({index, className=''}:{index:number;className?:string}){
 const c=clubs[Math.min(index,3)]!;
 return <svg data-testid="v10e-club-diorama" data-club={index} aria-hidden="true" className={className} viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
  <path fill={c.sky} d="M0 0h320v180H0z"/>
  {index===0?<g><path fill="#77927e" d="M0 52h20V34h18V21h16v16h19v28H0zm246 12V35h18V20h20v13h24v27h12v21z"/><path fill="#b19a82" d="M44 31h232v61H44z"/><path fill="#6d574c" d="M40 29h240v6H40z"/>{[54,110,166,222].map(x=><g key={x}><rect x={x} y="42" width="40" height="24" fill="#685a50"/><rect x={x+3} y="45" width="34" height="18" fill="#a9b8ac"/><path d={`M${x+20} 45v18M${x+3} 54h34`} stroke="#706157"/></g>)}</g>:index===1?<g><path fill="#536e80" d="M8 22h304v69H8z"/>{[16,56,96,136,176,216,256,296].map(x=><g key={x}><rect x={x} y="28" width="26" height="49" fill="#9abec8"/><path d={`M${x+2} 30h22v3h-22zM${x+12} 31v44`} fill="#d6e3d5" stroke="#678a9d"/></g>)}<path fill="#304e5d" d="M4 17h312v8H4zM8 78h304v9H8z"/></g>:index===2?<g><path fill="#74aeb4" d="M0 44h320v35H0z"/><path fill="#edd2a0" d="M0 72h320v18H0z"/>{[2,244].map(x=><g key={x}><path fill="#b37e53" d={`M${x} 31h74v58h-74z`}/><path fill="#e0c79c" d={`M${x-3} 26h80v8h-80z`}/><path fill="#6b6154" d={`M${x+12} 48h15v33h-15zM${x+45} 48h15v33h-15z`}/></g>)}<path fill="#6e8b65" d="M85 38h23v5H85zm8 5h6v24h-6zM213 32h24v5h-24zm9 5h5v30h-5z"/></g>:<g><path fill="#363a50" d="M0 14h320v74H0z"/>{[12,64,116,168,220,272].map(x=><g key={x}><rect x={x} y="20" width="36" height="8" fill="#ffe4a8"/><path d={`M${x} 29h36l12 51h-60z`} fill="#e5d0a0" opacity=".12"/></g>)}{[41,53,65].map((y,i)=><g key={y}><path d={`M0 ${y}h320v9H0z`} fill="#56536a"/>{Array.from({length:28},(_,j)=><g key={j}><rect x={j*12} y={y+2} width="7" height="6" fill={['#bf8f71','#6c9a96','#adabc1'][((i+j)%3)]}/><rect x={j*12+2} y={y} width="3" height="3" fill="#dcba94"/></g>)}</g>)}</g>}
  <path fill={c.floor} d="M0 89h320v91H0z"/><path d="M0 108h320M0 135h320M0 162h320" stroke={c.roof} opacity=".5"/>
  <path fill="#273f42" d="M77 78h166l65 95H12z"/><path fill={c.court} d="M81 81h158l59 86H22z"/>
  <path d="M81 81h158l59 86H22zM48 133h224M67 102h186M160 102v31" fill="none" stroke="#e5e9cf" strokeWidth="2"/>
  {Array.from({length:8},(_,i)=><path key={i} d={`M${81-i*7} ${81+i*10}H${239+i*7}`} stroke="#b8d2cb" opacity=".12"/>)}
  <path d="M81 81V55h158v26M22 167v-29l59-83M239 55l59 83v29" stroke="#405863" strokeWidth="3" fill="none"/>
  <path d="M81 57h158v23H81zM81 57l-59 82v27l59-85zM239 57l59 82v27l-59-85z" fill="#97c6cf" opacity=".16"/>
  <path d="M48 128h224v5H48z" fill="#273c46"/><path d="M48 126h224" stroke="#e5e4cd" strokeWidth="2"/>
  <path d="M118 38h84v16h-84z" fill={c.roof}/><path d="M125 42h70v2h-70zM137 47h46v2h-46z" fill={c.accent}/>
  <path d="M7 145h31v5H7zm4 5h4v9h-4zm20 0h4v9h-4z" fill={c.accent}/>
 </svg>;
}
export function HomeDiorama({tier,titles,className=''}:{tier:number;titles:number;className?:string}){
 const upgraded=tier>=2, premium=tier>=3;
 return <svg data-testid="v10e-home-diorama" data-tier={tier} className={className} viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#51423e" d="M0 0h320v180H0z"/><path fill={premium?'#b2aa8d':upgraded?'#a99882':'#977f6c'} d="M4 6h312v112H4z"/>
  <path d="M4 8h312v5H4zM4 109h312v9H4z" fill="#695448"/>
  {Array.from({length:14},(_,i)=><path key={i} d={`M${14+i*23} ${20+(i%4)*22}h${6+i%5}v1h-${6+i%5}z`} fill="#c6ad88" opacity=".4"/>)}
  <path fill={premium?'#b1865b':'#84674c'} d="M0 118h320v62H0z"/>{[124,136,149,164,178].map((y,i)=><g key={y}><path d={`M0 ${y}h320`} stroke="#604f41"/><path d={Array.from({length:7},(_,j)=>`M${j*55+(i%2)*22} ${y}v13`).join(' ')} stroke="#6d5945"/><path d={`M0 ${y+2}h320`} stroke="#c9a677" opacity=".3"/></g>)}
  <path d="M190 18h114v79H190z" fill="#4d4949"/><path d="M194 22h106v69H194z" fill={premium?'#9fbfce':'#8dabb3'}/>
  <path d="M194 61h106v30H194z" fill="#728e89"/><path d="M194 76h20V48h14v43h13V59h20v32h14V42h15v49h10V67h-9v-4h-15v10h-22V58h-15v22h-13V66h-15v25h-17z" fill="#516d73"/>
  <path d="M246 22h4v69h-4zM194 52h106v3H194z" fill="#e0c29a"/><path d="M188 92h118v5H188z" fill="#c19a6d"/>
  <path d="M200 118h79l29 55h-93z" fill="#f1cf91" opacity=".18"/>
  <path d="M22 24h48v37H22z" fill="#574c43"/><path d="M25 27h42v31H25z" fill="#d7c7a2"/><path d="M29 32h34v22H29z" fill="#477a72"/><path d="M34 50l5-14h15l5 14zm3-7h19" stroke="#e0d7ba" fill="none"/>
  <path d="M83 68h87v6H83z" fill="#614d3e"/><path d="M84 67h85v3H84z" fill="#d5a574"/>
  {Array.from({length:Math.min(titles,4)},(_,i)=><g key={i} transform={`translate(${86+i*20} 47)`}><path d="M3 0h12v4h3v7h-6v4H8v4h6v3H2v-3h6v-4H5v-4H0V4h3z" fill="#dba750"/><path d="M5 2h3v9H5z" fill="#ffe0a0"/></g>)}
  {!titles&&<g><rect x="92" y="61" width="16" height="6" fill="#42665f"/><rect x="112" y="60" width="22" height="7" fill="#c7b58c"/></g>}
  {upgraded&&<g><path d="M109 135h102l14 32H98z" fill={premium?'#b78c5e':'#547c70'}/><path d="M111 138h97l10 26H104z" stroke="#d3c19b" fill="none"/></g>}
  <image href={`/assets/club-furniture/bed_t${upgraded?2:1}.png`} x="3" y="84" width="112" height="79" style={{imageRendering:'pixelated'}}/>
  <image href={`/assets/club-furniture/desk_t${tier?2:1}.png`} x="207" y="86" width="109" height="77" style={{imageRendering:'pixelated'}}/>
  {tier>0&&<image href={`/assets/club-furniture/pc_t${upgraded?2:1}.png`} x="244" y="76" width="44" height="42" style={{imageRendering:'pixelated'}}/>}
  <image href={`/assets/club-furniture/chair_t${tier?2:1}.png`} x="226" y="125" width="40" height="47" style={{imageRendering:'pixelated'}}/>
  {tier>0&&<g><path d="M301 98h4v15h-4zM292 111h20v3h-20z" fill="#684e3b"/><path d="M291 88h24l-6 13h-12z" fill="#f1d294"/><path d="M287 101h30l-5 24h-27z" fill="#ffe2a0" opacity=".12"/></g>}
  {!upgraded&&<g><path d="M13 165h25v5H13zM17 162h13v3H17z" fill="#b9a585"/><path d="M102 89h20v25h-20z" fill="#5f625a"/><path d="M106 85h12v4h-12z" fill="#b6a386"/></g>}
  {premium&&<g><path d="M290 119h17v20h-17z" fill="#9d7250"/><path d="M297 119V96m0 16l-9-7m9 0l11-9" stroke="#4d7b62" strokeWidth="5"/></g>}
 </svg>;
}
