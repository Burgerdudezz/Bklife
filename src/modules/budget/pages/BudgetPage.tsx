import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { budgetService } from '../services/budgetService'
import {
  calculateMonthlyProjection,
  summarizeTransactionsForMonth
} from '../services/budgetProjection'
import { useBudgetStore } from '../store/budgetStore'
import { vndToCurrency } from '../../../shared/utils/currency'
import type { SavingGoal } from '../types/budget.types'
import './BudgetPage.css'

type GoalAction = 'contribute' | 'withdraw'

export const BudgetPage = () => {
  const { transactions, savingGoals, categories, loading, error, refresh } = useBudgetStore()
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [kind, setKind] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [goalAmount, setGoalAmount] = useState('')
  const [goalName, setGoalName] = useState('')
  const [goalTargetDate, setGoalTargetDate] = useState('')
  const [activeGoal, setActiveGoal] = useState<SavingGoal | null>(null)
  const [goalAction, setGoalAction] = useState<GoalAction>('contribute')
  const [contributionAmount, setContributionAmount] = useState('')
  const [contributionNote, setContributionNote] = useState('')
  const [contributionError, setContributionError] = useState<string | null>(null)
  const [now, setNow] = useState(() => dayjs())

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const updatePeriod = window.setInterval(() => {
      setNow(dayjs())
    }, 60_000)

    return () => window.clearInterval(updatePeriod)
  }, [])

  const selectedCategoryId = categoryId ?? categories[0]?.id ?? null

  const total = useMemo(
    () =>
      transactions.reduce((acc, transaction) => {
        if (transaction.kind === 'income') {
          return acc + transaction.amount_vnd
        }

        return acc - transaction.amount_vnd
      }, 0),
    [transactions]
  )
  const allocatedSavings = useMemo(
    () => savingGoals.reduce((sum, goal) => sum + goal.currentVnd, 0),
    [savingGoals]
  )
  const availableBalance = total - allocatedSavings
  const currentMonthKey = now.format('YYYY-MM')
  const currentMonthLabel = now.format('MMMM YYYY')
  const monthlySummary = useMemo(
    () => summarizeTransactionsForMonth(transactions, currentMonthKey),
    [currentMonthKey, transactions]
  )
  const primaryGoal = savingGoals.find((goal) => goal.status === 'active') ?? null
  const monthlyProjection = useMemo(
    () =>
      calculateMonthlyProjection({
        expectedMonthlyIncomeVnd: monthlySummary.incomeVnd,
        desiredMoneyBufferVnd: 0,
        currentSavingsVnd: primaryGoal?.currentVnd ?? 0,
        savingsGoalVnd: primaryGoal?.targetVnd ?? 0,
        currentExpensesVnd: monthlySummary.expensesVnd,
        elapsedDays: now.date(),
        daysInMonth: now.daysInMonth()
      }),
    [monthlySummary, now, primaryGoal]
  )

  const submitTransaction = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedCategoryId || !amount) {
      return
    }

    await budgetService.createTransaction({
      categoryId: selectedCategoryId,
      kind,
      amountVnd: Number(amount),
      note
    })

    setAmount('')
    setNote('')
    await refresh()
  }

  const submitSavingGoal = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!goalName.trim() || Number(goalAmount) <= 0) {
      return
    }

    await budgetService.createSavingGoal({
      name: goalName,
      targetVnd: Number(goalAmount),
      targetDate: goalTargetDate || null,
      priority: 0
    })

    setGoalName('')
    setGoalAmount('')
    setGoalTargetDate('')
    await refresh()
  }

  const openGoalAction = (goal: SavingGoal, action: GoalAction) => {
    setActiveGoal(goal)
    setGoalAction(action)
    setContributionAmount('')
    setContributionNote('')
    setContributionError(null)
  }

  const closeGoalAction = () => {
    setActiveGoal(null)
    setContributionError(null)
  }

  const submitGoalAction = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!activeGoal || Number(contributionAmount) <= 0) {
      return
    }

    setContributionError(null)
    try {
      await budgetService.createSavingContribution({
        goalId: activeGoal.id,
        action: goalAction,
        amountVnd: Number(contributionAmount),
        note: contributionNote
      })
      closeGoalAction()
      await refresh()
    } catch (error) {
      setContributionError(error instanceof Error ? error.message : 'Could not update the goal')
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>Budget</h2>
        <button onClick={() => void refresh()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error ? <p>{error}</p> : null}

      <section className="card budget-overview" aria-labelledby="budget-overview-title">
        <div className="budget-overview-heading">
          <div>
            <h3 id="budget-overview-title">Monthly Overview</h3>
            <p>{currentMonthLabel}</p>
          </div>
          <small>Based on income and spending recorded so far this month</small>
        </div>

        <div className="budget-metrics">
          <div className="budget-metric">
            <span>Income</span>
            <strong>{vndToCurrency(monthlySummary.incomeVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Expenses</span>
            <strong>{vndToCurrency(monthlySummary.expensesVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Monthly net</span>
            <strong>{vndToCurrency(monthlySummary.netVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Projected spending</span>
            <strong>{vndToCurrency(monthlyProjection.projectedSpendingVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Average per day</span>
            <strong>{vndToCurrency(monthlyProjection.averageDailySpendingVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Safe daily spending</span>
            <strong>{vndToCurrency(monthlyProjection.safeDailyExpenditureVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>Projected surplus</span>
            <strong>{vndToCurrency(monthlyProjection.projectedSurplusVnd)}</strong>
          </div>
          <div className="budget-metric">
            <span>{primaryGoal ? `Goal: ${primaryGoal.name}` : 'Savings goal'}</span>
            <strong>
              {primaryGoal
                ? monthlyProjection.estimatedMonthsToGoal === null
                  ? 'No surplus yet'
                  : monthlyProjection.estimatedMonthsToGoal === 0
                    ? 'Goal reached'
                    : `${monthlyProjection.estimatedMonthsToGoal} month${
                        monthlyProjection.estimatedMonthsToGoal === 1 ? '' : 's'
                      }`
                : 'No active goal'}
            </strong>
            {primaryGoal ? (
              <small>{vndToCurrency(monthlyProjection.distanceToGoalVnd)} remaining</small>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid-2">
        <div className="card">
          <h3>Add Transaction</h3>
          <form className="form" onSubmit={(event) => void submitTransaction(event)}>
            <div className="form-row">
              <label htmlFor="budget-kind">Type</label>
              <select
                id="budget-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value as 'income' | 'expense')}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="budget-category">Category</label>
              <select
                id="budget-category"
                value={selectedCategoryId ?? ''}
                onChange={(event) => setCategoryId(Number(event.target.value))}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="budget-amount">Amount (VND)</label>
              <input
                id="budget-amount"
                type="number"
                min="0"
                step="1000"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="budget-note">Note</label>
              <input id="budget-note" value={note} onChange={(event) => setNote(event.target.value)} />
            </div>
            <button type="submit">Save Transaction</button>
          </form>
        </div>
        <div className="card">
          <h3>Create Savings Goal</h3>
          <form className="form" onSubmit={(event) => void submitSavingGoal(event)}>
            <div className="form-row">
              <label htmlFor="goal-name">Goal Name</label>
              <input
                id="goal-name"
                type="text"
                value={goalName}
                onChange={(event) => setGoalName(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="goal-amount">Target (VND)</label>
              <input
                id="goal-amount"
                type="number"
                min="0"
                step="1000"
                value={goalAmount}
                onChange={(event) => setGoalAmount(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label htmlFor="goal-target-date">Target Date (optional)</label>
              <input
                id="goal-target-date"
                type="date"
                value={goalTargetDate}
                onChange={(event) => setGoalTargetDate(event.target.value)}
              />
            </div>
            <button type="submit">Create Goal</button>
          </form>
          <p style={{ marginTop: '0.75rem' }}>Net balance: {vndToCurrency(total)}</p>
          <p>Available after savings: {vndToCurrency(availableBalance)}</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Current Goals</h3>
        <ul className="list">
          {savingGoals.length ? (
            savingGoals.map((goal) => (
              <li key={goal.id} className="list-item goal-list-item">
                <div className="goal-heading">
                  <strong>{goal.name}</strong>
                  <span>{goal.status}</span>
                </div>
                <div className="goal-progress-label">
                  <span>
                    {vndToCurrency(goal.currentVnd)} / {vndToCurrency(goal.targetVnd)}
                  </span>
                  <span>
                    {Math.min(100, Math.round((goal.currentVnd / goal.targetVnd) * 100))}%
                  </span>
                </div>
                <div className="goal-progress" aria-hidden="true">
                  <div
                    className="goal-progress-fill"
                    style={{
                      width: `${Math.min(100, (goal.currentVnd / goal.targetVnd) * 100)}%`
                    }}
                  />
                </div>
                <small>
                  {goal.targetDate ? `Target date: ${goal.targetDate}` : 'No target date'}
                </small>
                <div className="goal-actions">
                  <button type="button" onClick={() => openGoalAction(goal, 'contribute')}>
                    Add Money
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={goal.currentVnd <= 0}
                    onClick={() => openGoalAction(goal, 'withdraw')}
                  >
                    Withdraw
                  </button>
                </div>
              </li>
            ))
          ) : (
            <li className="list-item">No savings goals yet</li>
          )}
        </ul>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Transactions</h3>
        <ul className="list">
          {transactions.length ? (
            transactions.map((transaction) => (
              <li key={transaction.id} className="list-item">
                <div>
                  <strong>{transaction.category_name ?? 'Uncategorized'}</strong>
                  <p>
                    {transaction.kind} · {vndToCurrency(transaction.amount_vnd)} ·{' '}
                    {new Date(transaction.occurred_at).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    void budgetService.deleteTransaction(transaction.id).then(async () => {
                      await refresh()
                    })
                  }
                >
                  Delete
                </button>
              </li>
            ))
          ) : (
            <li className="list-item">No transactions yet</li>
          )}
        </ul>
      </div>

      {activeGoal ? (
        <div className="budget-dialog-backdrop" role="presentation" onMouseDown={closeGoalAction}>
          <section
            className="budget-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="goal-action-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h3 id="goal-action-title">
              {goalAction === 'contribute' ? 'Add Money' : 'Withdraw Money'}
            </h3>
            <p className="budget-dialog-summary">
              {activeGoal.name} /{' '}
              {goalAction === 'contribute'
                ? `${vndToCurrency(availableBalance)} available`
                : `${vndToCurrency(activeGoal.currentVnd)} saved`}
            </p>
            <form className="form" onSubmit={(event) => void submitGoalAction(event)}>
              <div className="form-row">
                <label htmlFor="contribution-amount">Amount (VND)</label>
                <input
                  id="contribution-amount"
                  type="number"
                  min="1000"
                  step="1000"
                  max={goalAction === 'contribute' ? availableBalance : activeGoal.currentVnd}
                  value={contributionAmount}
                  autoFocus
                  onChange={(event) => setContributionAmount(event.target.value)}
                />
              </div>
              <div className="form-row">
                <label htmlFor="contribution-note">Note (optional)</label>
                <input
                  id="contribution-note"
                  value={contributionNote}
                  onChange={(event) => setContributionNote(event.target.value)}
                />
              </div>
              {contributionError ? <p>{contributionError}</p> : null}
              <div className="dialog-actions">
                <button type="button" className="secondary" onClick={closeGoalAction}>
                  Cancel
                </button>
                <button type="submit">
                  {goalAction === 'contribute' ? 'Add Money' : 'Withdraw'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  )
}
