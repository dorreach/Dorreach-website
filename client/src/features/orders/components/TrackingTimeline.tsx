import React from 'react';
import { Check, Truck, XCircle, ExternalLink, MapPin } from 'lucide-react';
import type { OrderRecord, OrderStatus, TrackingEventRecord } from '../types';
import { useTranslatedList, useTranslatedText, useTranslation } from '../../../i18n';

const PROGRESS_STAGES: { label: string; statuses: OrderStatus[] }[] = [
  { label: 'Order Placed', statuses: ['PAYMENT_PENDING', 'PLACED'] },
  { label: 'Confirmed', statuses: ['CONFIRMED', 'PROCESSING'] },
  { label: 'Packed', statuses: ['PACKED', 'READY_TO_SHIP', 'SHIPMENT_CREATED'] },
  { label: 'Shipped', statuses: ['PICKED_UP', 'SHIPPED', 'IN_TRANSIT'] },
  { label: 'Out for Delivery', statuses: ['OUT_FOR_DELIVERY'] },
  { label: 'Delivered', statuses: ['DELIVERED'] },
];

function resolveStageIndex(status: OrderStatus): number {
  for (let i = 0; i < PROGRESS_STAGES.length; i++) {
    if (PROGRESS_STAGES[i].statuses.includes(status)) return i;
  }
  if (status === 'DELIVERY_FAILED' || status === 'RTO_INITIATED' || status === 'RETURNED') return 4;
  return 0;
}

export const TrackingTimeline: React.FC<{
  order: OrderRecord;
  trackingEvents?: TrackingEventRecord[];
}> = ({ order, trackingEvents = [] }) => {
  const { t } = useTranslation();
  const isTerminalIssue =
    order.status === 'CANCELLED' ||
    order.status === 'DELIVERY_FAILED' ||
    order.status === 'RTO_INITIATED' ||
    order.status === 'RETURNED';
  const currentIdx = resolveStageIndex(order.status);
  const translatedReason = useTranslatedText(order.cancelled_reason);
  const tr = useTranslatedList([
    'Courier:',
    'Assigned',
    'AWB Number:',
    'Track Shipment',
    'Live Courier Scans',
    'Status History',
    ...PROGRESS_STAGES.map((s) => s.label),
  ]);

  const courierName = order.courier_name || order.courier?.name;
  const awb = order.awb_number || order.courier?.tracking_id;
  const trackingUrl = order.tracking_url || order.courier?.tracking_url;

  return (
    <div className="space-y-6">
      {order.status === 'CANCELLED' ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-sm text-rose-900">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">{t('orderStatus.CANCELLED', undefined, 'Cancelled')}</div>
            {order.cancelled_reason && (
              <p className="text-xs text-rose-800 mt-0.5">{translatedReason}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto no-scrollbar pb-1">
            <div className="grid grid-cols-6 gap-2 min-w-[420px]">
              {PROGRESS_STAGES.map((stage, idx) => {
                const done = idx < currentIdx || (idx === 5 && order.status === 'DELIVERED');
                const active = idx === currentIdx && order.status !== 'DELIVERED';
                return (
                  <div key={stage.label} className="flex flex-col items-center text-center gap-1.5">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-bold transition-colors ${
                        done
                          ? 'bg-[#4D8B38] border-[#4D8B38] text-white'
                          : active
                            ? 'bg-[#123F27] border-[#123F27] text-[#D9B65D] ring-4 ring-[#EAF3DF]'
                            : 'bg-white border-[#123F27]/15 text-[#687269]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold leading-tight ${
                        done || active ? 'text-[#123F27]' : 'text-[#687269]'
                      }`}
                    >
                      {tr(stage.label)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {isTerminalIssue && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
              Current Delivery Alert: {order.status.replace(/_/g, ' ')}
            </div>
          )}
        </div>
      )}

      {(courierName || awb) && (
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/25 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-start gap-2.5">
            <Truck className="w-5 h-5 text-[#4D8B38] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#123F27]">
                {tr('Courier:')} {courierName || tr('Assigned')}
              </div>
              {awb && (
                <div className="font-mono text-xs text-[#202820]">
                  {tr('AWB Number:')} {awb}
                </div>
              )}
            </div>
          </div>
          {trackingUrl && (
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#123F27] text-white text-xs font-bold hover:bg-[#0B301D]"
            >
              <span>{tr('Track Shipment')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {trackingEvents.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
            {tr('Live Courier Scans')}
          </h3>
          <div className="space-y-2 border-l-2 border-[#4D8B38]/35 pl-4 ml-1.5">
            {trackingEvents.map((ev) => (
              <div key={ev.id} className="relative text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[#123F27] absolute -left-[21px] top-1 ring-4 ring-white" />
                <div className="font-bold text-[#123F27]">{ev.status_label || ev.activity}</div>
                {ev.activity && ev.activity !== ev.status_label && (
                  <div className="text-[#202820]">{ev.activity}</div>
                )}
                <div className="text-[11px] text-[#687269] flex flex-wrap items-center gap-2 mt-0.5">
                  <span>{new Date(ev.event_time).toLocaleString('en-IN')}</span>
                  {ev.location && (
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="w-3 h-3" />
                      {ev.location}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D8B38]">
          {tr('Status History')}
        </h3>
        <div className="space-y-2.5 border-l-2 border-[#EAF3DF] pl-4 ml-1.5">
          {[...order.status_history].reverse().map((event, idx) => (
            <div key={idx} className="relative text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4D8B38] absolute -left-[21px] top-1 ring-4 ring-white" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#123F27]">
                  {t(`orderStatus.${event.status}`, undefined, event.status.replace(/_/g, ' '))}
                </span>
                <span className="text-[#687269]">
                  {new Date(event.timestamp).toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FAF8EF] text-[#687269]">
                  {event.actor_name} ({event.actor_role})
                </span>
              </div>
              {event.note && <p className="text-[#202820] mt-0.5">{event.note}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
