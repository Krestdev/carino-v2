import AxiosConfig from "@/providers/axios";
import { AdminOrderListItem, AdminOrdersResponse, checkTransactionStatus, MyOrdersResponse, Order, OrdersData, Retry, User, UserLogin, UserOrdersResponse, UserRegistration } from "@/types/types";
import { AxiosInstance, AxiosRequestConfig } from "axios";

// Token statique partagé (identique pour les commandes invité et connectées,
// ce n'est pas un identifiant de session) attendu par les endpoints de commande.
const ORDER_API_STATIC_TOKEN = process.env.NEXT_PUBLIC_ORDER_STATIC_TOKEN || "";

export default class UserQuery {
  route = "/auth";
  route1 = "/orders";
  route2 = "/payments";
  api: AxiosInstance;

  constructor() {
    this.api = new AxiosConfig(true).api;
  }

  // Injecté ici pour que createOrder et createGuestOrder l'incluent
  // automatiquement, sans dupliquer ce header chez chaque appelant.
  private orderRequestConfig = (): AxiosRequestConfig => ({
    headers: { "X-Api-Key": ORDER_API_STATIC_TOKEN },
  });

  login = async (data: any): Promise<any> => {
    return this.api.post(`${this.route}/login`, data).then((res) => res.data);
  };
  logout = async () => {
    return this.api.post(`${this.route}/logout`).then((res) => res.data);
  };
  register = async (data: UserRegistration) => {
    return this.api
      .post(`${this.route}/register`, data)
      .then((res) => res.data);
  };
  profile = async (): Promise<User> => {
    return this.api.get(`${this.route}/profile`).then((res) => res.data);
  };
  forgotPassword = async (data: { email: string }): Promise<void> => {
    return this.api.post(`${this.route}/forgot-password`, data).then((res) => res.data);
  };
  resetPassword = async (data: { token: string, newPassword: string }): Promise<{ message: string; mail: string }> => {
    return this.api.post(`${this.route}/reset-password`, data).then((res) => res.data);
  };
  changePassword = async (data: { oldPassword: string, newPassword: string }): Promise<void> => {
    return this.api.post(`${this.route}/change-password`, data).then((res) => res.data);
  };

  // orders
  getAllUsers = async (): Promise<User[]> => {
    return this.api.get(`${this.route}/users/get-all`).then((res) => res.data);
  };
  getMine = async (): Promise<UserOrdersResponse> => {
    return this.api.get(`${this.route1}/my-orders`).then((res) => res.data);
  };
  getOne = async (id: string): Promise<MyOrdersResponse> => {
    return this.api.get(`${this.route1}/${id}`).then((res) => res.data);
  };

  // Admin uniquement : toutes les commandes (paginées)
  getAllOrders = async (page: string, limit: string): Promise<AdminOrdersResponse> => {
    return this.api
      .get(`${this.route1}/admin/all`, { params: { page, limit } })
      .then((res) => res.data);
  };

  // Admin uniquement : toutes les commandes, page par page (pour des totaux justes)
  getEveryOrder = async (pageSize: number): Promise<AdminOrderListItem[]> => {
    // Par uuid : une commande passée pendant la lecture décale les pages et créerait des doublons
    const orders = new Map<string, AdminOrderListItem>();
    let lastPage = 1;
    for (let page = 1; page <= lastPage; page++) {
      const res = await this.getAllOrders(String(page), String(pageSize));
      res.data.forEach((order) => orders.set(order.uuid, order));
      lastPage = res.meta?.lastPage ?? 1;
    }
    return Array.from(orders.values());
  };

  // Admin uniquement : renvoie à Zelty une commande dont la synchro a échoué (statut SYNC_FAILED)
  retryZeltySync = async (uuid: string): Promise<unknown> => {
    return this.api.post(`${this.route1}/${uuid}/retry-zelty`).then((res) => res.data);
  };

  createOrder = async (data: Order): Promise<{ order: OrdersData, payment: { status: string, vendor_reference: string } }> => {
    return this.api.post(`${this.route1}`, data, this.orderRequestConfig()).then((res) => res.data);
  };

  // Commande sans compte : même payload que createOrder, route dédiée aux invités.
  // Le DTO /orders/guest exige en plus un `phone` racine ; on le dérive ici du
  // téléphone de paiement pour ne pas alourdir le payload construit par les formulaires.
  createGuestOrder = async (data: Order): Promise<{ order: OrdersData, payment: { status: string, vendor_reference: string } }> => {
    const guestPayload: Order = { ...data, phone: data.phone ?? data.payment.phone };
    return this.api.post(`${this.route1}/guest`, guestPayload, this.orderRequestConfig()).then((res) => res.data);
  };

  updateOrder = async (id: number, data: Partial<Order>): Promise<UserOrdersResponse> => {
    return this.api.put(`${this.route1}/${id}`, data).then((res) => res.data);
  };

  deleteOrder = async (id: number): Promise<UserOrdersResponse> => {
    return this.api.delete(`${this.route1}/${id}`).then((res) => res.data);
  };

  status = async (ref: string): Promise<checkTransactionStatus> => {
    return this.api
      .get(`${this.route2}/status?vendor_reference=${ref}`)
      .then((res) => res.data);
  };
  retryPaiement = async (data: Retry): Promise<checkTransactionStatus> => {
    return this.api.post(`${this.route2}/retry`, data).then((res) => res.data);
  };
}