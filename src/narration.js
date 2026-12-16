import {library,newRecording,recordings,videoFile,forget} from './voice-store.js'
import {gamePicture} from './voice-picture.js'

const microphone='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/></svg>'
const elapsed=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
const prettyBytes=bytes=>bytes<1048576?Math.ceil(bytes/1024)+' KB':(bytes/1048576).toFixed(1)+' MB'
const label=take=>(take.scene?'Game + mic':'Mic only')+' · '+elapsed(take.ms)+' · '+prettyBytes(take.bytes)

function permissionHelp(error){
  if(error?.name==='NotAllowedError'||error?.name==='SecurityError')
    return 'Microphone permission was blocked or dismissed. Allow the microphone in your browser’s site settings and check the system microphone permission. Then try again.'
  if(error?.name==='NotFoundError')return 'No microphone found. Connect one and try again.'
  if(error?.name==='NotReadableError'||error?.name==='AbortError')
    return 'Cannot hear this microphone. Close any other app using it and check the system input device.'
  return 'Could not start the recorder. Try audio only, or a current desktop browser.'
}

function format(scene){
  const formats=scene?['video/webm;codecs=vp8,opus','video/webm','video/mp4']:
    ['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4']
  return formats.find(type=>MediaRecorder.isTypeSupported?.(type))
}

