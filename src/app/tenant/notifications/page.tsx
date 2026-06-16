import { PageHeader } from "@/components/PageHeader";
import { NotificationList } from "@/components/NotificationList";
import { requireTenant } from "@/lib/session";
import { notificationsForTenant } from "@/data/notifications";

export default async function TenantNotifications() {
  const { tenant } = await requireTenant();
  return (
    <div>
      <PageHeader title="Notifications" description="Invoice and usage alerts for your unit." />
      <NotificationList items={notificationsForTenant(tenant.id)} />
    </div>
  );
}
