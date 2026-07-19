import type {
  AppData,
  DayLog,
  Exercise,
  FoodItem,
  PlannedSet,
  TrackerState,
  Workout,
} from './types'
import { uid, todayISO } from './types'
import { addDays } from './lib/dates'
import {
  makeBlankWeek,
  trackerStartDate,
} from './lib/tracker'

export function createTrackerSeed(): TrackerState {
  const weightId = uid()
  const timeId = uid()
  const sysId = uid()
  const diaId = uid()
  const rhrId = uid()
  const dayTypeId = uid()
  const cId = uid()
  const pId = uid()
  const fId = uid()
  const kcalId = uid()
  const planId = uid()
  const digId = uid()
  const appId = uid()

  const columns = [
    { id: weightId, label: 'WEIGHT', type: 'number' as const, aggregate: 'avg' as const, showDelta: true, width: 70 },
    { id: timeId, label: 'TIME', type: 'time' as const, aggregate: 'none' as const, width: 60 },
    { id: sysId, label: 'SYSTOLE', type: 'number' as const, aggregate: 'avg' as const, width: 70 },
    { id: diaId, label: 'DIASTOLE', type: 'number' as const, aggregate: 'avg' as const, width: 75 },
    { id: rhrId, label: 'RHR', type: 'number' as const, aggregate: 'avg' as const, width: 50 },
    { id: dayTypeId, label: 'DAY', type: 'select' as const, options: ['TD', 'NTD'], aggregate: 'none' as const, width: 55 },
    { id: cId, label: 'C', type: 'number' as const, aggregate: 'avg' as const, width: 50 },
    { id: pId, label: 'P', type: 'number' as const, aggregate: 'avg' as const, width: 50 },
    { id: fId, label: 'F', type: 'number' as const, aggregate: 'avg' as const, width: 50 },
    { id: kcalId, label: 'KCAL', type: 'number' as const, aggregate: 'avg' as const, width: 60 },
    { id: planId, label: 'PLAN', type: 'checkbox' as const, aggregate: 'none' as const, width: 50 },
    { id: digId, label: 'DIGESTION', type: 'number' as const, aggregate: 'avg' as const, width: 80 },
    {
      id: appId,
      label: 'APPETITE',
      type: 'select' as const,
      options: ['low', 'normal', 'high'],
      aggregate: 'none' as const,
      width: 80,
    },
  ]

  const start = trackerStartDate()
  const weights = [78.3, 77.8, 78.1, 77.9, 78.0, 77.6, 77.5]
  const rhrs = [50, 52, 48, 51, 49, 47, 46]
  const times = ['07:10', '06:52', '07:05', '06:48', '07:20', '08:00', '07:30']

  // Seed 12 weeks from 27 Jul 2026; more weeks auto-append endlessly in the UI
  const weeks = Array.from({ length: 12 }, (_, wi) => {
    const weekStart = new Date(start)
    weekStart.setDate(start.getDate() + wi * 7)
    return makeBlankWeek(wi + 1, weekStart, columns, (i) => ({
      [weightId]: +(weights[i]! + wi * 0.15).toFixed(1),
      [timeId]: times[i]!,
      [sysId]: '',
      [diaId]: '',
      [rhrId]: rhrs[i]! + wi,
      [dayTypeId]: i < 5 ? 'TD' : 'NTD',
      [cId]: i < 5 ? 280 : 180,
      [pId]: 180,
      [fId]: i < 5 ? 70 : 65,
      [kcalId]: i < 5 ? 2490 : 2030,
      [planId]: true,
      [digId]: 8,
      [appId]: 'normal',
    }))
  })

  return {
    dayNames: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    groups: [
      {
        id: uid(),
        label: 'PHYSIQUE',
        columns: columns.slice(0, 2),
      },
      {
        id: uid(),
        label: 'HEALTH',
        columns: columns.slice(2, 5),
      },
      {
        id: uid(),
        label: 'NUTRITION',
        columns: columns.slice(5),
      },
    ],
    weeks,
  }
}

