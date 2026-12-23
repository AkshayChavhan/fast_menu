// A plain module: the server layout and the client nav both read this list.
export const SITE_PAGES = [
  { href: "/features", label: "Features" },
  { href: "/guest-menu", label: "Guest menu" },
  { href: "/table-ordering", label: "Table ordering" },
  { href: "/waiter-and-kitchen", label: "Waiter & kitchen" },
  { href: "/pricing", label: "Pricing" },
] as const;
