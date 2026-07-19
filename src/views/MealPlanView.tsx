import { useMemo, useState } from 'react'
import { useApp, useAppData } from '../context/AppContext'
import { dayMacros, mealMacros, round1, rowMacros } from '../lib/macros'
import type { DayPlan, Meal, MealFoodRow } from '../types'
import { uid } from '../types'

function slotsFor(meal: Meal): (MealFoodRow | null)[] {
  const slots: (MealFoodRow | null)[] = [...meal.foods]
  while (slots.length < meal.rowSlots) slots.push(null)
  return slots.slice(0, Math.max(meal.rowSlots, meal.foods.length))
}

export function MealPlanView() {
  const data = useAppData()
  const { patchData } = useApp()
  const [showFoodDb, setShowFoodDb] = useState(false)

  const updatePlan = (planId: string, fn: (p: DayPlan) => DayPlan) => {
    patchData((prev) => ({
      ...prev,
      dayPlans: prev.dayPlans.map((p) => (p.id === planId ? fn(p) : p)),
    }))
  }

  const addDayType = () => {
    const name = prompt('Day type name?', 'HIGH DAY')
    if (!name) return
    const plan: DayPlan = {
      id: uid(),
      name: name.toUpperCase(),
      targets: {
        calories: data.goals.calories,
        protein: data.goals.protein,
        carbs: data.goals.carbs,
        fats: data.goals.fats,
      },
      meals: [{ id: uid(), name: '1', foods: [], rowSlots: 8, order: 0 }],
    }
    patchData((prev) => ({ ...prev, dayPlans: [...prev.dayPlans, plan] }))
  }

  return (
    <div className="mealplan-page">
      <h1 className="page-title">Meal Plan</h1>

      <div className="toolbar">
        <button type="button" className="btn primary sm" onClick={addDayType}>
          + Day type
        </button>
        <button type="button" className="btn sm" onClick={() => setShowFoodDb((v) => !v)}>
          Food database
        </button>
        <span className="hint">Rename headers · edit foods · totals update live</span>
      </div>

      <div className="mealplan-columns">
        {data.dayPlans.map((plan) => (
          <DayPlanColumn key={plan.id} plan={plan} onUpdate={(fn) => updatePlan(plan.id, fn)} />
        ))}
      </div>

      {showFoodDb && <FoodDatabase />}
    </div>
  )
}

function DayPlanColumn({
  plan,
  onUpdate,
}: {
  plan: DayPlan
  onUpdate: (fn: (p: DayPlan) => DayPlan) => void
}) {
  const data = useAppData()
  const { patchData } = useApp()
  const planned = useMemo(() => dayMacros(plan.meals, data.foods), [plan.meals, data.foods])

  const addMeal = () => {
    onUpdate((p) => ({
      ...p,
      meals: [
        ...p.meals,
        {
          id: uid(),
          name: String(p.meals.length + 1),
          foods: [],
          rowSlots: 8,
          order: p.meals.length,
        },
      ],
    }))
  }

  const removePlan = () => {
    if (!confirm('Delete this day type?')) return
    patchData((prev) => ({
      ...prev,
      dayPlans: prev.dayPlans.filter((d) => d.id !== plan.id),
    }))
  }

  const duplicatePlan = () => {
    const copy: DayPlan = {
      ...structuredClone(plan),
      id: uid(),
      name: `${plan.name} COPY`,
      meals: plan.meals.map((m) => ({
        ...m,
        id: uid(),
        foods: m.foods.map((f) => ({ ...f, id: uid() })),
      })),
    }
    patchData((prev) => ({ ...prev, dayPlans: [...prev.dayPlans, copy] }))
  }

  const diff = {
    kcal: planned.kcal - plan.targets.calories,
    p: planned.p - plan.targets.protein,
    c: planned.c - plan.targets.carbs,
    f: planned.f - plan.targets.fats,
  }

  return (
    <div className="day-plan-panel">
      <div className="day-plan-banner">
        <input
          value={plan.name}
          onChange={(e) => onUpdate((p) => ({ ...p, name: e.target.value }))}
          aria-label="Day type name"
        />
      </div>

      <table className="mp-table">
        <thead>
          <tr>
            <th style={{ width: 48 }}>Meal</th>
            <th>Food source</th>
            <th style={{ width: 64 }}>Qty</th>
            <th style={{ width: 48 }}>C</th>
            <th style={{ width: 48 }}>P</th>
            <th style={{ width: 48 }}>F</th>
            <th style={{ width: 56 }}>Kcal</th>
          </tr>
        </thead>
        <tbody>
          {[...plan.meals]
            .sort((a, b) => a.order - b.order)
            .map((meal) => (
              <MealBlock
                key={meal.id}
                meal={meal}
                onUpdate={onUpdate}
              />
            ))}
        </tbody>
      </table>

      <div className="mp-targets">
        <span>Targets:</span>
        {(
          [
            ['calories', 'kcal'],
            ['protein', 'P'],
            ['carbs', 'C'],
            ['fats', 'F'],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="number"
              value={plan.targets[key]}
              onChange={(e) =>
                onUpdate((p) => ({
                  ...p,
                  targets: { ...p.targets, [key]: Number(e.target.value) || 0 },
                }))
              }
            />
          </label>
        ))}
        <button type="button" className="btn sm" onClick={addMeal}>
          + Meal
        </button>
        <button type="button" className="btn sm" onClick={duplicatePlan}>
          Duplicate
        </button>
        <button type="button" className="btn sm" onClick={removePlan}>
          Delete
        </button>
      </div>

      <div className="mp-diff">
        Planned <strong>{round1(planned.kcal)}</strong> kcal · P {round1(planned.p)} · C{' '}
        {round1(planned.c)} · F {round1(planned.f)}
        <br />
        vs target — Δ kcal {diff.kcal > 0 ? '+' : ''}
        {round1(diff.kcal)} · P {diff.p > 0 ? '+' : ''}
        {round1(diff.p)} · C {diff.c > 0 ? '+' : ''}
        {round1(diff.c)} · F {diff.f > 0 ? '+' : ''}
        {round1(diff.f)}
      </div>
    </div>
  )
}

