import type { Habit } from './model';

export function decodeHabits(value: unknown): Habit[] {
  if (!value || typeof value !== 'object' || !('habits' in value) || !Array.isArray(value.habits)) {
    throw new Error('Invalid habits response');
  }
  const ids = new Set<string>();
  for (const h of value.habits) {
    if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !h.id.trim() || ids.has(h.id)
      || typeof h.title !== 'string' || !h.title.trim() || typeof h.description !== 'string'
      || !['Хөдөлгөөн', 'Төвлөрөл', 'Өөртөө'].includes(h.category)
      || !['walk', 'mind', 'water', 'book', 'stretch', 'sun'].includes(h.icon)
      || typeof h.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(h.color)
      || !Number.isFinite(h.minutes) || h.minutes < 1 || !Number.isFinite(h.points) || h.points < 0
      || !Array.isArray(h.steps) || h.steps.some((step: unknown) => typeof step !== 'string')
      || !Array.isArray(h.days) || !h.days.length || h.days.some((d: number) => !Number.isInteger(d) || d < 0 || d > 6)
      || !['Өглөө', 'Өдөр', 'Орой'].includes(h.period) || !Number.isFinite(h.target) || h.target < 1
      || typeof h.unit !== 'string' || typeof h.archived !== 'boolean'
      || typeof h.created !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(h.created)
      || !Number.isFinite(Date.parse(`${h.created}T12:00:00`))
      || typeof h.reminder !== 'string' || (h.reminder !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h.reminder))
      || (h.tracking !== undefined && !['count', 'timer'].includes(h.tracking))) {
      throw new Error('Invalid habit');
    }
    ids.add(h.id);
  }
  return value.habits as Habit[];
}