function download(file,take){
  const a=document.createElement('a')
  const ext=file.type.includes('mp4')?(take.scene?'mp4':'m4a'):file.type.includes('ogg')?'ogg':'webm'
  a.download='Ants-of-Earth-'+new Date(take.started).toISOString().slice(0,19).replaceAll(':','-')+'.'+ext
  a.href=URL.createObjectURL(file)
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

export function mountNarration(releaseKeys){
  const chip=document.createElement('button')
  chip.id='voiceChip'
  const panel=document.createElement('dialog')
  panel.id='voiceNotes'
  panel.setAttribute('aria-labelledby','voiceTitle')
  panel.innerHTML=`
    <div class="voice-head"><small>PLAYTEST FEEDBACK</small><button type="button" data-voice="close" aria-label="Back to game">×</button></div>
    <h2 id="voiceTitle">Talk as you play</h2>
    <p>Point at what you mean and say it out loud. The game can record its own view, menus and pointer along with your microphone.</p>
    <label><input type="checkbox" checked id="voiceScene"> Include the game view</label>
    <p class="voice-info">Your browser will ask for microphone access if needed. Only the game is pictured. No camera, desktop sharing or automatic uploads. Recording stops if you leave this tab.</p>
    <button type="button" data-voice="start" class="primary"></button>
    <p id="voiceMessage" role="status"></p>
    <div id="voiceReview"></div>
    <div id="voiceFiles"></div>
    <p class="voice-info">Clips stay in this browser. Download a clip before clearing site data. Attach it in chat if you want to share feedback.</p>`
  document.body.append(panel)
  const get=selector=>panel.querySelector(selector)
  const start=get('[data-voice=start]'),scene=get('#voiceScene'),files=get('#voiceFiles')
  const message=get('#voiceMessage'),review=get('#voiceReview')
  let session=null,waiting=null,finishing=false,preview,selected,paint,nextRead=0,popup='',read=0
  const supported=window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder
  scene.disabled=!HTMLCanvasElement.prototype.captureStream||!window.MediaStream
  scene.checked=!scene.disabled
  function resetButton(){
    chip.className=''
    chip.title='Record spoken feedback or review clips (Alt+V)'
    chip.setAttribute('aria-label','Voice feedback')
    chip.innerHTML=microphone+'<span>Feedback</span>'
  }
  resetButton()
  // Native dialogs occupy a layer above the game. Keep the stop button
  // inside the current layer, including the Atlas, 3D and shared frontier.
  function dock(){
    const dialog=document.querySelector('#frontier[open],#pacific[open]')
    const shade=document.getElementById('shade')
    const target=dialog?.querySelector('.f-top')||dialog||(!shade.hidden?shade:
      document.querySelector('header')?.getClientRects().length?document.querySelector('header'):document.body)
    if(chip.parentNode!==target){
      if(target.tagName==='HEADER')document.getElementById('brand').after(chip)
      else target.append(chip)
    }
  }
  dock()
  const observer=new MutationObserver(dock)
  observer.observe(document.body,{childList:true,attributes:true,attributeFilter:['class']})
  observer.observe(document.getElementById('shade'),{attributes:true,attributeFilter:['hidden']})
  function clearPreview(){
    selected=null
    review.querySelector('video,audio')?.pause()
    review.replaceChildren()
    if(preview)URL.revokeObjectURL(preview)
    preview=null
  }
  function controls(){
    start.textContent=waiting?'Cancel microphone request':scene.checked?'Record voice and game':'Record voice only'
    start.disabled=!supported||finishing
    scene.disabled=!!waiting||!HTMLCanvasElement.prototype.captureStream||!window.MediaStream
  }
  async function showFile(take){
    clearPreview()
    selected=take
    try{
      const blob=await videoFile(take)
      if(!panel.open||selected!==take)return
      const player=document.createElement(take.scene?'video':'audio')
      preview=URL.createObjectURL(blob)
      player.src=preview
      player.controls=true
      player.playsInline=true
      player.onerror=()=>{message.textContent='Playback unavailable. Download the clip to try another player.'}
      review.append(player)
    }catch{message.textContent='The clip could not be read. It may have been deleted in another tab.'}
  }
  async function list(newest){
    const visit=++read
    const [db,takes]=await Promise.all([library(),recordings()])
    if(!panel.open||read!==visit)return
    if(!db&&!message.textContent)message.textContent='Local storage is unavailable. Download before closing or reloading.'
    files.replaceChildren()
    if(!takes.length)return
    const title=document.createElement('small')
    title.textContent='ON THIS DEVICE'
    files.append(title)
    for(const take of takes){
      const row=document.createElement('section')
      const date=document.createElement('div')
      date.textContent=new Date(take.started).toLocaleString()
      const info=document.createElement('span')
      info.textContent=label(take)+(take.complete?'':' · Interrupted')
      date.append(info)
      row.append(date)
      const action=(name,fn)=>{
        const b=document.createElement('button')
        b.type='button'
        b.textContent=name
        b.onclick=async()=>{
          try{await fn(b)}catch{message.textContent='Could not access that clip. Check storage and try again.'}
        }
        row.append(b)
      }
      action('Review',()=>showFile(take))
      action('Download',async()=>download(await videoFile(take),take))
      action('Delete',async button=>{
        if(button.textContent==='Delete'){
          button.textContent='Confirm delete'
          button.onblur=()=>{button.textContent='Delete'}
          return
        }
        await forget(take)
        if(selected?.id===take.id)clearPreview()
        message.textContent='Clip removed from this browser.'
        list()
      })
      files.append(row)
    }
    if(newest){
      const take=takes.find(t=>t.id===newest)
      if(take)showFile(take)
    }
  }
  function open(note='',id){
    if(!panel.open){
      releaseKeys()
      panel.showModal()
    }
    message.textContent=!window.isSecureContext?'Microphone access needs HTTPS or localhost. Open the game directly in a secure browser tab.':
      !supported?'This browser cannot record audio here. Try opening the game directly in a current desktop browser.':note
    controls()
    list(id)
  }
  function cancel(){
    waiting=null
    message.textContent='Request canceled. Dismiss any remaining browser prompt.'
    controls()
  }
  panel.onclose=()=>{
    if(waiting)cancel()
    clearPreview()
    read++
    releaseKeys()
    // In the yard Space should pause the game. Inside a menu the next
    // Tab belongs to its focus loop, including the feedback button.
    if(!chip.closest('#shade,dialog'))chip.blur()
  }
  function stop(note=''){
    const current=session
    if(!current)return
    session=null
    paint=null
    finishing=true
    chip.textContent='Saving clip…'
    chip.setAttribute('aria-label','Microphone off. Saving clip')
    chip.className=''
    current.note=note
    if(current.recorder.state!=='inactive')current.recorder.stop()
    current.microphone.getTracks().forEach(t=>t.stop())
    current.picture?.close()
    document.body.classList.remove('voice-on')
  }
  async function finish(current){
    if(session===current)stop('The microphone stopped.')
    const {take,update}=current.log
    const durable=await update()
    finishing=false
    resetButton()
    const note=!take.bytes?'No audio was captured. Try another input device.':
      !durable?'Storage is full or unavailable. Download now before closing or reloading.':
      current.note||'Microphone off. Review the clip or download it to share.'
    if(document.hidden)popup={note,id:take.id}
    else open(note,take.id)
  }
  async function begin(){
    if(waiting)return cancel()
    if(!supported||session||finishing)return
    const request=waiting={}
    const visual=scene.checked
    clearPreview()
    message.textContent='Waiting for microphone permission…'
    controls()
    let microphone,picture
    try{
      microphone=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
      if(request!==waiting||document.hidden||!panel.open)return
      const mic=microphone.getAudioTracks()[0]
      if(!mic||mic.readyState!=='live')throw Object.assign(Error(),{name:'NotFoundError'})
      if(visual)picture=gamePicture()
      const stream=picture?new MediaStream([picture.track,mic]):microphone
      const mimeType=format(visual)
      const recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),audioBitsPerSecond:64000,...(visual?{videoBitsPerSecond:900000}:{})})
      const log=newRecording(recorder.mimeType||mimeType||(visual?'video/webm':'audio/webm'),visual)
      const current={log,microphone,picture,recorder,since:performance.now()}
      recorder.ondataavailable=e=>{
        if(!e.data.size)return
        if(e.data.type)log.take.mime=e.data.type
        log.update(e.data).then(durable=>{
          if(!durable&&session===current&&log.take.bytes>48*1024*1024)stop()
        })
      }
      recorder.onstop=()=>finish(current)
      recorder.onerror=()=>{if(session===current)stop('The browser interrupted recording. Check the clip before sharing.')}
      mic.onended=()=>{if(session===current)stop('Microphone disconnected. Your recording has stopped.')}
      recorder.start(1500)
      session=current
      paint=picture?.paint
      waiting=null
      chip.className='voice-live'
      chip.setAttribute('aria-label','Recording microphone. Stop recording')
      chip.title='Stop recording (Alt+V)'
      chip.innerHTML='<i></i>Recording mic <time>00:00</time><b>Stop</b>'
      document.body.classList.add('voice-on')
      panel.close()
      dock()
    }catch(error){
      if(request===waiting)message.textContent=permissionHelp(error)
    }finally{
      if(!session||session.microphone!==microphone){
        microphone?.getTracks().forEach(t=>t.stop())
        picture?.close()
      }
      if(request===waiting)waiting=null
      controls()
    }
  }
  function toggle(){
    if(session)stop()
    else if(!finishing)open()
  }
  chip.onclick=e=>{e.stopPropagation();toggle()}
  chip.onkeydown=e=>{if([' ','Enter'].includes(e.key))e.stopPropagation()}
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclick=e=>e.stopPropagation()
  scene.onchange=controls
  start.onclick=begin
  get('[data-voice=close]').onclick=()=>panel.close()
  window.addEventListener('keydown',e=>{
    if(panel.open&&e.key==='Escape'){
      e.stopImmediatePropagation()
      e.preventDefault()
      panel.close()
      return
    }
    if(!e.altKey||e.key.toLowerCase()!=='v'||panel.open)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(!e.repeat)toggle()
  },true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(waiting)cancel()
      if(session)stop('Recording stopped when you left the tab. The microphone is off.')
    }else if(popup){
      open(popup.note,popup.id)
      popup=''
    }
  })
  window.addEventListener('pagehide',()=>{if(waiting)cancel();stop()})
  return {
    panel,
    frame(now){
      if(!session)return
      if(now>=nextRead){
        nextRead=now+250
        const mic=session.microphone.getAudioTracks()[0]
        const timer=chip.querySelector('time')
        const text=mic?.muted?'Muted':elapsed(now-session.since)
        if(timer.textContent!==text)timer.textContent=text
        dock()
      }
      if(paint)try{paint(now)}catch{stop('The game view was interrupted. Try recording voice only.')}
    }
  }
}