function MealBlock({
  meal,
  onUpdate,
}: {
  meal: Meal
  onUpdate: (fn: (p: DayPlan) => DayPlan) => void
}) {
  const data = useAppData()
  const slots = slotsFor(meal)
  const totals = mealMacros(meal, data.foods)
  const mealRows = Math.max(slots.length, 1)

  const patchMeal = (fn: (m: Meal) => Meal) => {
    onUpdate((p) => ({
      ...p,
      meals: p.meals.map((m) => (m.id === meal.id ? fn(m) : m)),
    }))
  }

  const setSlot = (index: number, foodId: string) => {
    patchMeal((m) => {
      const foods = [...m.foods]
      if (index < foods.length) {
        foods[index] = { ...foods[index]!, foodId }
      } else {
        foods.push({ id: uid(), foodId, quantity: foodId ? 100 : 0 })
      }
      return { ...m, foods: foods.filter((f) => f.foodId) }
    })
  }

  const setQty = (index: number, quantity: number) => {
    patchMeal((m) => {
      const foods = [...m.foods]
      if (!foods[index]) return m
      foods[index] = { ...foods[index]!, quantity }
      return { ...m, foods }
    })
  }

  const clearSlot = (index: number) => {
    patchMeal((m) => ({
      ...m,
      foods: m.foods.filter((_, i) => i !== index),
    }))
  }

  const moveMeal = (dir: -1 | 1) => {
    onUpdate((p) => {
      const meals = [...p.meals].sort((a, b) => a.order - b.order)
      const i = meals.findIndex((m) => m.id === meal.id)
      const j = i + dir
      if (j < 0 || j >= meals.length) return p
      const tmp = meals[i]!.order
      meals[i] = { ...meals[i]!, order: meals[j]!.order }
      meals[j] = { ...meals[j]!, order: tmp }
      return { ...p, meals }
    })
  }

  return (
    <>
      {slots.map((row, i) => {
        const food = row ? data.foods.find((f) => f.id === row.foodId) : undefined
        const m = row ? rowMacros(food, row) : null
        const isEmpty = !row
        return (
          <tr key={`${meal.id}-${i}`} className={isEmpty ? 'empty' : i % 2 ? 'row-b' : 'row-a'}>
            {i === 0 && (
              <td className="mp-meal-num" rowSpan={mealRows}>
                <input
                  className="mp-cell-input"
                  style={{ fontWeight: 800, fontSize: '1.2rem', fontFamily: 'inherit' }}
                  value={meal.name}
                  onChange={(e) => patchMeal((m) => ({ ...m, name: e.target.value }))}
                  title="Rename meal"
                />
                <input
                  className="mp-cell-input"
                  style={{ fontSize: '0.55rem', color: '#666' }}
                  value={meal.subtitle ?? ''}
                  placeholder="label"
                  onChange={(e) =>
                    patchMeal((m) => ({ ...m, subtitle: e.target.value || undefined }))
                  }
                />
                <div style={{ display: 'flex', gap: 2, justifyContent: 'center', marginTop: 4 }}>
                  <button type="button" className="btn sm" style={{ padding: '0 4px' }} onClick={() => moveMeal(-1)}>
                    ↑
                  </button>
                  <button type="button" className="btn sm" style={{ padding: '0 4px' }} onClick={() => moveMeal(1)}>
                    ↓
                  </button>
                </div>
              </td>
            )}
            <td>
              <select
                className="mp-select"
                value={row?.foodId ?? ''}
                onChange={(e) => {
                  if (!e.target.value) clearSlot(i)
                  else if (row) setSlot(i, e.target.value)
                  else {
                    patchMeal((m) => ({
                      ...m,
                      foods: [...m.foods, { id: uid(), foodId: e.target.value, quantity: 100 }],
                    }))
                  }
                }}
              >
                <option value="">—</option>
                {data.foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </td>
            <td>
              {row ? (
                <input
                  className="mp-cell-input"
                  type="number"
                  value={row.quantity}
                  onChange={(e) => setQty(i, Number(e.target.value) || 0)}
                />
              ) : (
                <span style={{ color: '#bbb' }}>0</span>
              )}
            </td>
            <td>{m ? round1(m.c) : '0'}</td>
            <td>{m ? round1(m.p) : '0'}</td>
            <td>{m ? round1(m.f) : '0'}</td>
            <td>{m ? round1(m.kcal) : '0.0'}</td>
          </tr>
        )
      })}
      <tr className="mp-total-row">
        <td />
        <td colSpan={1} style={{ textAlign: 'left', paddingLeft: 8 }}>
          <button
            type="button"
            className="btn sm"
            style={{ marginRight: 6, padding: '2px 6px', fontSize: 10 }}
            onClick={() =>
              patchMeal((m) => ({
                ...m,
                foods: [
                  ...m.foods,
                  { id: uid(), foodId: data.foods[0]?.id ?? '', quantity: 100 },
                ],
              }))
            }
          >
            + food
          </button>
          <button
            type="button"
            className="btn sm"
            style={{ padding: '2px 6px', fontSize: 10 }}
            onClick={() => {
              if (!confirm('Remove meal?')) return
              onUpdate((p) => ({ ...p, meals: p.meals.filter((m) => m.id !== meal.id) }))
            }}
          >
            × meal
          </button>
        </td>
        <td />
        <td>{round1(totals.c)}</td>
        <td>{round1(totals.p)}</td>
        <td>{round1(totals.f)}</td>
        <td>{round1(totals.kcal)}</td>
      </tr>
    </>
  )
}

function FoodDatabase() {
  const data = useAppData()
  const { patchData } = useApp()

  return (
    <div className="card" style={{ marginTop: '1rem' }}>
      <div className="toolbar">
        <strong>Food database</strong>
        <button
          type="button"
          className="btn primary sm"
          onClick={() => {
            const name = prompt('Food name?')
            if (!name) return
            patchData((prev) => ({
              ...prev,
              foods: [
                ...prev.foods,
                {
                  id: uid(),
                  name,
                  unitLabel: 'g',
                  per100g: true,
                  perUnit: {
                    c: Number(prompt('Carbs /100g?', '0') || 0),
                    p: Number(prompt('Protein /100g?', '0') || 0),
                    f: Number(prompt('Fat /100g?', '0') || 0),
                    kcal: 0,
                  },
                },
              ].map((f) => ({
                ...f,
                perUnit: {
                  ...f.perUnit,
                  kcal:
                    f.perUnit.kcal ||
                    f.perUnit.c * 4 + f.perUnit.p * 4 + f.perUnit.f * 9,
                },
              })),
            }))
          }}
        >
          + Food
        </button>
      </div>
      <div className="sheet-scroll" style={{ overflow: 'auto', maxHeight: 280 }}>
        <table className="mp-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>C</th>
              <th>P</th>
              <th>F</th>
              <th>Unit</th>
              <th> </th>
            </tr>
          </thead>
          <tbody>
            {data.foods.map((f, i) => (
              <tr key={f.id} className={i % 2 ? 'row-b' : 'row-a'}>
                <td>
                  <input
                    className="mp-cell-input"
                    value={f.name}
                    onChange={(e) =>
                      patchData((prev) => ({
                        ...prev,
                        foods: prev.foods.map((x) =>
                          x.id === f.id ? { ...x, name: e.target.value } : x,
                        ),
                      }))
                    }
                  />
                </td>
                {(['c', 'p', 'f'] as const).map((k) => (
                  <td key={k}>
                    <input
                      className="mp-cell-input"
                      type="number"
                      value={f.perUnit[k]}
                      onChange={(e) =>
                        patchData((prev) => ({
                          ...prev,
                          foods: prev.foods.map((x) =>
                            x.id === f.id
                              ? {
                                  ...x,
                                  perUnit: {
                                    ...x.perUnit,
                                    [k]: Number(e.target.value) || 0,
                                    kcal:
                                      (k === 'c' ? Number(e.target.value) || 0 : x.perUnit.c) * 4 +
                                      (k === 'p' ? Number(e.target.value) || 0 : x.perUnit.p) * 4 +
                                      (k === 'f' ? Number(e.target.value) || 0 : x.perUnit.f) * 9,
                                  },
                                }
                              : x,
                          ),
                        }))
                      }
                    />
                  </td>
                ))}
                <td>
                  <input
                    className="mp-cell-input"
                    value={f.unitLabel}
                    onChange={(e) =>
                      patchData((prev) => ({
                        ...prev,
                        foods: prev.foods.map((x) =>
                          x.id === f.id ? { ...x, unitLabel: e.target.value } : x,
                        ),
                      }))
                    }
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() =>
                      patchData((prev) => ({
                        ...prev,
                        foods: prev.foods.filter((x) => x.id !== f.id),
                      }))
                    }
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
