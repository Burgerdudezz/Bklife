import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { useDashboardStore } from '../store/dashboardStore'
import { centsToCurrency } from '../../../shared/utils/currency'

export const DashboardPage = () => {
  const { summary, loading, error, refresh } = useDashboardStore()

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <section className="page">
      <div className="page-header">
        <h2>Dashboard</h2>
        <button onClick={() => void refresh()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error ? <p>{error}</p> : null}
      {summary ? (
        <div className="grid-2">
          <div className="card">
            <h3>Today&apos;s Upcoming Events</h3>
            <ul className="list">
              {summary.upcomingEvents.length ? (
                summary.upcomingEvents.map((event) => (
                  <li key={event.id} className="list-item">
                    <div>
                      <strong>{event.title}</strong>
                      <p>{new Date(event.start_at).toLocaleString()}</p>
                    </div>
                    <small>{event.sync_status}</small>
                  </li>
                ))
              ) : (
                <li className="list-item">No upcoming events</li>
              )}
            </ul>
          </div>
          <div className="card">
            <h3>This Month&apos;s Budget</h3>
            <p>Spent: {centsToCurrency(summary.budget.spent)}</p>
            <p>Income: {centsToCurrency(summary.budget.income)}</p>
            <h3 style={{ marginTop: '0.75rem' }}>Today&apos;s Calories</h3>
            <p>
              {summary.calories.consumed} / {summary.calories.goal} kcal
            </p>
          </div>
          <div className="card">
            <h3>Quick Add</h3>
            <ul className="list">
              <li className="list-item">
                <Link to="/calendar">Add Event</Link>
              </li>
              <li className="list-item">
                <Link to="/budget">Add Transaction</Link>
              </li>
              <li className="list-item">
                <Link to="/calories">Add Food Entry</Link>
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <p>{loading ? 'Loading summary...' : 'No summary data yet.'}</p>
      )}
    </section>
  )
}
