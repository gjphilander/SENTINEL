import type { Aspect, ProductionSheet, SmartShotResolution } from './smartShot'
import type { References, ReferenceRole } from './referenceSheets'

export interface SmartShotSetup {
  story: string
  aspect: Aspect
  count: number
  total: number
  imageModelId: string
  videoModelId: string
  plannerId: string
  references: References
  referencePrompts: Partial<Record<ReferenceRole, string>>
  preferredResolution: SmartShotResolution
  highDetail: boolean
  openaiImages: boolean
}

export interface SmartShotEntry {
  id: string
  kind: 'history' | 'recipe'
  name: string
  updated: number
  setup: SmartShotSetup
  sheet?: ProductionSheet
}

const key = 'maestro.smart-shot-2.library.v1'

export function newSmartShotId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function readSmartShotLibrary(): SmartShotEntry[] {
  const saved = JSON.parse(localStorage.getItem(key) || '[]')
  if (!Array.isArray(saved)) throw new Error('Smart Shot could not read the saved library')
  return saved
}

export function storeSmartShotEntry(entry: SmartShotEntry) {
  const entries = readSmartShotLibrary()
  localStorage.setItem(key, JSON.stringify([entry, ...entries.filter(item => item.id !== entry.id)]))
}
