export function parseAppointmentDateFilter(value: string | null) {
  if (!value?.trim()) return null;
  const date = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: true as const };

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return { error: true as const };
  }

  return { preferredDate: parsed };
}