function food(
  name: string,
  c: number,
  p: number,
  f: number,
  per100g: boolean,
  unitLabel: string,
): FoodItem {
  const kcal = c * 4 + p * 4 + f * 9
  return {
    id: uid(),
    name,
    unitLabel,
    per100g,
    perUnit: { c, p, f, kcal, fibre: 0, sodium: 0 },
  }
}

function sets(n: number, min: number, max: number, type = 'working'): PlannedSet[] {
  return Array.from({ length: n }, (_, i) => ({
    id: uid(),
    setType: i === 0 && type === 'working' ? 'working' : type,
    targetRepsMin: min,
    targetRepsMax: max,
  }))
}

function exercise(name: string, rest: number, setCount: number, reps: [number, number]): Exercise {
  return {
    id: uid(),
    name,
    notes: '',
    restSeconds: rest,
    warmupRestSeconds: 60,
    workingRestSeconds: rest,
    laterality: 'bilateral',
    unilateralTimerMode: 'both_sides',
    unilateralTrackMode: 'combined',
    soundOn: true,
    vibrationOn: true,
    autoStartTimer: true,
    order: 0,
    plannedSets: [
      ...sets(1, reps[0], reps[1], 'warmup'),
      ...sets(setCount, reps[0], reps[1], 'working'),
    ],
    historyKey: uid(),
  }
}

function makeDay(date: string, weight: number, partial?: Partial<DayLog>): DayLog {
  return {
    id: uid(),
    date,
    weight,
    calories: 2400 + Math.round(Math.random() * 200),
    protein: 180,
    carbs: 260,
    fats: 70,
    water: 3000,
    steps: 8000 + Math.round(Math.random() * 4000),
    sleepHours: 7 + Math.random(),
    cardioType: '',
    cardioMinutes: 0,
    workoutDone: Math.random() > 0.3,
    supplementsDone: true,
    notes: '',
    custom: {},
    mealCompletions: {},
    ...partial,
  }
}

