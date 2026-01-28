import { format } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, Brain, Calendar, History, Layers, Plus, Sparkles, Target, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from './components/ui/button'
import { Card } from './components/ui/card'

interface Dump {
  id: string
  text: string
  timestamp: string
  suggestion?: {
    goal_title: string
    reason: string
  }
}

interface Goal {
  id: string
  title: string
  created_at: string
  status: 'backlog' | 'active' | 'archived'
}

function SectionHeader({ icon: Icon, title, description }: { icon: React.ElementType, title: string, description: string }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-1">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
          <Icon size={20} />
        </div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      </div>
      <p className="text-slate-500 text-sm ml-11">{description}</p>
    </div>
  )
}

function FocusMode({ onClose, onSave }: { onClose: () => void, onSave: (text: string) => void }) {
  const [input, setInput] = useState('')

  const handleSubmit = () => {
    if (input.trim()) {
      onSave(input)
      setInput('')
      onClose()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center">
              <Brain size={24} />
            </div>
            <h2 className="text-2xl font-light text-slate-800">What's on your mind?</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              handleSubmit()
            }
          }}
          placeholder="Start typing..."
          autoFocus
          className="w-full h-48 text-lg text-slate-800 placeholder:text-slate-400 border-none outline-none resize-none bg-transparent leading-relaxed"
        />

        <div className="flex justify-between items-center mt-6">
          <p className="text-sm text-slate-400">
            {input ? 'Press Cmd+Enter to save' : 'Everything else is hidden so you can focus'}
          </p>
          <Button
            onClick={handleSubmit}
            disabled={!input.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save Thought
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function App() {
  const [dumps, setDumps] = useState<Dump[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [backlogGoals, setBacklogGoals] = useState<Goal[]>([])
  const [currentSuggestion, setCurrentSuggestion] = useState<null | {
    goal_title: string
    reason: string
  }>(null)
  const [showFocusMode, setShowFocusMode] = useState(false)

  const handleSave = async (text: string) => {
    if (!text.trim()) return
    
    try {
      const dumpResponse = await fetch('http://localhost:8000/dumps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      })
      
      if (!dumpResponse.ok) {
        throw new Error('Failed to save dump')
      }
      
      const savedDump = await dumpResponse.json()
      
      const suggestResponse = await fetch('http://localhost:8000/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dump_text: text }),
      })
      
      if (suggestResponse.ok) {
        const suggestion = await suggestResponse.json()
        if (suggestion.goal_title) {
          setCurrentSuggestion(suggestion)
        }
      }
      
      const newDump: Dump = {
        id: savedDump.id,
        text,
        timestamp: savedDump.created_at
      }
      
      setDumps([newDump, ...dumps])
      
      loadGoals()
      
    } catch (error) {
      console.error('Error saving dump:', error)
      const newDump: Dump = {
        id: Date.now().toString(),
        text,
        timestamp: new Date().toISOString()
      }
      
      setDumps([newDump, ...dumps])
      
      setCurrentSuggestion({
        goal_title: "Improve public speaking skills",
        reason: "User expresses interest in self-improvement."
      })
    }
  }

  const handleAcceptSuggestion = async () => {
    if (!currentSuggestion) return
    
    try {
      const response = await fetch('http://localhost:8000/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: currentSuggestion.goal_title }),
      })
      
      if (response.ok) {
        const savedGoal = await response.json()
        setBacklogGoals([savedGoal, ...backlogGoals])
        setCurrentSuggestion(null)
        loadGoals()
      } else {
        throw new Error('Failed to create goal')
      }
    } catch (error) {
      console.error('Error creating goal:', error)
      const newGoal: Goal = {
        id: Date.now().toString(),
        title: currentSuggestion.goal_title,
        created_at: new Date().toISOString(),
        status: 'backlog'
      }
      
      setBacklogGoals([newGoal, ...backlogGoals])
      setCurrentSuggestion(null)
    }
  }

  const handleDenySuggestion = () => {
    setCurrentSuggestion(null)
  }

  const handleActivateGoal = async (goalId: string) => {
    try {
      const response = await fetch(`http://localhost:8000/goals/${goalId}/activate`, {
        method: 'PUT'
      })
      
      if (response.ok) {
        loadGoals()
      }
    } catch (error) {
      console.error('Error activating goal:', error)
    }
  }

  const handleArchiveGoal = async (goalId: string) => {
    try {
      const response = await fetch(`http://localhost:8000/goals/${goalId}/archive`, {
        method: 'PUT'
      })
      
      if (response.ok) {
        loadGoals()
      }
    } catch (error) {
      console.error('Error archiving goal:', error)
    }
  }

  const loadGoals = async () => {
    try {
      const [activeResponse, backlogResponse] = await Promise.all([
        fetch('http://localhost:8000/goals?status=active'),
        fetch('http://localhost:8000/goals?status=backlog')
      ])
      
      if (activeResponse.ok) {
        const activeData = await activeResponse.json()
        setGoals(activeData)
      }
      
      if (backlogResponse.ok) {
        const backlogData = await backlogResponse.json()
        setBacklogGoals(backlogData)
      }
    } catch (error) {
      console.error('Error loading goals:', error)
    }
  }

  const loadDumps = async () => {
    try {
      const response = await fetch('http://localhost:8000/dumps')
      if (response.ok) {
        const dumpsData = await response.json()
        setDumps(dumpsData)
      }
    } catch (error) {
      console.error('Error loading dumps:', error)
    }
  }

  useEffect(() => {
    loadGoals()
    loadDumps()
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      {/* Header / Nav */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Sparkles size={18} />
            </div>
            <h1 className="font-bold text-lg tracking-tight">Flow</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-slate-500">
              {format(new Date(), "EEEE, MMMM do")}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-10">

        {/* Backlog Section */}
        <section>
          <SectionHeader 
            icon={Layers} 
            title="Backlog" 
            description="Goals you've accepted but haven't started working on yet." 
          />
          <div className="space-y-4">
            {backlogGoals.length > 0 ? (
              backlogGoals.map(goal => (
                <Card key={goal.id} className="p-5 flex items-start justify-between group hover:border-indigo-200 transition-colors">
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{goal.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Calendar size={14} />
                        <span>
                          {(() => {
                            try {
                              return `Added ${format(new Date(goal.created_at), "MMM d, yyyy")}`
                            } catch {
                              return `Added ${new Date(goal.created_at).toLocaleDateString()}`
                            }
                          })()}
                        </span>
                    </div>
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => handleActivateGoal(goal.id)}
                    className="text-slate-400 hover:text-indigo-600 transition-colors opacity-0 group-hover:opacity-100 p-2"
                  >
                    <Plus size={20} />
                  </Button>
                </Card>
              ))
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center">
                <p className="text-slate-500">No goals in backlog yet</p>
              </div>
            )}
          </div>
        </section>

        {/* Active Goals Section */}
        <section>
          <SectionHeader 
            icon={Target} 
            title="Active Goals" 
            description="Goals you're currently working on." 
          />
          <div className="space-y-4">
            {goals.map(goal => (
              <Card key={goal.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-indigo-500">
                <div>
                  <h3 className="font-bold text-lg text-slate-900 mb-1">{goal.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md">
                        <Calendar size={14} />
                        {(() => {
                          try {
                            return `Started ${format(new Date(goal.created_at), "MMM d, yyyy")}`
                          } catch {
                            return `Started ${new Date(goal.created_at).toLocaleDateString()}`
                          }
                        })()}
                    </span>
                  </div>
                </div>
                <Button 
                  onClick={() => handleArchiveGoal(goal.id)}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Archive size={16} />
                  Archive
                </Button>
              </Card>
            ))}
            {goals.length === 0 && (
                 <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center">
                    <p className="text-slate-500">No active goals</p>
                </div>
            )}
          </div>
        </section>

        {/* Recent Dumps Section */}
        <section>
          <SectionHeader 
            icon={History} 
            title="Recent Dumps" 
            description="Your raw thought history." 
          />
          <div className="space-y-4">
            {dumps.map(dump => (
              <Card key={dump.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                <p className="text-slate-800 leading-relaxed mb-3 whitespace-pre-wrap">{dump.text}</p>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                    <span>
                      {(() => {
                        try {
                          return format(new Date(dump.timestamp), "h:mm a · MMM d, yyyy")
                        } catch {
                          return new Date(dump.timestamp).toLocaleString()
                        }
                      })()}
                    </span>
                </div>
              </Card>
            ))}
             {dumps.length === 0 && (
                 <div className="text-center p-8 text-slate-400">
                    No thoughts recorded yet.
                 </div>
            )}
          </div>
        </section>

      </main>

      {/* Floating Capture Button */}
      <button
        onClick={() => setShowFocusMode(true)}
        className="fixed bottom-8 right-8 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center group z-40"
      >
        <Plus size={24} className="group-hover:rotate-90 transition-transform" />
      </button>

      {/* Focus Mode Overlay */}
      <AnimatePresence>
        {showFocusMode && (
          <FocusMode onClose={() => setShowFocusMode(false)} onSave={handleSave} />
        )}
      </AnimatePresence>

      {/* Suggestion Card */}
      <AnimatePresence>
        {currentSuggestion && !showFocusMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-30"
          >
            <Card className="border-green-200 bg-green-50 p-6 max-w-md mx-auto shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                  <Target size={20} />
                </div>
                <h3 className="text-lg font-bold text-green-800">Suggested Goal</h3>
              </div>
              <h4 className="font-semibold text-lg text-slate-800 mb-2">{currentSuggestion.goal_title}</h4>
              <p className="text-sm text-slate-600 mb-4">{currentSuggestion.reason}</p>
              <div className="flex gap-2">
                <Button onClick={handleAcceptSuggestion} className="bg-green-600 hover:bg-green-700">
                  Accept
                </Button>
                <Button onClick={handleDenySuggestion} variant="outline">
                  Deny
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
