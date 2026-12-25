# Entity-relationship overview

```
┌──────────────┐          ┌───────────────┐
│   vendors    │          │  menu_items   │
├──────────────┤          ├───────────────┤
│ id (PK)      │─────────<│ vendor_id (FK)│
│ name         │ 1     ∞  │ id (PK)       │
│ rating       │          │ name          │
│ is_open      │          │ price_ghs     │
│ hours        │          │ category      │
│ queue_level  │          │ hidden        │
│ eta_minutes  │          └───────┬───────┘
└──────┬───────┘                  │
       │ 1                        │ 1
       │                          │
       │ ∞                        │ ∞
┌──────┴───────┐          ┌───────┴────────┐
│   orders     │          │  order_items   │
├──────────────┤          ├────────────────┤
│ id (PK)      │─────────<│ order_id (FK)  │
│ vendor_id(FK)│ 1     ∞  │ menu_item_id(FK)│
│ status       │          │ id (PK)        │
│ pickup_code  │          │ name           │
│ pickup_time  │          │ price_ghs      │
│ totals       │          │ quantity       │
│ created_at   │          └────────────────┘
└──────────────┘
```

## Relationships

- A **vendor** has many **menu_items** (one-to-many).
- A **vendor** has many **orders** (one-to-many).
- An **order** has many **order_items** (one-to-many).
- Each **order_item** references the **menu_item** it was created from, but also
  stores a snapshot of the name and price, so editing a menu later never changes
  the record of past orders.

## Order status values

`received → preparing → ready → collected`, plus `cancelled`
(allowed before preparing starts).