export function createSeedData(): AppData {
  const eggWhites = food('Egg whites', 0.7, 11, 0.2, true, 'g')
  const wholeEgg = food('Whole egg', 0.7, 13, 11, false, 'piece')
  const oatmeal = food('Oatmeal', 66, 13, 7, true, 'g')
  const blueberries = food('Blueberries', 14, 0.7, 0.3, true, 'g')
  const almondButter = food('Almond butter', 20, 21, 55, true, 'g')
  const chicken = food('Chicken breast', 0, 31, 3.6, true, 'g')
  const rice = food('Rice', 28, 2.7, 0.3, true, 'g')
  const oliveOil = food('Olive oil', 0, 0, 100, true, 'g')
  const veg = food('Vegetables', 5, 2, 0.2, true, 'g')
  const apple = food('Apple', 14, 0.3, 0.2, false, 'piece')
  const eaas = food('EAAs', 0, 10, 0, false, 'serving')
  const cluster = food('Cluster/Maltodextrin', 95, 0, 0, true, 'g')
  const whey = food('Whey isolate', 3, 85, 1, true, 'g')
  const cereals = food('Cereals (<3g fat)', 75, 8, 2, true, 'g')
  const banana = food('Banana', 23, 1.1, 0.3, false, 'piece')
  const beef = food('Lean ground beef', 0, 26, 10, true, 'g')
  const potatoes = food('Potatoes', 17, 2, 0.1, true, 'g')

  const foods = [
    eggWhites,
    wholeEgg,
    oatmeal,
    blueberries,
    almondButter,
    chicken,
    rice,
    oliveOil,
    veg,
    apple,
    eaas,
    cluster,
    whey,
    cereals,
    banana,
    beef,
    potatoes,
  ]

  const row = (foodId: string, quantity: number) => ({ id: uid(), foodId, quantity })

  const meal1Foods = [
    row(eggWhites.id, 200),
    row(wholeEgg.id, 2),
    row(oatmeal.id, 80),
    row(blueberries.id, 100),
    row(almondButter.id, 15),
  ]

  const pushEx = [
    { ...exercise('Flat chest press', 180, 3, [8, 12]), notes: 'Smith machine. Stop where hands get chin level.', order: 0 },
    { ...exercise('Incline DB press', 180, 3, [8, 12]), order: 1 },
    { ...exercise('Cable lateral raise', 120, 3, [12, 15]), order: 2 },
    { ...exercise('Tricep pushdown', 120, 3, [10, 15]), order: 3 },
  ]
  const pullEx = [
    { ...exercise('Wide grip pulldown', 180, 3, [8, 12]), order: 0 },
    { ...exercise('Chest supported row', 180, 3, [8, 12]), order: 1 },
    { ...exercise('Face pull', 90, 3, [12, 20]), order: 2 },
    {
      ...exercise('Incline curl', 120, 3, [10, 12]),
      laterality: 'unilateral' as const,
      workingRestSeconds: 120,
      restSeconds: 120,
      unilateralTimerMode: 'both_sides' as const,
      unilateralTrackMode: 'separate' as const,
      order: 3,
    },
  ]
  const legsEx = [
    { ...exercise('Glute bridge', 180, 3, [8, 12]), order: 0 },
    { ...exercise('Leg press', 180, 3, [10, 15]), order: 1 },
    { ...exercise('Lying leg curl', 120, 3, [10, 12]), order: 2 },
    { ...exercise('Standing calf raise', 90, 4, [12, 15]), order: 3 },
  ]

  const workouts: Workout[] = [
    {
      id: uid(),
      name: 'Push',
      color: '#c41e3a',
      icon: 'P',
      estimatedMinutes: 55,
      notes: '',
      exercises: pushEx,
      archived: false,
      order: 0,
      scheduledDay: 1,
    },
    {
      id: uid(),
      name: 'Pull',
      color: '#1e88c4',
      icon: 'L',
      estimatedMinutes: 55,
      notes: '',
      exercises: pullEx,
      archived: false,
      order: 1,
      scheduledDay: 2,
    },
    {
      id: uid(),
      name: 'Legs',
      color: '#2e7d32',
      icon: 'G',
      estimatedMinutes: 60,
      notes: '',
      exercises: legsEx,
      archived: false,
      order: 2,
      scheduledDay: 3,
    },
    {
      id: uid(),
      name: 'Rest Day',
      color: '#666',
      icon: 'R',
      estimatedMinutes: 0,
      notes: 'Active recovery optional',
      exercises: [],
      archived: false,
      order: 3,
      scheduledDay: 0,
    },
  ]

  const today = todayISO()
  const days: DayLog[] = []
  let w = 78.2
  for (let i = 27; i >= 0; i--) {
    const d = addDays(today, -i)
    w += (Math.random() - 0.45) * 0.35
    days.push(
      makeDay(d, Math.round(w * 10) / 10, {
        workoutDone: i % 7 !== 0 && i % 7 !== 6,
      }),
    )
  }

  return {
    version: 3,
    settings: {
      theme: 'dark',
      weightUnit: 'kg',
      weekStartsOn: 1,
      decimalPlaces: 1,
      comparePartialWeeks: true,
      waterUnit: 'ml',
      distanceUnit: 'km',
    },
    goals: {
      type: 'muscle_gain',
      targetWeight: 82,
      weeklyRate: 0.25,
      calories: 2800,
      protein: 180,
      carbs: 320,
      fats: 75,
      steps: 10000,
      cardioMinutes: 20,
      sleepHours: 8,
      trainingFrequency: 4,
      startDate: addDays(today, -60),
      reviewFrequencyDays: 14,
    },
    dashboardCards: [
      { id: uid(), type: 'weight', label: 'Body weight', visible: true, order: 0, size: 'md' },
      { id: uid(), type: 'week_avg', label: 'Weekly average', visible: true, order: 1, size: 'md' },
      { id: uid(), type: 'week_change', label: 'Weekly change', visible: true, order: 2, size: 'md' },
      { id: uid(), type: 'macros', label: 'Nutrition', visible: true, order: 3, size: 'lg' },
      { id: uid(), type: 'workout', label: 'Today’s workout', visible: true, order: 4, size: 'md' },
      { id: uid(), type: 'habits', label: 'Habits', visible: true, order: 5, size: 'md' },
      { id: uid(), type: 'metrics', label: 'Daily metrics', visible: true, order: 6, size: 'lg' },
      { id: uid(), type: 'goal', label: 'Current goal', visible: true, order: 7, size: 'sm' },
      { id: uid(), type: 'adherence', label: 'Adherence', visible: true, order: 8, size: 'sm' },
    ],
    metrics: [
      { id: uid(), label: 'Water', type: 'number', unit: 'ml', target: 3000, enabled: true, order: 0 },
      { id: uid(), label: 'Steps', type: 'number', unit: 'steps', target: 10000, enabled: true, order: 1 },
      { id: uid(), label: 'Sleep', type: 'number', unit: 'h', target: 8, enabled: true, order: 2 },
      { id: uid(), label: 'Cardio', type: 'number', unit: 'min', target: 20, enabled: true, order: 3 },
    ],
    days,
    tracker: createTrackerSeed(),
    foods,
    dayPlans: [
      {
        id: uid(),
        name: 'TRAINING DAY',
        targets: { calories: 2800, protein: 180, carbs: 320, fats: 75 },
        meals: [
          { id: uid(), name: '1', foods: meal1Foods, rowSlots: 8, order: 0 },
          {
            id: uid(),
            name: '2',
            foods: [row(chicken.id, 180), row(rice.id, 150), row(oliveOil.id, 8), row(veg.id, 200)],
            rowSlots: 8,
            order: 1,
          },
          {
            id: uid(),
            name: '3',
            subtitle: 'Pre & Intraworkout',
            foods: [
              row(chicken.id, 150),
              row(rice.id, 120),
              row(apple.id, 1),
              row(eaas.id, 1),
              row(cluster.id, 40),
            ],
            rowSlots: 8,
            order: 2,
          },
          {
            id: uid(),
            name: '4',
            subtitle: 'Postworkout',
            foods: [row(whey.id, 40), row(cereals.id, 60), row(banana.id, 1)],
            rowSlots: 8,
            order: 3,
          },
          {
            id: uid(),
            name: '5',
            foods: [row(beef.id, 120), row(veg.id, 200), row(oliveOil.id, 5)],
            rowSlots: 8,
            order: 4,
          },
        ],
      },
      {
        id: uid(),
        name: 'REST DAY',
        targets: { calories: 2400, protein: 180, carbs: 220, fats: 70 },
        meals: [
          { id: uid(), name: '1', foods: meal1Foods.map((r) => ({ ...r, id: uid() })), rowSlots: 8, order: 0 },
          {
            id: uid(),
            name: '2',
            foods: [row(chicken.id, 180), row(rice.id, 120), row(oliveOil.id, 8), row(veg.id, 200)],
            rowSlots: 8,
            order: 1,
          },
          {
            id: uid(),
            name: '3',
            foods: [row(chicken.id, 150), row(rice.id, 80), row(oliveOil.id, 5), row(veg.id, 200)],
            rowSlots: 8,
            order: 2,
          },
          {
            id: uid(),
            name: '4',
            foods: [row(chicken.id, 150), row(potatoes.id, 250), row(veg.id, 200)],
            rowSlots: 8,
            order: 3,
          },
          {
            id: uid(),
            name: '5',
            foods: [row(beef.id, 120), row(veg.id, 200), row(oliveOil.id, 5)],
            rowSlots: 8,
            order: 4,
          },
        ],
      },
    ],
    mealTemplates: [],
    workouts,
    sessions: [],
    records: [],
    timelineNotes: [
      {
        id: uid(),
        date: addDays(today, -14),
        text: 'Started surplus phase',
        tag: 'plan',
      },
    ],
    measurements: [],
    planHistory: [],
    activeSessionId: null,
  }
}

export function emptyDay(date: string): DayLog {
  return {
    id: uid(),
    date,
    custom: {},
    mealCompletions: {},
  }
}
