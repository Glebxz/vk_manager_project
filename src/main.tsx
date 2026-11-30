import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ChevronRight, Search, X, Sparkles, Plus, SendHorizontal, Gift, Smile, Wifi, Zap, Feather } from 'lucide-react'
import { users, messages } from './data'
import Summary from './Summary'
import './style.css'

type ChatMessage = (typeof messages)[number]
const self = {id: 'self', name: 'Вы', color: '#c3b4fa', tag: ''}
const members = [...users, self]
function member(id: string) { return members.find(person => person.id === id)! }
function Avatar({id, small = false}: {id: string, small?: boolean}) {
  const index = users.findIndex(person => person.id === id)
  return index < 0 ? <span className="self-avatar">В</span> : <img alt="" draggable={false} className={small ? 'mini-avatar' : 'avatar'} src={'/avatars/' + index + '.png'} />
}
function StatusBar() {
  return <div className="status" aria-hidden="true"><b>12:55</b><div className="radios"><span className="signal"><i/><i/><i/><i/></span><Wifi size={16} strokeWidth={3.2}/><span className="battery">45<Zap size={9} fill="currentColor"/></span></div></div>
}
function Post({message, jump, highlight}: {message: ChatMessage, jump: (id:number)=>void, highlight:boolean}) {
  const person = member(message.user)
  const parent = messages.find(post => post.id === message.reply)
  return <article id={'post-' + message.id} className={'post' + (highlight ? ' selected' : '')}>
    {parent && <button className="reply" onClick={()=>jump(parent.id)} aria-label={'К сообщению ' + member(parent.user).name}><Avatar id={parent.user} small/><b>@{member(parent.user).name}</b><span>{parent.text}</span></button>}
    <div className="post-row"><Avatar id={message.user}/><div className="post-body"><div className="byline"><strong style={{color:person.color}}>{person.name}</strong>
      {person.tag && <span className="tag">{person.tag}</span>}
      {(person.id === 'ext' || person.id === 'sora') && <Feather className={'role '+person.id} size={12} fill="currentColor"/>}
      <time>{message.time}</time></div><div className="message-text">{message.text}</div></div></div>
  </article>
}
function App() {
  const [sheet,setSheet] = useState(false)
  const [banner,setBanner] = useState(true)
  const [highlight,setHighlight] = useState<number|null>(null)
  const [draft,setDraft] = useState('')
  const [sent,setSent] = useState<ChatMessage[]>([])
  const [emoji,setEmoji] = useState(false)
  const [search,setSearch] = useState<string|null>(null)
  const feed = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const summaryTrigger = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  const all = [...messages,...sent]
  function position(id:number, center:boolean) {
    const el = document.getElementById('post-'+id)
    const list = feed.current
    if(!el || !list) return
    const top = list.scrollTop + el.getBoundingClientRect().top - list.getBoundingClientRect().top
    list.scrollTop = top - (center ? Math.max(8,(list.clientHeight-el.offsetHeight)/2) : 8)
  }
  useLayoutEffect(()=>{position(23,false)},[])
  useEffect(()=>()=>window.clearTimeout(timer.current),[])
  const jump = useCallback((id:number)=>{
    setSearch(null)
    requestAnimationFrame(()=>{
      position(id,true)
      setHighlight(id)
      window.clearTimeout(timer.current)
      timer.current=window.setTimeout(()=>setHighlight(null),2300)
    })
  },[])
  const closeSheet = useCallback(()=>{setSheet(false);requestAnimationFrame(()=>summaryTrigger.current?.focus({preventScroll:true}))},[])
  const visible = search?.trim() ? all.filter(m=>(member(m.user).name+' '+m.text).toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru'))) : all
  function send() {
    if (!draft.trim()) return
    setSent([...sent,{id:101+sent.length,user:'self',text:draft.trim(),time:new Intl.DateTimeFormat('ru',{hour:'2-digit',minute:'2-digit'}).format(new Date())}])
    setDraft('');setEmoji(false);setSearch(null)
    requestAnimationFrame(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight})
  }
  return <main className="stage"><div className="frame"><div className="phone">
    <div className="chat" ref={node=>{if(node)node.inert=sheet}}>
    <StatusBar/>
    <header className="channel">{search === null ? <><ArrowLeft className="back" size={24}/><div className="channel-copy"><h1># общение <ChevronRight size={15}/></h1><span>Доступно для обнаружения</span></div><button className="plain" aria-label="Поиск по каналу" onClick={()=>setSearch('')}><Search size={20}/></button></> :
    <><button className="plain" aria-label="Закрыть поиск" onClick={()=>setSearch(null)}><ArrowLeft/></button><input className="search" autoFocus placeholder="Искать в #общение" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setSearch(null)}}/></>}</header>
    {banner && <div className="unread"><button className="unread-copy" onClick={()=>jump(messages[0].id)}>50+ новых сообщений с 12:29</button><button className="catch-up" ref={summaryTrigger} onClick={()=>{setEmoji(false);setSheet(true)}}><Sparkles size={13} fill="currentColor"/>ИИ-сводка</button><button className="dismiss" onClick={()=>setBanner(false)} aria-label="Закрыть плашку"><X size={17}/></button></div>}
    <div className="feed" ref={feed} aria-label="История сообщений">{visible.map(m=><Post key={m.id} message={m} jump={jump} highlight={m.id===highlight}/>)}{!visible.length && <p className="empty">Сообщений не найдено</p>}</div>
    <div className="composer-area">{emoji && <div className="emoji-menu">{['😂','👀','🔥','🎮','💜','👍'].map(s=><button key={s} onClick={()=>{setDraft(d=>d+s);setEmoji(false);input.current?.focus()}}>{s}</button>)}</div>}
    <form className="composer" onSubmit={e=>{e.preventDefault();send()}}><Plus size={23} aria-hidden="true"/><input ref={input} aria-label="Сообщение в канал" placeholder="Написать #общение" value={draft} onChange={e=>setDraft(e.target.value)}/><Gift size={18} aria-hidden="true"/><button type="button" aria-label="Выбрать эмодзи" className="plain" onClick={()=>setEmoji(v=>!v)}><Smile size={19}/></button><button className="plain send" aria-label="Отправить" disabled={!draft.trim()}><SendHorizontal fill="currentColor" size={19}/></button></form></div>
    </div><Summary open={sheet} onClose={closeSheet} onJump={jump}/></div></div></main>
}
createRoot(document.getElementById('root')!).render(<App/>)


