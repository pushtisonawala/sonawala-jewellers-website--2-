export const PERMISSIONS = {
  "dashboard.view": "View dashboard",
  "catalogue.manage": "Manage products, stock, categories and collections",
  "rates.manage": "Change bullion rates",
  "orders.view": "View orders",
  "orders.manage": "Update orders, shipments and refunds",
  "appointments.manage": "Manage try-on bookings and enquiries",
  "customers.view": "View customers",
  "promotions.manage": "Manage coupons",
  "content.manage": "Edit site content and moderate reviews",
  "ai.manage": "Configure and monitor the AI stylist",
  "team.manage": "Assign staff roles and read the audit log",
} as const;
export type Permission = keyof typeof PERMISSIONS;

export const ROLES: { key: string; name: string; permissions: Permission[] }[] = [
  { key: "customer", name: "Customer", permissions: [] },
  { key: "showroom", name: "Showroom Staff", permissions: ["dashboard.view", "orders.view", "orders.manage", "appointments.manage", "customers.view"] },
  {
    key: "manager", name: "Store Manager",
    permissions: ["dashboard.view", "catalogue.manage", "rates.manage", "orders.view", "orders.manage", "appointments.manage", "customers.view", "promotions.manage", "content.manage", "ai.manage"],
  },
  { key: "admin", name: "Administrator", permissions: Object.keys(PERMISSIONS) as Permission[] },
];
