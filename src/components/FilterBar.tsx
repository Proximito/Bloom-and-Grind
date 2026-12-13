// B1: filters for /products. A plain GET form, so the filters work without JavaScript and survive reloads.
import { BREW_METHODS } from "@/lib/validation";

const brewNames: Record<string, string> = {
  "pour-over": "Pour-over",
  immersion: "Immersion",
  "cold-brew": "Cold brew",
  espresso: "Espresso",
  moka: "Moka pot",
};

const field = "rounded-lg border border-line bg-paper px-3 py-2 text-sm";

type Current = { q?: string; category?: string; minPrice?: number; maxPrice?: number; brew?: string; inStock?: string; sort: string };

export function FilterBar({ current }: { current: Current }) {
  return (
    <form action="/products" method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-cream p-4" aria-label="Filter products">
      {current.q && <input type="hidden" name="q" value={current.q} />}
      {current.category && <input type="hidden" name="category" value={current.category} />}
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Min price (lei)</span>
        <input name="minPrice" type="number" min={0} defaultValue={current.minPrice} className={`${field} w-28`} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Max price (lei)</span>
        <input name="maxPrice" type="number" min={0} defaultValue={current.maxPrice} className={`${field} w-28`} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Brew method</span>
        <select name="brew" defaultValue={current.brew ?? ""} className={field}>
          <option value="">Any</option>
          {BREW_METHODS.map((m) => (
            <option key={m} value={m}>
              {brewNames[m]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Sort by</span>
        <select name="sort" defaultValue={current.sort} className={field}>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input name="inStock" type="checkbox" value="1" defaultChecked={current.inStock === "1"} />
        In stock only
      </label>
      <button type="submit" className="rounded-lg bg-espresso px-4 py-2 text-sm font-semibold text-cream hover:bg-bean">
        Apply filters
      </button>
    </form>
  );
}
