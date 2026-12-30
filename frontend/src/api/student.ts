// Students have no login, so each browser keeps a random id. The backend stores it
// on the orders placed here, which is how "My orders" shows only this student's.
// Clearing the browser's data, or switching device, starts a new empty list.

const KEY = "campuseats.studentId";
let current: string | null = null;

function randomId(): string {
  // Not crypto.randomUUID(): it is missing when the app is opened over plain
  // http on a phone (http://192.168.x.x:5173).
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getStudentId(): string {
  if (current) return current;
  try {
    current = localStorage.getItem(KEY);
    if (!current) {
      current = randomId();
      localStorage.setItem(KEY, current);
    }
  } catch {
    // Storage is blocked (some private modes): keep the id until the page closes.
    current = current ?? randomId();
  }
  return current;
}
