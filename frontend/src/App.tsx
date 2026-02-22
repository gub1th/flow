import { format } from 'date-fns'
import { NotebookPen, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

const API_BASE = 'http://localhost:8000/thoughts'

interface Thought {
  id: string
  text: string
  timestamp: string
  embedding?: number[]
}

function App() {
  const [thoughts, setThoughts] = useState<Thought[]>([])
  const [input, setInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(API_BASE)
        if (!response.ok) throw new Error('Failed to load thoughts')
        const data = (await response.json()) as Thought[]
        setThoughts(data)
      } catch (error) {
        console.error('Error loading thoughts', error)
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  const chunkCount = useMemo(() => {
    return input
      .split('\n\n')
      .map(chunk => chunk.trim())
      .filter(Boolean).length
  }, [input])

  const handleSubmit = async () => {
    if (!input.trim()) return
    const chunks = input
      .split('\n\n')
      .map(chunk => chunk.trim())
      .filter(Boolean)
    if (chunks.length === 0) return

    setIsSaving(true)
    try {
      for (const chunk of chunks) {
        const response = await fetch(API_BASE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: chunk }),
        })
        if (!response.ok) continue
        const saved = (await response.json()) as Thought
        setThoughts(prev => [saved, ...prev])
      }
      setInput('')
    } catch (error) {
      console.error('Error saving thoughts', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#1c1c1f]">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-10 lg:flex-row">
        <aside className="lg:w-64">
          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            <NotebookPen size={18} />
            Notes
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-[#1c1c1f]">Thought capture</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Type freely like Apple Notes. Every blank double line splits distinct thoughts.
            We store the text, timestamp, and embedding behind the scenes.
          </p>
          <div className="mt-10 inline-flex items-center gap-3 rounded-full bg-white/70 px-4 py-2 text-sm text-slate-500 shadow-sm">
            <Sparkles size={16} /> {format(new Date(), 'EEEE, MMMM do')}
          </div>
        </aside>

        <main className="flex-1">
          <section className="rounded-3xl border border-black/5 bg-[#fffef8] p-6 shadow-[0_15px_60px_rgba(0,0,0,0.05)]">
            <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-[0.25em] text-slate-400">
              <span>New thought</span>
              {chunkCount > 1 && <span>{chunkCount} entries queued</span>}
            </div>
            <textarea
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  handleSubmit()
                }
              }}
              placeholder="Type like Apple Notes. Use two blank lines to split thoughts."
              className="h-40 w-full resize-none bg-transparent text-base leading-relaxed text-slate-900 outline-none"
            />
            <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
              <span>{isSaving ? 'Saving…' : '⌘ + Enter to save'}</span>
              <button
                onClick={handleSubmit}
                disabled={!input.trim() || isSaving}
                className="rounded-full bg-[#1c1c1f] px-6 py-2 text-sm font-medium text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isSaving ? 'Capturing' : 'Drop'}
              </button>
            </div>
          </section>

          <section className="mt-10 rounded-3xl border border-black/5 bg-[#fffdf7] p-6 shadow-[0_12px_40px_rgba(0,0,0,0.04)]">
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Timeline</div>
            <div className="mt-2 text-lg font-semibold text-[#1c1c1f]">Thoughts</div>

            <div className="mt-6 divide-y divide-slate-200/70">
              {isLoading && (
                <div className="py-6 text-sm text-slate-400">Loading thoughts…</div>
              )}

              {!isLoading && thoughts.length === 0 && (
                <div className="py-12 text-center text-sm text-slate-400">
                  No thoughts yet. Start typing above.
                </div>
              )}

              {thoughts.map(thought => (
                <article key={thought.id} className="py-6">
                  <div className="text-xs uppercase tracking-[0.4em] text-slate-400">
                    {format(new Date(thought.timestamp), 'MMM d • h:mm a')}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-[#1c1c1f]">
                    {thought.text}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
