import { useEffect, useState } from "react";

// Toast: a short message at the top of the screen, e.g. "Waakye Special added".

const EVENT = "campuseats:toast";

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

/** Rendered once, in App. */
export function Toaster() {
  const [current, setCurrent] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const show = (e: Event) => {
      setCurrent((prev) => ({ id: (prev?.id ?? 0) + 1, message: (e as CustomEvent<string>).detail }));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCurrent(null), 2200);
    };
    window.addEventListener(EVENT, show);
    return () => {
      window.removeEventListener(EVENT, show);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div role="status">
      {current && (
        <div key={current.id} className="toast">
          {current.message}
        </div>
      )}
    </div>
  );
}
