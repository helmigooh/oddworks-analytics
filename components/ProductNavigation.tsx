import Link from "next/link"

type ProductArea =
  | "health"
  | "behaviour"
  | "experimentation"

const items = [
  {
    key: "health",
    label: "Customer Health",
    href: "/"
  },
  {
    key: "behaviour",
    label: "Behaviour Insights",
    href: "/behaviour"
  },
  {
    key: "experimentation",
    label: "Experimentation",
    href: "/experimentation"
  }
] as const

export default function ProductNavigation({
  active
}: {
  active: ProductArea
}) {
  return (
    <nav
      aria-label="Product navigation"
      className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm"
    >
      {items.map(item => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={active === item.key ? "page" : undefined}
          className={
            active === item.key
              ? "border-b-2 border-slate-900 pb-1 font-semibold text-slate-900"
              : "border-b-2 border-transparent pb-1 text-slate-500 transition hover:text-slate-900"
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
