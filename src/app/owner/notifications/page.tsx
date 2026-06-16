import { PageHeader } from "@/components/PageHeader";
import { NotificationList } from "@/components/NotificationList";
import { notificationsForOwner } from "@/data/notifications";

export default function OwnerNotificationsPage() {
  return (
    <div>
      <PageHeader title="Notifications" description="Arrears, data-feed faults and abnormal consumption alerts." />
      <NotificationList items={notificationsForOwner()} />
    </div>
  );
}
