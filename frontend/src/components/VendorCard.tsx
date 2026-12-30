import { Link } from "react-router-dom";
import type { Vendor } from "../types";
import { VendorCover } from "./FoodArt";
import Icon from "./Icon";
import QueueBadge from "./QueueBadge";

// VendorCard: name, status, rating and queue level (from the design doc).
// The whole card opens the vendor's menu.

export default function VendorCard({ vendor }: { vendor: Vendor }) {
  return (
    <Link to={`/vendors/${vendor.id}`} className="card vendor-card">
      <div className="cover-box">
        <VendorCover vendor={vendor} />
        <span className="badge badge-left">
          <Icon name="star" size={13} /> {vendor.rating.toFixed(1)}
        </span>
        <QueueBadge level={vendor.queueLevel} />
      </div>
      <div className="vendor-card-body">
        <h3>{vendor.name}</h3>
        <p className="meta">
          <Icon name="clock" size={15} /> {vendor.isOpen ? `Open · ${vendor.hours}` : "Closed"}
        </p>
        <p className="meta">
          <Icon name="zap" size={15} /> About {vendor.etaMinutes} min
        </p>
        <span className="go">
          View menu <Icon name="arrow" size={16} />
        </span>
      </div>
    </Link>
  );
}
