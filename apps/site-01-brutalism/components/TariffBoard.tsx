import { DAY_TYPE_HINT, DAY_TYPE_LABEL, SERVICE_LABEL, formatEuro, tariffGrid, type AyceTariff, type DayType } from "@sushi/core";

/** The four AYCE tariffs as a bold typographic board. `detailed` adds children, cover, supplements and conditions. */
export function TariffBoard({ tariffs, todayType, detailed = false }: { tariffs: AyceTariff[]; todayType: DayType | null; detailed?: boolean }) {
  return (
    <div className="grid border-l-2 border-t-2 border-ink sm:grid-cols-2">
      {tariffGrid(tariffs).map(({ service, dayType, tariff }) => {
        const price = tariff?.adultPriceCents;
        return (
          <div key={`${service}-${dayType}`} className={`group border-b-2 border-r-2 border-ink p-6 transition-colors duration-150 hover:bg-blood hover:text-ice md:p-10 ${dayType === "holiday" ? "bg-ink text-ice" : ""}`}>
            <div className="label flex justify-between gap-2 text-concrete group-hover:text-ice">
              <span>{DAY_TYPE_LABEL[dayType]} · {DAY_TYPE_HINT[dayType]}</span>
              {todayType === dayType && <span className="bg-blood px-1 text-ice group-hover:bg-ink">oggi</span>}
            </div>
            <div className="display-cond mt-4 text-5xl md:text-6xl">{SERVICE_LABEL[service]}</div>
            <div className="display mt-6 text-[clamp(3rem,8vw,7rem)] tabular-nums">
              {price != null ? formatEuro(price).replace(/\s?€/, "") : "—"}
              {price != null && <span className="ml-2 align-top text-[0.35em]">€</span>}
            </div>
            <div className="label mt-2 text-concrete group-hover:text-ice">{price != null ? "Adulti" : "Prezzo da definire"}</div>
            {detailed && tariff && (
              <ul className="mt-6 space-y-2 border-t border-current/30 pt-4 text-base">
                {tariff.childBands.map((b) => (
                  <li key={b.label} className="flex justify-between gap-4"><span>{b.label}</span><span className="font-mono">{b.priceCents === 0 ? "gratis" : formatEuro(b.priceCents)}</span></li>
                ))}
                {tariff.coverChargeCents > 0 && <li className="flex justify-between gap-4"><span>Coperto</span><span className="font-mono">{formatEuro(tariff.coverChargeCents)} a persona</span></li>}
                {tariff.supplements.map((x) => (
                  <li key={x.name} className="flex justify-between gap-4"><span>{x.name}{x.optional ? " (facoltativo)" : ""}</span><span className="font-mono">{formatEuro(x.priceCents)} {x.perPerson ? "a pers." : "a tavolo"}</span></li>
                ))}
                <li className="label pt-2">Bevande {tariff.drinksIncluded ? "incluse" : "escluse"} · Dessert {tariff.dessertIncluded ? "incluso" : "escluso"}</li>
                {tariff.conditions && <li className="pt-2 text-sm opacity-80">{tariff.conditions}</li>}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
