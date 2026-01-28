import { format } from 'date-fns'
import { Archive, Brain, Calendar, History, Layers, Plus, Save, Sparkles, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from './components/ui/button'
import { Card } from './components/ui/card'
import { Textarea } from './components/ui/textarea'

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

function App() {
  const [dumpText, setDumpText] = useState('')
  const [dumps, setDumps] = useState<Dump[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [backlogGoals, setBacklogGoals] = useState<Goal[]>([])
  const [currentSuggestion, setCurrentSuggestion] = useState<null | {
    goal_title: string
    reason: string
  }>(null)

  const handleSave = async () => {
    if (!dumpText.trim()) return
    
    try {
      const dumpResponse = await fetch('http://localhost:8000/dumps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: dumpText }),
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
        body: JSON.stringify({ dump_text: dumpText }),
      })
      
      if (suggestResponse.ok) {
        const suggestion = await suggestResponse.json()
        if (suggestion.goal_title) {
          setCurrentSuggestion(suggestion)
        }
      }
      
      const newDump: Dump = {
        id: savedDump.id,
        text: dumpText,
        timestamp: savedDump.created_at
      }
      
      setDumps([newDump, ...dumps])
      setDumpText('')
      
      loadGoals()
      
    } catch (error) {
      console.error('Error saving dump:', error)
      const newDump: Dump = {
        id: Date.now().toString(),
        text: dumpText,
        timestamp: new Date().toISOString()
      }
      
      setDumps([newDump, ...dumps])
      setDumpText('')
      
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
          <div className="text-sm text-slate-500">
            {format(new Date(), "EEEE, MMMM do")}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-10">
        
        {/* Thought Dump Section */}
        <section>
          <SectionHeader 
            icon={Brain} 
            title="Thought Dump" 
            description="Pour your raw thoughts here. No filtering, no judgment." 
          />
          <Card className="p-1">
            <Textarea
              value={dumpText}
              onChange={(e) => setDumpText(e.target.value)}
              placeholder="Dump your thoughts here..."
              className="min-h-[180px] p-5 text-lg placeholder:text-slate-400 border-none outline-none resize-none bg-transparent"
            />
            <div className="bg-slate-50 border-t border-slate-100 p-3 flex justify-end">
              <Button
                onClick={handleSave}
                disabled={!dumpText.trim()}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md active:scale-95"
              >
                <Save size={18} />
                Save Dump
              </Button>
            </div>
          </Card>
        </section>

        {currentSuggestion && (
          <Card className="border-green-200 bg-green-50 p-6">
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
        )}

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
    </div>
  )
}

export default App
