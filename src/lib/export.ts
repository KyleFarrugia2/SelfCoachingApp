import type { AppData, DayLog } from '../types'

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportDaysCsv(days: DayLog[]) {
  const headers = [
    'date',
    'weight',
    'calories',
    'protein',
    'carbs',
    'fats',
    'water',
    'steps',
    'sleepHours',
    'cardioType',
    'cardioMinutes',
    'workoutDone',
    'notes',
  ]
  const lines = [headers.join(',')]
  for (const d of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    lines.push(
      [
        d.date,
        d.weight ?? '',
        d.calories ?? '',
        d.protein ?? '',
        d.carbs ?? '',
        d.fats ?? '',
        d.water ?? '',
        d.steps ?? '',
        d.sleepHours ?? '',
        d.cardioType ?? '',
        d.cardioMinutes ?? '',
        d.workoutDone ?? '',
        JSON.stringify(d.notes ?? ''),
      ].join(','),
    )
  }
  downloadText(`tracker-export-${new Date().toISOString().slice(0, 10)}.csv`, lines.join('\n'), 'text/csv')
}

export function exportFullJson(data: AppData) {
  downloadText(
    `self-coaching-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(data, null, 2),
    'application/json',
  )
}

/** Simple printable summary via browser print */
export function exportSummaryPdf(title: string, bodyHtml: string) {
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(`<!doctype html><html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:24px;color:#111}
      h1{font-size:20px} table{border-collapse:collapse;width:100%;margin-top:12px}
      th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:12px}
    </style></head><body>${bodyHtml}</body></html>`)
  w.document.close()
  w.focus()
  w.print()
}
