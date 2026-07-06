import { useEffect, useMemo, useState } from 'react'
import { calorieService } from '../services/calorieService'
import { useCalorieStore } from '../store/calorieStore'

export const CaloriesPage = () => {
  const { entries, loading, error, refresh } = useCalorieStore()
  const [foodName, setFoodName] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [goal, setGoal] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    void refresh()
  }, [refresh])

  const totals = useMemo(
    () =>
      entries.reduce(
        (acc, entry) => {
          acc.calories += entry.calories
          acc.protein += entry.protein ?? 0
          acc.carbs += entry.carbs ?? 0
          acc.fat += entry.fat ?? 0
          return acc
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [entries]
  )

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) {
      return entries
    }

    return entries.filter((entry) => entry.food_name.toLowerCase().includes(query))
  }, [entries, search])

  const submitEntry = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!foodName.trim() || !calories) {
      return
    }

    await calorieService.createEntry({
      foodName,
      calories: Number(calories),
      protein: protein ? Number(protein) : undefined,
      carbs: carbs ? Number(carbs) : undefined,
      fat: fat ? Number(fat) : undefined
    })

    setFoodName('')
    setCalories('')
    setProtein('')
    setCarbs('')
    setFat('')
    await refresh()
  }

  const submitGoal = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!goal) {
      return
    }

    await calorieService.setDailyGoal(Number(goal))
    setGoal('')
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>Calories</h2>
        <button onClick={() => void refresh()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error ? <p>{error}</p> : null}

      <div className="grid-2">
        <div className="card">
          <h3>Add Food Entry</h3>
          <form className="form" onSubmit={(event) => void submitEntry(event)}>
            <div className="form-row">
              <label htmlFor="food-name">Food Name</label>
              <input id="food-name" value={foodName} onChange={(event) => setFoodName(event.target.value)} />
            </div>
            <div className="form-row">
              <label htmlFor="food-calories">Calories</label>
              <input
                id="food-calories"
                type="number"
                min="0"
                value={calories}
                onChange={(event) => setCalories(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="food-protein">Protein (g)</label>
              <input
                id="food-protein"
                type="number"
                min="0"
                step="0.1"
                value={protein}
                onChange={(event) => setProtein(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="food-carbs">Carbs (g)</label>
              <input
                id="food-carbs"
                type="number"
                min="0"
                step="0.1"
                value={carbs}
                onChange={(event) => setCarbs(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="food-fat">Fat (g)</label>
              <input
                id="food-fat"
                type="number"
                min="0"
                step="0.1"
                value={fat}
                onChange={(event) => setFat(event.target.value)}
              />
            </div>
            <button type="submit">Save Entry</button>
          </form>
        </div>

        <div className="card">
          <h3>Goal + Summary</h3>
          <form className="form" onSubmit={(event) => void submitGoal(event)}>
            <div className="form-row">
              <label htmlFor="daily-goal">Daily Calorie Goal</label>
              <input
                id="daily-goal"
                type="number"
                min="0"
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
              />
            </div>
            <button type="submit">Save Goal</button>
          </form>
          <p style={{ marginTop: '0.75rem' }}>Calories: {totals.calories}</p>
          <p>
            Macros (P/C/F): {totals.protein.toFixed(1)} / {totals.carbs.toFixed(1)} / {totals.fat.toFixed(1)}
          </p>
          <div className="form-row" style={{ marginTop: '0.75rem' }}>
            <label htmlFor="food-search">Search</label>
            <input
              id="food-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search entries"
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Entries</h3>
        <ul className="list">
          {filteredEntries.length ? (
            filteredEntries.map((entry) => (
              <li key={entry.id} className="list-item">
                <div>
                  <strong>{entry.food_name}</strong>
                  <p>
                    {entry.calories} kcal · {new Date(entry.consumed_at).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    void calorieService.deleteEntry(entry.id).then(async () => {
                      await refresh()
                    })
                  }
                >
                  Delete
                </button>
              </li>
            ))
          ) : (
            <li className="list-item">No entries yet</li>
          )}
        </ul>
      </div>
    </section>
  )
}
