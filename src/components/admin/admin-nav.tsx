"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Estadías" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/carta", label: "Carta" },
  { href: "/admin/auditoria", label: "Auditoría" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Panel de la dueña" className="flex flex-wrap gap-1.5">
      {links.map((link) => {
        const active =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-label-md transition-colors duration-150 ${
              active
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-subtle"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
