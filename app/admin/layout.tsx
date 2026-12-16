import Link from "next/link";

const nav = [
  { href: "/admin/opsaetning", label: "Opsætning" },
  { href: "/admin/tilmeldinger", label: "Tilmeldinger" },
  // Check-in, point og resultater tilføjes efterhånden.
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/admin" className="font-semibold">
            Cykelringridning · Admin
          </Link>
          <nav className="flex gap-3 text-sm">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="text-zinc-600 hover:text-zinc-900">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {process.env.NODE_ENV !== "production" && (
        <div className="bg-amber-100 px-4 py-1 text-center text-xs text-amber-900">
          Udviklingstilstand — login er endnu ikke implementeret
        </div>
      )}
      <main className="mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
