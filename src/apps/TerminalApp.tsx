import { useCallback, useEffect, useRef, useState } from 'react'
import { runCommand, tokenize, parseLine } from '../logic/terminal'
import { ROOT } from '../os/fs'

// Ensure referenced per task spec (runCommand internally uses tokenize/parseLine)
void tokenize
void parseLine

type Entry = { type: 'input' | 'output'; text: string; prompt?: string }

function displayPath(cwd: string): string {
  // Show ~ for home, ~/sub for children, else full path
  if (cwd === '/Users/garvit' || cwd === '/Macintosh HD/Users/garvit') return '~'
  if (cwd.startsWith('/Users/garvit/')) return '~' + cwd.slice('/Users/garvit'.length)
  if (cwd.startsWith('/Macintosh HD/Users/garvit/')) return '~' + cwd.slice('/Macintosh HD/Users/garvit'.length)
  return cwd
}

export default function TerminalApp() {
  const [cwd, setCwd] = useState('/Users/garvit')
  const [history, setHistory] = useState<Entry[]>([])
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [draft, setDraft] = useState('')
  const [showBanner, setShowBanner] = useState(true)

  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const focusInput = useCallback(() => {
    inputRef.current?.focus()
  }, [])

  // Auto-focus on mount and when cwd/history changes? just mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Scroll to bottom on new output
  useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [history, cwd])

  const prompt = `garvit@macbook-pro ${displayPath(cwd)} %`

  const handleSubmit = (line: string) => {
    const promptAtSubmit = prompt
    const trimmedForEmptyCheck = line.trim()
    setCommandHistory((prev) => [...prev, line])
    // Empty line: just echo prompt + empty, no command execution
    if (trimmedForEmptyCheck === '') {
      setHistory((prev) => [...prev, { type: 'input', text: line, prompt: promptAtSubmit }])
      setInput('')
      setHistoryIndex(-1)
      setDraft('')
      return
    }

    const result = runCommand(line, { cwd, fs: ROOT })

    if (result.clear) {
      setHistory([])
      setShowBanner(false)
      setInput('')
      setHistoryIndex(-1)
      setDraft('')
      return
    }

    // Build next history atomically
    setHistory((prev) => {
      const next: Entry[] = [...prev, { type: 'input', text: line, prompt: promptAtSubmit }]
      if (result.output) {
        next.push({ type: 'output', text: result.output })
      }
      return next
    })

    if (result.newCwd) {
      setCwd(result.newCwd)
    }

    if (result.openApp) {
      window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: result.openApp } }))
    }

    setInput('')
    setHistoryIndex(-1)
    setDraft('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const line = input
      handleSubmit(line)
      // keep focus
      requestAnimationFrame(() => inputRef.current?.focus())
      return
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const commands = commandHistory
      if (commands.length === 0) return
      if (historyIndex === -1) {
        // save draft
        setDraft(input)
        const idx = commands.length - 1
        setHistoryIndex(idx)
        setInput(commands[idx] ?? '')
      } else {
        const idx = Math.max(0, historyIndex - 1)
        setHistoryIndex(idx)
        setInput(commands[idx] ?? '')
      }
      // move cursor to end after state update
      requestAnimationFrame(() => {
        const el = inputRef.current
        if (el) {
          const len = el.value.length
          el.setSelectionRange(len, len)
        }
      })
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex === -1) return
      const commands = commandHistory
      if (historyIndex === commands.length - 1) {
        setHistoryIndex(-1)
        setInput(draft)
      } else {
        const idx = historyIndex + 1
        setHistoryIndex(idx)
        setInput(commands[idx] ?? '')
      }
      requestAnimationFrame(() => {
        const el = inputRef.current
        if (el) {
          const len = el.value.length
          el.setSelectionRange(len, len)
        }
      })
      return
    }

    // Any other key resets history navigation index but preserves draft?
    // If user types while navigating, exit history browse
    if (historyIndex !== -1 && e.key.length === 1) {
      // they are typing a printable char while browsing — exit browse but keep current input as edited
      // We keep historyIndex until next Enter? Actually typical shell keeps browsing until Enter or navigation.
      // For simplicity, don't auto-reset; let Arrow keys handle it.
    }
  }

  return (
    <div
      ref={scrollRef}
      className="terminal thin-scroll"
      onClick={focusInput}
      style={{
        height: '100%',
        background: 'rgba(28,28,30,0.98)',
        color: '#d6d6d8',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: 12,
        lineHeight: '1.45',
        padding: '10px 12px',
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        cursor: 'text',
      }}
      role="region"
      aria-label="Terminal"
    >
      {/* Welcome banner when empty */}
      {showBanner && history.length === 0 && (
        <div style={{ color: '#8e8e93', marginBottom: 6, whiteSpace: 'pre-wrap' }}>
          {`Last login: ${new Date().toLocaleString()} on ttys000\nType 'help' for available commands.`}
        </div>
      )}

      {history.map((entry, idx) => {
        if (entry.type === 'input') {
          const displayPrompt = entry.prompt ?? prompt
          return (
            <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              <span style={{ color: '#4ade80', flexShrink: 0 }}>{displayPrompt}</span>
              <span style={{ color: '#ffffff' }}>{entry.text}</span>
            </div>
          )
        }
        // output
        return (
          <pre
            key={idx}
            style={{
              margin: 0,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              color: '#d6d6d8',
              fontFamily: 'inherit',
              fontSize: 12,
              lineHeight: '1.45',
            }}
          >
            {entry.text}
          </pre>
        )
      })}

      {/* Current input line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <span style={{ color: '#4ade80', flexShrink: 0, whiteSpace: 'nowrap' }}>{prompt}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            // if user edits while browsing, we keep historyIndex? The edited value becomes what will be submitted
            // Optionally reset draft? Keep as is
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Terminal input"
          style={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#ffffff',
            caretColor: '#d6d6d8',
            fontFamily: 'inherit',
            fontSize: 12,
            lineHeight: '1.45',
            padding: 0,
            margin: 0,
          }}
        />
        {/* Blinking block cursor fallback when input is empty and focused — visual hint */}
        <span
          aria-hidden
          className="terminal-cursor"
          style={{
            display: input.length === 0 ? 'inline-block' : 'none',
            width: 7,
            height: 14,
            background: '#d6d6d8',
            marginLeft: -4,
            opacity: 0.9,
            animation: 'terminal-blink 1s step-end infinite',
            flexShrink: 0,
          }}
        />
      </div>

      <style>{`
        @keyframes terminal-blink {
          0%, 50% { opacity: 1; }
          50.01%, 100% { opacity: 0; }
        }
        .terminal-cursor {
          vertical-align: middle;
        }
        .terminal ::selection {
          background: rgba(255,255,255,0.2);
        }
      `}</style>
    </div>
  )
}
