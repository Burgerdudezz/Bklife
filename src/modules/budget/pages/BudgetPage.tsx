import { useEffect, useMemo, useState } from 'react'
import { budgetService } from '../services/budgetService'
import { useBudgetStore } from '../store/budgetStore'
import { centsToCurrency } from '../../../shared/utils/currency'

export const BudgetPage = () => {
  const { transactions, categories, loading, error, refresh } = useBudgetStore()
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [kind, setKind] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [goalCategoryId, setGoalCategoryId] = useState<number | null>(null)
  const [goalAmount, setGoalAmount] = useState('')
  const [goalName, setGoalName] = useState('')

  useEffect(() => {
    void refresh()
  }, [refresh])

  const selectedCategoryId = categoryId ?? categories[0]?.id ?? null
  const selectedGoalCategoryId = goalCategoryId ?? categories[0]?.id ?? null

  const total = useMemo(
    () =>
      transactions.reduce((acc, transaction) => {
        if (transaction.kind === 'income') {
          return acc + transaction.amount_cents
        }

        return acc - transaction.amount_cents
      }, 0),
    [transactions]
  )

  const submitTransaction = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedCategoryId || !amount) {
      return
    }

    await budgetService.createTransaction({
      categoryId: selectedCategoryId,
      kind,
      amountDollars: Number(amount),
      note
    })

    setAmount('')
    setNote('')
    await refresh()
  }

  const submitGoal = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedGoalCategoryId || !goalAmount) {
      return
    }

    await budgetService.setGoal(selectedGoalCategoryId, Number(goalAmount), goalName)
    setGoalAmount('')
    setGoalName('')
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
              <label htmlFor="budget-amount">Amount ($)</label>
              <input
                id="budget-amount"
                type="number"
                min="0"
                step="0.01"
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
          <h3>Set Category Goal</h3>
          <form className="form" onSubmit={(event) => void submitGoal(event)}>
            <div className="form-row">
              <label htmlFor="goal-category">Category</label>
              <select
                id="goal-category"
                value={selectedGoalCategoryId ?? ''}
                onChange={(event) => setGoalCategoryId(Number(event.target.value))}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="goal-amount">Target ($)</label>
              <input
                id="goal-amount"
                type="number"
                min="0"
                step="0.01"
                value={goalAmount}
                onChange={(event) => setGoalAmount(event.target.value)}
              />
            </div>
            <div className  ="form-row">
              <label htmlFor="goal-name">Goal Name</label>
              <input
              id="goal-name"
              type="text"
              value={goalName}
              onChange={(event) => setGoalName(event.target.value)}
              />
            </div>
            <button type="submit">Save Goal</button>
          </form>
          <p style={{ marginTop: '0.75rem' }}>Net balance: {centsToCurrency(total)}</p>
        </div>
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
                    {transaction.kind} · {centsToCurrency(transaction.amount_cents)} ·{' '}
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
    </section>
  )
}
