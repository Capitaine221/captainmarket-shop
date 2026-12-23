export type NavLink = { title: string; href: string };

/** Brand collections, listed in the menu under the main categories. */
export const brandCollections: NavLink[] = [
  { title: "CHR0M3 H34RTS T-shirt", href: "/category/chr0m3-h34rts-t-shirt" },
  { title: "B4P3 T-shirt", href: "/category/b4p3-tee" },
  { title: "3ssentials T-shirt", href: "/category/3ssentials-t-shirt-collection" },
  { title: "B4P3 Hoodies and Sweatshirts", href: "/category/b4p3-hoodies" },
  { title: "3ssentials Hoodies and Sweatshirts", href: "/category/essentials-hoodies-and-sweatshirts" },
];

export const helpMenu: NavLink[] = [
  { title: "Contact", href: "/pages/contact" },
  { title: "Privacy policy", href: "/policies/privacy-policy" },
  { title: "Wishlist", href: "/pages/wishlist" },
  { title: "Account", href: "/account" },
];
