import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { MenuItem, Vendor } from "../types";
import { api } from "../api/client";
import { formatGhs } from "../format";
import { useAddToCart } from "../useAddToCart";
import { ItemPicture, photoOf } from "./FoodArt";
import Icon, { type IconName } from "./Icon";
import QueueBadge from "./QueueBadge";
import Reveal from "./Reveal";

// The sections of the home page around the vendor directory.

/** The dark banner at the top. `children` is the search box. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <section className="hero">
      <div className="wrap">
        <div>
          <span className="eyebrow">
            <Icon name="zap" size={15} /> Pre-order. Skip the queue.
          </span>
          <h1>
            Campus food, <em>without the queue.</em>
          </h1>
          <p className="lead">
            Browse canteen menus, see prices and queue levels, and pre-order from your phone. Pick up your meal the
            moment it’s ready.
          </p>
          {children}
          <dl className="hero-stats">
            <div>
              <dt>Usual pickup time</dt>
              <dd>~15 min</dd>
            </div>
            <div>
              <dt>From browse to order</dt>
              <dd>3 steps</dd>
            </div>
            <div>
              <dt>Delivery fees</dt>
              <dd>GHS 0</dd>
            </div>
          </dl>
        </div>
        <PhonePreview />
      </div>
    </section>
  );
}

/** A picture of the tracking screen. The order in it is an example. */
function PhonePreview() {
  return (
    <div className="phone-box" aria-hidden="true">
      <div className="float-card float-left">
        <img src="/food/jollof-chicken.jpg" alt="" width={44} height={44} style={{ borderRadius: 12 }} />
        <span>
          <b>Jollof & Chicken</b>
          Added to cart
        </span>
      </div>
      <div className="float-card float-right">
        <span className="live-dot" />
        <span>
          <b>Queue: Low</b>
          Good time to go
        </span>
      </div>
      <div className="phone">
        <div className="phone-screen">
          <span className="caption">Your order</span>
          <strong>Tech Junction Canteen</strong>
          <div className="progress">
            <span />
          </div>
          <p className="done">
            <Icon name="check" size={14} /> Order received
          </p>
          <p className="done">
            <Icon name="check" size={14} /> Being prepared
          </p>
          <p>
            <i /> Ready for pickup
          </p>
          <div className="pickup-code">
            <span className="caption">Pickup code</span>
            <strong>472</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One or two dishes from each vendor's real menu, open vendors first. */
export function PopularDishes() {
  const [dishes, setDishes] = useState<{ vendor: Vendor; item: MenuItem }[] | null>(null);
  const add = useAddToCart();

  useEffect(() => {
    let stale = false;
    api
      .listVendors()
      .then((vendors) => Promise.all(vendors.map((v) => api.getVendor(v.id))))
      .then((vendors) => {
        if (stale) return;
        const sorted = [...vendors].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || b.rating - a.rating);
        const firsts = sorted.flatMap((v) => v.menu.slice(0, 1).map((item) => ({ vendor: v, item })));
        const seconds = sorted.flatMap((v) => v.menu.slice(1, 2).map((item) => ({ vendor: v, item })));
        setDishes([...firsts, ...seconds].slice(0, 4));
      })
      .catch(() => !stale && setDishes([])); // the directory below explains a missing backend
    return () => {
      stale = true;
    };
  }, []);

  if (dishes?.length === 0) return null;

  return (
    <section className="popular">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="kicker">On the menu</span>
            <h2>Popular on campus</h2>
          </div>
          <Link to="/#vendors" className="see-all">
            See all vendors <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div className="dish-row">
          {!dishes && [1, 2, 3, 4].map((n) => <div key={n} className="dish dish-loading" />)}
          {dishes?.map(({ vendor, item }) => (
            <article key={item.id} className="dish">
              <div className="dish-picture">
                <ItemPicture item={item} size={150} />
                {!photoOf(item) && item.category !== "drinks" && (
                  <span className="steam" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                <QueueBadge level={vendor.queueLevel} />
                <span className="dish-price">{formatGhs(item.priceGhs)}</span>
              </div>
              <div className="dish-body">
                <h3>
                  <Link to={`/vendors/${vendor.id}`}>{item.name}</Link>
                </h3>
                <p>
                  <Icon name="store" size={14} /> {vendor.name}
                  {!vendor.isOpen && " · Closed"}
                </p>
                <div className="dish-meta">
                  <span>
                    <Icon name="star" size={14} /> {vendor.rating.toFixed(1)}
                  </span>
                  <span>
                    <Icon name="clock" size={14} /> ~{vendor.etaMinutes} min
                  </span>
                  <button className="round-btn" onClick={() => add(item)} aria-label={`Add ${item.name} to cart`}>
                    <Icon name="plus" size={18} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "1. Browse", text: "Explore campus vendors, menus, prices and queue levels." },
  { icon: "bag", title: "2. Pre-order", text: "Add your favourites to the cart and choose your pickup time." },
  { icon: "phone", title: "3. Pick up", text: "Track your order in real time, then collect it with your code." },
];

export function HowItWorks() {
  return (
    <section className="section">
      <div className="wrap">
        <Reveal className="section-head">
          <div>
            <h2>How CampusEats works</h2>
            <p>Three simple steps between your lecture and your lunch.</p>
          </div>
        </Reveal>
        <div className="grid-3">
          {STEPS.map((s) => (
            <Reveal key={s.title} className="card step">
              <span className="step-icon">
                <Icon name={s.icon} size={24} />
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const QUEUE_EXAMPLE = [
  { level: "low", label: "Low", hint: "Walk right up", width: "28%" },
  { level: "medium", label: "Medium", hint: "A short wait", width: "58%" },
  { level: "high", label: "High", hint: "Pre-order first", width: "88%" },
];

export function WhyCampusEats() {
  return (
    <section className="section section-tight">
      <div className="wrap">
        <Reveal className="section-head">
          <div>
            <span className="kicker">Why use CampusEats</span>
            <h2>Built for the 20-minute break</h2>
          </div>
        </Reveal>
        <div className="bento">
          <Reveal className="card bento-wide">
            <h3>See the queue before you go</h3>
            <p>Every canteen shows its queue level, so you can walk to the one that gets you back to class on time.</p>
            <div className="queue-bars">
              {QUEUE_EXAMPLE.map((q) => (
                <div key={q.level} className={`queue-${q.level}`}>
                  <b>{q.label}</b>
                  <span className="queue-bar">
                    <i style={{ "--w": q.width } as CSSProperties} />
                  </span>
                  <span>{q.hint}</span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal className="card bento-dark">
            <h3>Ready in about 15 minutes</h3>
            <p>Track every step, from received to ready.</p>
            <svg className="ring" width="130" height="130" viewBox="0 0 120 120" aria-hidden="true">
              <circle className="ring-track" cx="60" cy="60" r="50" />
              <circle className="ring-value" cx="60" cy="60" r="50" />
              <text x="60" y="60" className="ring-number">
                15
              </text>
              <text x="60" y="78" className="ring-label">
                minutes
              </text>
            </svg>
          </Reveal>
          <Reveal className="card">
            <h3>Changed your mind?</h3>
            <p>Cancel in two taps, any time before the vendor starts preparing your food.</p>
          </Reveal>
          <Reveal className="card bento-wide bento-accent">
            <h3>Simple tools for vendors</h3>
            <p>
              Manage incoming orders, update your menu and see today’s sales from a dashboard that works on any phone
              or tablet.
            </p>
            <Link to="/vendor" className="btn-light">
              Explore the dashboard
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function VendorInvite() {
  return (
    <section className="section">
      <div className="wrap">
        <Reveal className="invite">
          <div>
            <h2>Run a canteen or food joint on campus?</h2>
            <p>Take orders in advance and manage everything from one simple dashboard.</p>
          </div>
          <Link to="/vendor" className="btn-light">
            Open vendor dashboard <Icon name="arrow" size={18} />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
