export type TabId =
  | 'dashboard'
  | 'tracker'
  | 'mealplan'
  | 'training'
  | 'timeline'
  | 'summary'
  | 'settings'

export type ThemeMode = 'dark' | 'light'
export type WeightUnit = 'kg' | 'lb'
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6 // Sun–Sat
export type GoalType =
  | 'fat_loss'
  | 'muscle_gain'
  | 'maintenance'
  | 'recomp'
  | 'performance'
  | 'custom'

export type MetricType = 'number' | 'text' | 'checkbox' | 'time' | 'select' | 'duration' | 'date'

export type ColumnType = MetricType

export interface ColumnDef {
  id: string
  label: string
  type: ColumnType
  options?: string[]
  width?: number
  aggregate?: 'avg' | 'sum' | 'none'
  showDelta?: boolean
}

export interface ColumnGroup {
  id: string
  label: string
  columns: ColumnDef[]
}

export interface TrackerDay {
  id: string
  date: string
  values: Record<string, string | number | boolean>
}

export interface TrackerWeek {
  id: string
  label: string
  days: TrackerDay[]
}

export interface TrackerState {
  groups: ColumnGroup[]
  weeks: TrackerWeek[]
  dayNames: string[]
}

export interface UserAccount {
  id: string
  email: string
  displayName: string
  passwordHash: string
  createdAt: string
}

export interface DashboardCard {
  id: string
  type: string
  label: string
  visible: boolean
  order: number
  size: 'sm' | 'md' | 'lg'
}

export interface CustomMetricDef {
  id: string
  label: string
  type: MetricType
  unit?: string
  options?: string[]
  target?: number
  enabled: boolean
  order: number
}

export interface DayLog {
  id: string
  date: string // YYYY-MM-DD
  weight?: number
  calories?: number
  protein?: number
  carbs?: number
  fats?: number
  water?: number
  steps?: number
  sleepHours?: number
  cardioType?: string
  cardioMinutes?: number
  cardioDistance?: number
  cardioIntensity?: string
  workoutDone?: boolean
  supplementsDone?: boolean
  notes?: string
  custom: Record<string, string | number | boolean>
  mealCompletions: Record<string, boolean> // mealId -> done
}

export interface FoodItem {
  id: string
  name: string
  brand?: string
  unitLabel: string // g, ml, piece, serving
  perUnit: {
    c: number
    p: number
    f: number
    kcal: number
    fibre?: number
    sodium?: number
  }
  /** If per 100g, quantity is grams and we scale /100 */
  per100g: boolean
}

export interface MealFoodRow {
  id: string
  foodId: string
  quantity: number
  /** Optional overrides */
  override?: Partial<FoodItem['perUnit']>
}

export interface Meal {
  id: string
  name: string
  subtitle?: string
  foods: MealFoodRow[]
  rowSlots: number
  order: number
}

export interface DayPlan {
  id: string
  name: string
  meals: Meal[]
  targets: { calories: number; protein: number; carbs: number; fats: number }
}

export interface SavedMealTemplate {
  id: string
  name: string
  foods: MealFoodRow[]
}

export interface SetType {
  id: string
  label: string
}

export type Laterality = 'bilateral' | 'unilateral'
export type UnilateralTimerMode = 'each_side' | 'both_sides'
export type UnilateralTrackMode = 'separate' | 'combined'

export interface PlannedSet {
  id: string
  setType: string // straight, warmup, drop, etc.
  targetRepsMin: number
  targetRepsMax: number
  targetWeight?: number
  targetRir?: number
  targetRpe?: number
}

export interface Exercise {
  id: string
  name: string
  notes: string
  tempo?: string
  restSeconds: number
  warmupRestSeconds: number
  workingRestSeconds: number
  laterality: Laterality
  unilateralTimerMode: UnilateralTimerMode
  unilateralTrackMode: UnilateralTrackMode
  soundOn: boolean
  vibrationOn: boolean
  autoStartTimer: boolean
  machineSettings?: string
  attachment?: string
  order: number
  plannedSets: PlannedSet[]
  /** Links history even if renamed */
  historyKey: string
}

export interface Workout {
  id: string
  name: string
  color: string
  icon: string
  estimatedMinutes: number
  notes: string
  exercises: Exercise[]
  archived: boolean
  order: number
  scheduledDay?: number | null // 0-6 or null
}

export interface LoggedSide {
  weight: string
  reps: string
}

export interface LoggedSet {
  id: string
  plannedSetId?: string
  setIndex: number
  setType: string
  weight: string
  reps: string
  rir?: number
  rpe?: number
  completed: boolean
  skipped: boolean
  completedAt?: string
  left?: LoggedSide
  right?: LoggedSide
  notes?: string
}

export interface LoggedExercise {
  exerciseId: string
  historyKey: string
  name: string
  sets: LoggedSet[]
  notes?: string
  completed: boolean
  skipped: boolean
}

export interface WorkoutSession {
  id: string
  workoutId: string
  workoutName: string
  startedAt: string
  finishedAt?: string
  elapsedSeconds: number
  exercises: LoggedExercise[]
  notes?: string
  status: 'active' | 'completed' | 'abandoned'
  restTimer?: {
    endsAt: string
    totalSeconds: number
    pausedRemaining?: number
    exerciseId: string
  }
}

export interface PersonalRecord {
  id: string
  historyKey: string
  exerciseName: string
  weight: number
  reps: number
  date: string
  sessionId: string
}

export interface TimelineNote {
  id: string
  date: string
  text: string
  tag?: string
}

export interface Measurement {
  id: string
  date: string
  label: string
  value: number
  unit: string
}

export interface GoalSettings {
  type: GoalType
  customLabel?: string
  targetWeight?: number
  targetWeightMax?: number
  weeklyRate?: number
  calories: number
  protein: number
  carbs: number
  fats: number
  steps: number
  cardioMinutes: number
  sleepHours: number
  trainingFrequency: number
  startDate: string
  reviewFrequencyDays: number
  targetDate?: string
}

export interface PlanChange {
  id: string
  date: string
  field: string
  oldValue: string
  newValue: string
  reason?: string
}

export interface AppSettings {
  theme: ThemeMode
  weightUnit: WeightUnit
  weekStartsOn: WeekStart
  decimalPlaces: number
  comparePartialWeeks: boolean
  waterUnit: 'ml' | 'oz'
  distanceUnit: 'km' | 'mi'
}

export interface AppData {
  version: number
  settings: AppSettings
  goals: GoalSettings
  dashboardCards: DashboardCard[]
  metrics: CustomMetricDef[]
  days: DayLog[]
  tracker: TrackerState
  foods: FoodItem[]
  dayPlans: DayPlan[]
  mealTemplates: SavedMealTemplate[]
  workouts: Workout[]
  sessions: WorkoutSession[]
  records: PersonalRecord[]
  timelineNotes: TimelineNote[]
  measurements: Measurement[]
  planHistory: PlanChange[]
  activeSessionId: string | null
}

export function uid(): string {
  return crypto.randomUUID()
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
