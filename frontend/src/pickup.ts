// Pickup times a student can choose in the cart, and the estimate shown while tracking.

export const PREP_MINUTES = 15;
export const ASAP = `ASAP (about ${PREP_MINUTES} min)`;

const SLOT_MINUTES = 15;

/** Reads "7am–8pm", "7:30am-8pm" or "closes 6pm" as minutes after midnight. */
function parseHours(hours: string): { opens: number; closes: number } {
  const times = [...hours.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/gi)].map(
    ([, h, m, half]) => (Number(h) % 12) * 60 + Number(m ?? 0) + (half.toLowerCase() === "pm" ? 720 : 0)
  );
  const opens = times.length > 1 ? times[0] : 0;
  const closes = times.length > 0 ? times[times.length - 1] : 24 * 60;
  // Closing at or past midnight: offer slots until the end of today.
  return { opens, closes: closes <= opens ? 24 * 60 : closes };
}

/** Quarter-hour slots for the rest of today, e.g. "Today, 12:30", within opening hours. */
export function pickupSlots(hours: string, now: Date): string[] {
  const { opens, closes } = parseHours(hours);
  const earliest = Math.max(now.getHours() * 60 + now.getMinutes(), opens) + PREP_MINUTES;
  const slots: string[] = [];
  for (let t = Math.ceil(earliest / SLOT_MINUTES) * SLOT_MINUTES; t <= closes && t < 24 * 60; t += SLOT_MINUTES) {
    slots.push(`Today, ${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return slots;
}

/** One line telling the student when to expect the food. */
export function readyEstimate(order: { pickupTime: string; createdAt: string }, now: Date): string {
  if (!order.pickupTime.startsWith("ASAP")) return `Pickup time: ${order.pickupTime}`;
  const elapsed = Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / 60000);
  const left = PREP_MINUTES - elapsed;
  return left > 0 ? `Ready in about ${left} min` : "Should be ready any minute now";
}
