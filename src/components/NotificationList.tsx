import { Bell, FileText, CreditCard, AlertTriangle, Activity, Tag } from "lucide-react";
import { Notification, NotificationKind } from "@/lib/types";
import { NOW } from "@/lib/constants";
import { relativeTime } from "@/lib/format";

const icons: Record<NotificationKind, React.ReactNode> = {
  invoice_issued: <FileText size={16} />,
  payment_received: <CreditCard size={16} />,
  abnormal_usage: <AlertTriangle size={16} />,
  feed_fault: <Activity size={16} />,
  arrears: <AlertTriangle size={16} />,
  tariff_change: <Tag size={16} />,
};

const accent: Record<NotificationKind, string> = {
  invoice_issued: "bg-sky-100 text-sky-600",
  payment_received: "bg-emerald-100 text-emerald-600",
  abnormal_usage: "bg-amber-100 text-amber-600",
  feed_fault: "bg-rose-100 text-rose-600",
  arrears: "bg-rose-100 text-rose-600",
  tariff_change: "bg-brand-100 text-brand-600",
};

export function NotificationList({ items }: { items: Notification[] }) {
  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-2 p-10 text-center text-ink-400">
        <Bell size={28} />
        <p className="text-sm">No notifications.</p>
      </div>
    );
  }
  return (
    <div className="card divide-y divide-ink-100">
      {items.map((n) => (
        <div key={n.id} className={`flex gap-3 p-4 ${n.read ? "" : "bg-brand-50/40"}`}>
          <div className={`h-9 w-9 shrink-0 rounded-lg p-2 ${accent[n.kind]}`}>{icons[n.kind]}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-ink-900">{n.title}</p>
              {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
            </div>
            <p className="text-sm text-ink-600">{n.body}</p>
            <p className="mt-1 text-xs text-ink-400">{relativeTime(n.date, NOW)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
