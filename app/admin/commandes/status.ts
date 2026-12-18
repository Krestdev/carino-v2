import type { AdminOrderListItem } from "@/types/types";
import { AxiosError } from "axios";

/**
 * Commande dont l'envoi à Zelty a échoué : elle peut être resynchronisée.
 * SYNC_FAILED n'arrive qu'après paiement ; on ne bloque que si l'API fournit
 * les paiements et qu'aucun n'a réussi.
 */
export const canRetryZeltySync = (order: { status?: string; payments?: AdminOrderListItem["payments"] }) =>
    order.status === "SYNC_FAILED" &&
    (!order.payments?.length || order.payments.some((payment) => payment.status === "SUCCESS"));

/** Raison renvoyée par l'API quand la synchronisation échoue */
export const syncErrorMessage = (error: unknown) => {
    const message = error instanceof AxiosError ? error.response?.data?.message : null;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message) return message;
    return "réessayez dans un instant";
};

export const statusLabel = (status?: string) => {
    switch (status) {
        case "PAID":
            return "Payée";
        case "CONFIRMED":
            return "Confirmée";
        case "PREPARING":
            return "En préparation";
        case "READY":
            return "Prête";
        case "DELIVERED":
            return "Livrée";
        case "AWAITING_PAYMENT":
            return "En attente de paiement";
        case "CANCELLED":
            return "Annulée";
        case "COMPLETED":
            return "Terminée";
        case "REFUNDED":
            return "Remboursée";
        case "SYNC_FAILED":
            return "Échec de synchronisation";
        default:
            return status || "Inconnu";
    }
};

export const statusBadgeClass = (status?: string) => {
    switch (status) {
        case "PAID":
        case "CONFIRMED":
        case "PREPARING":
        case "READY":
        case "DELIVERED":
        case "COMPLETED":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "AWAITING_PAYMENT":
            return "bg-amber-50 text-amber-700 border-amber-200";
        case "CANCELLED":
            return "bg-rose-50 text-rose-700 border-rose-200";
        case "REFUNDED":
            return "bg-purple-50 text-purple-700 border-purple-200";
        case "SYNC_FAILED":
            return "bg-orange-50 text-orange-700 border-orange-200";
        default:
            return "bg-gray-100 text-gray-700 border-gray-200";
    }
};
