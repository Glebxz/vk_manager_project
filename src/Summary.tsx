import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent, TouchEvent } from 'react'
import { ArrowDownToLine, ArrowUpRight, Hash, Info, MessagesSquare, Sparkles, Users, X } from 'lucide-react'
import { messages, topics, users } from './data'
import './summary.css'

type Props = {
  open: boolean
  onClose: () => void
  onJump: (id: number) => void
}

function TopicText({ text }: { text: string }) {
  // Keep participant names recognizable when they are mentioned in the digest.
  const names = users.map(user => user.name)
  const escaped = names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return <>{text.split(new RegExp('(' + escaped.join('|') + ')', 'g')).map((part, index) => {
    const user = users.find(entry => entry.name === part)
    return user ? <strong key={index} style={{ color: user.color }}>{part}</strong> : part
  })}</>
}

export default function Summary({ open, onClose, onJump }: Props) {
  const [started, setStarted] = useState(false)
  const [ready, setReady] = useState(false)
  const [offset, setOffset] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const startY = useRef<number | null>(null)
  const distance = useRef(0)
  const suppressClick = useRef(false)

  useLayoutEffect(() => {
    if (!open) return
    setStarted(true)
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel.current?.focus({ preventScroll: true })
    content.current?.scrollTo(0, 0)
    return () => {
      startY.current = null
      distance.current = 0
      setOffset(0)
      trigger.current?.focus({ preventScroll: true })
    }
  }, [open])

  useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => setReady(true), 1450)
    return () => window.clearTimeout(timer)
  }, [started])

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      if (event.key !== 'Tab') return
      const buttons = panel.current?.querySelectorAll<HTMLButtonElement>('button')
      if (!buttons?.length) return
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      const current = document.activeElement
      if (event.shiftKey && (current === first || current === panel.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && current === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  function begin(y: number) {
    startY.current = y
    distance.current = 0
    suppressClick.current = false
  }
  function move(y: number) {
    if (startY.current === null) return
    const delta = y - startY.current
    if (delta < -6 && !distance.current) {
      startY.current = null
      return
    }
    distance.current = Math.max(0, delta)
    if (distance.current > 6) suppressClick.current = true
    setOffset(distance.current)
  }
  function finish(cancel = false) {
    if (startY.current === null) return
    startY.current = null
    if (!cancel && distance.current >= 64) onClose()
    distance.current = 0
    setOffset(0)
    window.setTimeout(() => { suppressClick.current = false }, 0)
  }
  function pointerStart(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    if (event.button !== 0 || target.closest('button')) return
    const handle = target.closest('.digest-heading')
    if (!handle && (event.pointerType !== 'mouse' || (content.current?.scrollTop ?? 0) > 0)) return
    begin(event.clientY)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function touchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 1 && event.currentTarget.scrollTop <= 0) begin(event.touches[0].clientY)
  }
  function jump(id: number) {
    onClose()
    onJump(id)
  }

  return <div className={'digest-overlay' + (open ? ' digest-open' : '') + (offset > 0 ? ' digest-dragging' : '')}
    aria-hidden={!open} style={{ '--digest-drag': offset + 'px' } as CSSProperties}>
    <div className="digest-shade" onClick={onClose} />
    <div role="dialog" aria-modal="true" aria-labelledby="digest-title" tabIndex={-1} ref={panel} className="digest-panel"
      onPointerDown={pointerStart}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event.clientY) }}
      onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) finish() }}
      onPointerCancel={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) finish(true) }}
      onClickCapture={event => { if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); event.stopPropagation() } }}>
      <div className="digest-heading">
        <div className="digest-handle" />
        <div className="digest-channel"><Hash size={14} /> общение</div>
        <button type="button" className="digest-dismiss" aria-label="Закрыть сводку" onClick={onClose}><X size={18} /></button>
        <h2 id="digest-title"><span className="digest-mark"><Sparkles size={23} /></span>ИИ-сводка</h2>
        {ready && <div className="digest-stats"><span><MessagesSquare size={14} /> {messages.length} сообщений</span><i /> <span><Users size={14} /> {users.length} участников</span></div>}
      </div>
      {!ready ? <div className="digest-loading" role="status">
        <span className="digest-orbit"><Sparkles size={28} /></span><b>Готовим сводку</b>
        <span>Читаем непрочитанные сообщения…</span>
      </div> : <>
        <div className="digest-scroll" ref={content}
          onTouchStart={touchStart} onTouchMove={event => { if (event.touches.length === 1) move(event.touches[0].clientY) }}
          onTouchEnd={() => finish()} onTouchCancel={() => finish(true)}>
          <h3>Темы обсуждения</h3>
          {topics.map(topic => <article className="digest-topic" key={topic.title}>
            <h4>{topic.title}</h4>
            <p><TopicText text={topic.body} /></p>
            <div className="digest-links">
              {topic.sources.map(id => {
                const message = messages.find(m => m.id === id)
                const author = users.find(u => u.id === message?.user)
                return message && author ? <button type="button" key={id} aria-label={'Перейти к сообщению ' + author.name + ' в ' + message.time}
                  onClick={() => jump(id)}><span>{author.name}</span><span className="digest-source-time">{message.time}</span><ArrowUpRight size={14} /></button> : null
              })}
            </div>
          </article>)}
          <p className="digest-note"><Info size={15} /><span>ИИ может ошибаться. Проверяйте детали в исходных сообщениях.</span></p>
        </div>
        <div className="digest-footer"><button type="button" onClick={() => jump(messages[0].id)}><ArrowDownToLine size={17} />К первому непрочитанному</button></div>
      </>}
    </div>
  </div>
}
