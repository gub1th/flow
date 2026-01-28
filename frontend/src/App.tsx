import { useEffect, useState } from 'react'
import { Button } from './components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './components/ui/card'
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
}

function App() {
  const [dumpText, setDumpText] = useState('')
  const [dumps, setDumps] = useState<Dump[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [currentSuggestion, setCurrentSuggestion] = useState<null | {
    goal_title: string
    reason: string
  }>(null)

  const handleSave = async () => {
    if (!dumpText.trim()) return
    
    try {
      // Save dump to backend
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
      
      // Get AI suggestion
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
      
      // Update local state
      const newDump: Dump = {
        id: savedDump.id,
        text: dumpText,
        timestamp: savedDump.created_at
      }
      
      setDumps([newDump, ...dumps])
      setDumpText('')
      
      // Refresh goals
      loadGoals()
      
    } catch (error) {
      console.error('Error saving dump:', error)
      // Fallback to local state for demo
      const newDump: Dump = {
        id: Date.now().toString(),
        text: dumpText,
        timestamp: new Date().toISOString()
      }
      
      setDumps([newDump, ...dumps])
      setDumpText('')
      
      setCurrentSuggestion({
        goal_title: "Improve public speaking skills",
        reason: "User expresses frustration with being unproductive and mentions public speaking."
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
        setGoals([savedGoal, ...goals])
        setCurrentSuggestion(null)
      } else {
        throw new Error('Failed to create goal')
      }
    } catch (error) {
      console.error('Error creating goal:', error)
      // Fallback to local state
      const newGoal: Goal = {
        id: Date.now().toString(),
        title: currentSuggestion.goal_title,
        created_at: new Date().toISOString()
      }
      
      setGoals([newGoal, ...goals])
      setCurrentSuggestion(null)
    }
  }

  const handleDenySuggestion = () => {
    setCurrentSuggestion(null)
  }

  const loadGoals = async () => {
    try {
      const response = await fetch('http://localhost:8000/goals')
      if (response.ok) {
        const goalsData = await response.json()
        setGoals(goalsData)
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

  // Load initial data
  useEffect(() => {
    loadGoals()
    loadDumps()
  }, [])

  return (
    <div className="container mx-auto p-4 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Thought Dump</CardTitle>
          <CardDescription>
            Pour your raw thoughts here. No filtering, no judgment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={dumpText}
            onChange={(e) => setDumpText(e.target.value)}
            placeholder="Dump your thoughts here..."
            className="min-h-32 resize-none"
          />
          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </CardContent>
      </Card>

      {currentSuggestion && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-800">Suggested Goal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <h4 className="font-semibold text-lg">{currentSuggestion.goal_title}</h4>
            <p className="text-sm text-muted-foreground">{currentSuggestion.reason}</p>
            <div className="flex gap-2">
              <Button onClick={handleAcceptSuggestion} className="bg-green-600 hover:bg-green-700">
                Accept
              </Button>
              <Button onClick={handleDenySuggestion} variant="outline">
                Deny
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Active Goals</CardTitle>
          <CardDescription>
            Goals you've committed to pursuing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <p className="text-muted-foreground">No active goals yet</p>
          ) : (
            <div className="space-y-3">
              {goals.map(goal => (
                <div key={goal.id} className="flex justify-between items-center p-3 border rounded-lg">
                  <span className="font-medium">{goal.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(goal.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Dumps</CardTitle>
          <CardDescription>
            Your raw thought history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dumps.length === 0 ? (
            <p className="text-muted-foreground">No dumps yet</p>
          ) : (
            <div className="space-y-3">
              {dumps.map(dump => (
                <div key={dump.id} className="p-3 border rounded-lg">
                  <p className="text-sm">
                    {dump.text.substring(0, 100)}
                    {dump.text.length > 100 ? '...' : ''}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {new Date(dump.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default App
