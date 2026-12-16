import {
  Armchair,
  ArrowUpRight,
  Baby,
  Bike,
  BookOpen,
  Dumbbell,
  Gamepad2,
  Laptop,
  Music,
  PawPrint,
  Shirt,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

const CATEGORY_ICON_RULES = [
  [/điện tử|electronic|công nghệ|tech|phone|laptop/i, Laptop],
  [/thời trang|fashion|quần|áo|giày|clothing/i, Shirt],
  [/nội thất|furniture|nhà cửa|home/i, Armchair],
  [/sách|book|truyện|văn học/i, BookOpen],
  [/gia dụng|nhà bếp|kitchen|appliance/i, Utensils],
  [/xe cộ|xe đạp|xe máy|vehicle|bike|motor/i, Bike],
  [/thể thao|dã ngoại|sport|outdoor|gym/i, Dumbbell],
  [/nhạc cụ|âm thanh|music|audio|guitar/i, Music],
  [/đồ chơi|sưu tầm|toy|collectible|game|lego/i, Gamepad2],
  [/mẹ|bé|baby|kid|trẻ em/i, Baby],
  [/làm đẹp|chăm sóc|beauty|cosmetic|nước hoa/i, Sparkles],
  [/thú cưng|pet|chó|mèo/i, PawPrint],
]

function CategoryIcon({ name, className }) {
  const normalized = String(name ?? '')
  for (const [pattern, Icon] of CATEGORY_ICON_RULES) {
    if (pattern.test(normalized)) {
      return <Icon className={className} />
    }
  }
  return <Tag className={className} />
}

/** @param {{ name: string, to: string, subCount?: number, productCount?: number }} props */
export function CategoryCard({ name, to, subCount = 0, productCount }) {
  const { t } = useTranslation()
  const hasProductCount = typeof productCount === 'number' && productCount > 0

  return (
    <Link
      to={to}
      aria-label={name}
      className="group flex min-h-16 min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-card-foreground transition-[transform,border-color,background-color,box-shadow] duration-150 outline-none hover:-translate-y-0.5 hover:border-foreground/45 hover:bg-surface-subtle/70 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transform-none"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-foreground/80 transition-[transform,colors] duration-150 group-hover:scale-105 group-hover:border-foreground/30 group-hover:bg-background group-hover:text-foreground motion-reduce:transform-none"
        >
          <CategoryIcon name={name} className="size-4" />
        </span>
        <div className="min-w-0">
          <span className="line-clamp-2 block text-sm leading-5 font-medium break-words">
            {name}
          </span>
          {hasProductCount ? (
            <span
              aria-hidden="true"
              className="mt-0.5 block text-[11px] leading-4 text-muted-foreground tabular-nums"
            >
              {t('categories.productCount', { count: productCount })}
            </span>
          ) : subCount > 0 ? (
            <span
              aria-hidden="true"
              className="mt-0.5 block text-[11px] leading-4 text-muted-foreground"
            >
              {t('categories.subCategoryCount', { count: subCount })}
            </span>
          ) : null}
        </div>
      </div>

      <ArrowUpRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transform-none"
      />
    </Link>
  )
}
