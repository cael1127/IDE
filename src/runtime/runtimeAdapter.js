import { simulateExecution } from '../lib/simulateExecution'
import { LANGUAGES } from '../data/languages'

export function buildSimulationFallback(code, activeLanguage) {
  return simulateExecution(code, activeLanguage, LANGUAGES)
}
