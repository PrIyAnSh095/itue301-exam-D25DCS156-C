const STATUS_CLASS_MAP = {
  booked: 'status-booked',
  'in-transit': 'status-in-transit',
  'out-for-delivery': 'status-out-for-delivery',
  delivered: 'status-delivered',
  cancelled: 'status-cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusClass = STATUS_CLASS_MAP[status] || 'status-cancelled';
  const isExpress = serviceType === 'express';
  const canCancel = status === 'booked';

  return (
    <article className="parcel-card glass-card">
      <div className="parcel-card-top">
        <div>
          <span className="meta-label">Tracking ID</span>
          <h3 className="tracking-id mono">{trackingId}</h3>
        </div>
        <div className="badge-group">
          {isExpress && <span className="badge badge-express">EXPRESS</span>}
          <span className={`badge ${statusClass}`}>{status}</span>
        </div>
      </div>

      <dl className="parcel-details">
        <div className="detail-row">
          <dt>Destination</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="detail-row">
          <dt>Weight</dt>
          <dd className="mono">{weightKg} kg</dd>
        </div>
        <div className="detail-row">
          <dt>Service</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div className="detail-row">
          <dt>Charge</dt>
          <dd className="mono charge-value">₹{charge}</dd>
        </div>
      </dl>

      {canCancel && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel Booking
          </button>
        </div>
      )}
    </article>
  );
}
