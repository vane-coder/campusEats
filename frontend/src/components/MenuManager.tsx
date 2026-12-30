import { useEffect, useState } from "react";
import type { MenuItem } from "../types";
import { vendorApi } from "../api/vendor";
import type { MenuItemInput } from "../api/vendor";
import { formatGhs } from "../format";
import MenuForm from "./MenuForm";

// MenuManager: the vendor's whole menu, with add, edit and hide/show.
// Hidden items stay listed here but students can't see or order them.

interface Props {
  vendorId: string;
  /** Called with every failed request, so the dashboard can handle an ended login. */
  onError: (error: unknown) => void;
}

export default function MenuManager({ vendorId, onError }: Props) {
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null); // an item id, or "new"

  useEffect(() => {
    vendorApi.listMenu(vendorId).then(setItems).catch(onError);
  }, [vendorId, onError]);

  function replace(updated: MenuItem) {
    setItems((prev) => prev && prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  async function add(input: MenuItemInput) {
    const added = await vendorApi.addMenuItem(vendorId, input);
    setItems((prev) => [...(prev ?? []), added]);
    setEditing(null);
  }

  async function edit(id: string, input: MenuItemInput) {
    replace(await vendorApi.updateMenuItem(vendorId, id, input));
    setEditing(null);
  }

  async function toggleHidden(item: MenuItem) {
    try {
      replace(await vendorApi.updateMenuItem(vendorId, item.id, { hidden: !item.hidden }));
    } catch (e) {
      onError(e);
    }
  }

  return (
    <section id="menu" aria-labelledby="menu-heading">
      <h2 id="menu-heading">Menu manager</h2>
      <div className="card">
        {!items && <p>Loading menu…</p>}
        {items?.length === 0 && <p>No menu items yet. Add your first one below.</p>}
        <ul className="vendor-menu">
          {items?.map((item) =>
            editing === item.id ? (
              <li key={item.id}>
                <MenuForm vendorId={vendorId} initial={item} onSubmit={(input) => edit(item.id, input)} onCancel={() => setEditing(null)} />
              </li>
            ) : (
              <li key={item.id} className="vendor-menu-row">
                <span className="vendor-menu-name">
                  {item.name}
                  {item.hidden && <span className="vendor-hidden-tag">Hidden</span>}
                </span>
                <span className="price">{formatGhs(item.priceGhs)}</span>
                <span className="vendor-menu-actions">
                  <button className="vendor-text-btn" onClick={() => setEditing(item.id)} aria-label={`Edit ${item.name}`}>
                    Edit
                  </button>
                  <button
                    className="vendor-text-btn"
                    onClick={() => toggleHidden(item)}
                    aria-label={`${item.hidden ? "Show" : "Hide"} ${item.name}`}
                  >
                    {item.hidden ? "Show" : "Hide"}
                  </button>
                </span>
              </li>
            )
          )}
        </ul>
        {editing === "new" && <MenuForm vendorId={vendorId} onSubmit={add} onCancel={() => setEditing(null)} />}
      </div>
      {editing !== "new" && (
        <button className="btn-success vendor-add" onClick={() => setEditing("new")}>
          + Add menu item
        </button>
      )}
    </section>
  );
}
