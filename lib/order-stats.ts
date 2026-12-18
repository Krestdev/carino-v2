import type { AdminOrderListItem } from "@/types/types";

/** Commandes demandées par page pour les statistiques ; toutes les pages sont parcourues. */
export const ORDER_STATS_PAGE_SIZE = 100;

/** SYNC_FAILED = payée, mais non reçue par Zelty */
const PAID_STATUSES = ["PAID", "SYNC_FAILED", "CONFIRMED", "PREPARING", "READY", "DELIVERED", "COMPLETED"];

export const isPaidStatus = (status?: string | null) => !!status && PAID_STATUSES.includes(status);

/** Argent réellement encaissé : une commande peut avoir plusieurs essais, ou aucun paiement */
const collected = (order: AdminOrderListItem) =>
    (order.payments ?? [])
        .filter((payment) => payment.status === "SUCCESS")
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

export function computeOrderStats(orders: AdminOrderListItem[]) {
    return {
        paid: orders.filter((order) => isPaidStatus(order.status)).length,
        awaitingPayment: orders.filter((order) => order.status === "AWAITING_PAYMENT").length,
        syncFailed: orders.filter((order) => order.status === "SYNC_FAILED").length,
        revenue: orders.reduce((sum, order) => sum + collected(order), 0),
    };
}
