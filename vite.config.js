import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Bot, User, Sparkles } from 'lucide-react'
import api from '../../api/client'

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hey there! 👋 I\'m **FinIntel AI**, your personal finance assistant. Ask me anything about budgeting, saving, investing, or debt management!'
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300)
    }
  }, [isOpen])

  const sendMessage = async () => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    const userMessage = { role: 'user', content: trimmed }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Build history (exclude the welcome message)
      const history = messages
        .slice(1)
        .map(m => ({ role: m.role, content: m.content }))

      const res = await api.post('/api/chat', {
        message: trimmed,
        history,
      })

      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: res.data.reply }
      ])
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Something went wrong. Please try again.'
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: `⚠️ ${errorMsg}` }
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Simple markdown-ish formatting
  const formatText = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^• /gm, '‣ ')
      .replace(/^- /gm, '‣ ')
      .replace(/\n/g, '<br/>')
  }

  return (
    <>
      {/* ── Floating Action Button ──────────────────────────── */}
      <button
        id="chat-toggle-btn"
        onClick={() => setIsOpen(o => !o)}
        className={`
          fixed bottom-6 right-6 z-50
          w-14 h-14 rounded-full
          flex items-center justify-center
          shadow-2xl
          transition-all duration-300 ease-out
          hover:scale-110 active:scale-95
          ${isOpen
            ? 'bg-red-500 hover:bg-red-600 rotate-90'
            : 'bg-[#0056D2] hover:bg-[#0047B3]'
          }
        `}
        style={{
          boxShadow: isOpen
            ? '0 8px 32px rgba(220, 38, 38, 0.4)'
            : '0 8px 32px rgba(0, 86, 210, 0.5)',
        }}
      >
        {isOpen
          ? <X size={22} className="text-white" />
          : <MessageCircle size={22} className="text-white" />
        }

        {/* Pulse ring when closed */}
        {!isOpen && (
          <span className="absolute inset-0 rounded-full animate-ping bg-[#0056D2] opacity-20" />
        )}
      </button>

      {/* ── Chat Panel ──────────────────────────────────────── */}
      <div
        id="chat-panel"
        className={`
          fixed bottom-24 right-6 z-50
          w-[400px] max-h-[560px]
          rounded-2xl overflow-hidden
          flex flex-col
          transition-all duration-300 ease-out
          ${isOpen
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
          }
        `}
        style={{
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255,255,255,0.05)',
        }}
      >
        {/* ── Header ────────────────────────────────────────── */}
        <div
          className="flex items-center gap-3 px-5 py-4"
          style={{
            background: 'linear-gradient(135deg, #0A1628 0%, #132040 100%)',
          }}
        >
          <div className="w-9 h-9 rounded-xl bg-[#0056D2] flex items-center justify-center shadow-lg">
            <Sparkles size={18} className="text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold text-sm tracking-tight">
              FinIntel AI
            </h3>
            <p className="text-[#64748B] text-xs">
              Your personal finance assistant
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-xs font-medium">Online</span>
          </div>
        </div>

        {/* ── Messages Area ─────────────────────────────────── */}
        <div
          className="flex-1 overflow-y-auto p-4 space-y-4"
          style={{
            background: 'linear-gradient(180deg, #0F1A2E 0%, #0A1628 100%)',
            minHeight: '320px',
            maxHeight: '380px',
          }}
        >
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div className={`
                w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
                ${msg.role === 'user'
                  ? 'bg-[#0056D2]'
                  : 'bg-gradient-to-br from-purple-500 to-indigo-600'
                }
              `}>
                {msg.role === 'user'
                  ? <User size={14} className="text-white" />
                  : <Bot size={14} className="text-white" />
                }
              </div>

              {/* Bubble */}
              <div
                className={`
                  max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                  ${msg.role === 'user'
                    ? 'bg-[#0056D2] text-white rounded-br-md'
                    : 'bg-white/[0.07] text-gray-200 rounded-bl-md border border-white/[0.06]'
                  }
                `}
                dangerouslySetInnerHTML={{ __html: formatText(msg.content) }}
              />
            </div>
          ))}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                <Bot size={14} className="text-white" />
              </div>
              <div className="bg-white/[0.07] border border-white/[0.06] px-4 py-3 rounded-2xl rounded-bl-md">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Input Area ────────────────────────────────────── */}
        <div
          className="px-4 py-3 flex items-center gap-2"
          style={{
            background: '#0D1829',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          <input
            ref={inputRef}
            id="chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about budgeting, saving, investing..."
            className="
              flex-1 px-4 py-2.5 rounded-xl text-sm
              bg-white/[0.06] border border-white/[0.08]
              text-white placeholder-gray-500
              focus:outline-none focus:border-[#0056D2] focus:ring-1 focus:ring-[#0056D2]/50
              transition-all duration-200
            "
            disabled={isLoading}
          />
          <button
            id="chat-send-btn"
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className={`
              w-10 h-10 rounded-xl flex items-center justify-center
              transition-all duration-200
              ${input.trim() && !isLoading
                ? 'bg-[#0056D2] hover:bg-[#0047B3] text-white shadow-lg cursor-pointer'
                : 'bg-white/[0.05] text-gray-600 cursor-not-allowed'
              }
            `}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </>
  )
}
