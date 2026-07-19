import type { FoodItem, Meal, MealFoodRow } from '../types'

export interface MacroTotals {
  c: number
  p: number
  f: number
  kcal: number
  fibre: number
  sodium: number
}

export function emptyMacros(): MacroTotals {
  return { c: 0, p: 0, f: 0, kcal: 0, fibre: 0, sodium: 0 }
}

export function rowMacros(food: FoodItem | undefined, row: MealFoodRow): MacroTotals {
  if (!food) return emptyMacros()
  const scale = food.per100g ? row.quantity / 100 : row.quantity
  const base = { ...food.perUnit, ...row.override }
  return {
    c: (base.c ?? 0) * scale,
    p: (base.p ?? 0) * scale,
    f: (base.f ?? 0) * scale,
    kcal: (() => {
      const fromLabel = (base.kcal ?? 0) * scale
      if (fromLabel > 0) return fromLabel
      return ((base.c ?? 0) * 4 + (base.p ?? 0) * 4 + (base.f ?? 0) * 9) * scale
    })(),
    fibre: (base.fibre ?? 0) * scale,
    sodium: (base.sodium ?? 0) * scale,
  }
}

export function mealMacros(meal: Meal, foods: FoodItem[]): MacroTotals {
  return meal.foods.reduce((acc, row) => {
    const food = foods.find((f) => f.id === row.foodId)
    const m = rowMacros(food, row)
    return {
      c: acc.c + m.c,
      p: acc.p + m.p,
      f: acc.f + m.f,
      kcal: acc.kcal + m.kcal,
      fibre: acc.fibre + m.fibre,
      sodium: acc.sodium + m.sodium,
    }
  }, emptyMacros())
}

export function dayMacros(meals: Meal[], foods: FoodItem[]): MacroTotals {
  return meals.reduce((acc, meal) => {
    const m = mealMacros(meal, foods)
    return {
      c: acc.c + m.c,
      p: acc.p + m.p,
      f: acc.f + m.f,
      kcal: acc.kcal + m.kcal,
      fibre: acc.fibre + m.fibre,
      sodium: acc.sodium + m.sodium,
    }
  }, emptyMacros())
}

export function round1(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1)
}
