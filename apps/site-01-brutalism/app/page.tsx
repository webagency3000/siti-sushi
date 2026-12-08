import Link from "next/link";
import { DAY_TYPE_LABEL, formatEuro, nowIn, resolveDay } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { fullAddress } from "@sushi/web/server/format";
import { Shell } from "@/components/Shell";
import { MaskReveal, RevealLines, Rise } from "@/components/motion/Reveal";
import { Parallax, ScrollSlide } from "@/components/motion/Parallax";
import { QuickBooking } from "@/components/QuickBooking";
import { TariffBoard } from "@/components/TariffBoard";
import { visibleProducts } from "@/lib";

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

export default async function Home() {
  const d = await getSiteData();
  const { restaurant: r, settings: s, calendar } = d;
  const now = nowIn(s.timezone);
  const today = resolveDay(now.date, calendar);
  const products = visibleProducts(d);
  const cats = d.categories.filter((c) => products.some((p) => p.categoryId === c.id));
  const withImages = products.filter((p) => p.imageUrl).slice(0, 3);
  const boxes = products.filter((p) => p.isBox).slice(0, 6);
  const streetNumber = r.addressLine.match(/\d+/)?.[0];
  const coords = r.latitude != null && r.longitude != null ? `${r.latitude.toFixed(4)}°N ${r.longitude.toFixed(4)}°E` : null;
  const todayWeekday = new Date(`${now.date}T12:00:00Z`).getUTCDay();
  let section = 0;
  const idx = () => String(++section).padStart(2, "0");

  return (
    <Shell>
      {/* HERO */}
      <section className="relative overflow-hidden bg-ink text-ice">
        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-[1600px] grid-cols-12 gap-x-4 px-4 pb-8 pt-10 md:px-8 md:pt-14">
          <div className="label col-span-12 flex flex-wrap justify-between gap-2 text-concrete">
            <span>{r.cuisine}</span>
            <span>{r.city}{r.province && ` (${r.province})`}</span>
            {coords && <span className="hidden sm:inline">{coords}</span>}
          </div>
          <div className="relative z-10 col-span-12 self-center lg:col-span-8">
            <RevealLines lines={["Raw.", "Pure.", <span key="o" className="text-blood">Obsessed.</span>]} className="display text-[clamp(2.8rem,12.5vw,15rem)] lg:text-[8.4vw] 2xl:text-[9vw]" delay={0.35} />
          </div>
          <div className="relative col-span-12 mt-8 lg:col-span-4 lg:mt-0 lg:self-stretch">
            <MaskReveal from="right" delay={0.6} className="h-full min-h-[320px]">
              <Parallax speed={0.15} className="h-full">
                {r.heroImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.heroImageUrl} alt={`Sushi da ${r.name}`} className="h-full min-h-[320px] w-full scale-110 object-cover grayscale-[15%]" />
                ) : (
                  <div className="flex h-full min-h-[320px] items-center justify-center bg-blood">
                    <span lang="ja" aria-hidden className="select-none text-[clamp(10rem,22vw,22rem)] font-black leading-none text-ink">生</span>
                  </div>
                )}
              </Parallax>
            </MaskReveal>
          </div>
          <div className="col-span-12 mt-10 flex flex-col gap-6 border-t border-ice/20 pt-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="label text-concrete">Oggi</div>
              <div className="text-xl font-bold md:text-2xl">
                {today.closed ? <>Chiuso{today.labels.length > 0 && <span className="text-concrete"> · {today.labels.join(", ")}</span>}</> : today.services.map((x) => `${x.opens}–${x.closes}`).join("  ·  ")}
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {s.bookingEnabled && <Link href="/prenota" className="btn btn-red">Prenota un tavolo <span aria-hidden>→</span></Link>}
              {s.takeawayEnabled && <Link href="/asporto" className="btn text-ice hover:bg-ice hover:text-ink">Ordina da asporto</Link>}
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-y-2 border-ink bg-blood py-3 text-ice" aria-hidden>
        <div className="marquee flex w-max gap-8 whitespace-nowrap">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="display flex gap-8 text-3xl md:text-5xl">
              {["Sushi", "Sashimi", "Cucina cinese", "Al tavolo", "Da asporto", "Opzioni vegetariane", r.city].map((w) => <span key={w} className="flex gap-8">{w}<span className="text-ink">■</span></span>)}
            </div>
          ))}
        </div>
      </div>

      {/* 01 MENU */}
      <section className="relative overflow-hidden" aria-labelledby="h-menu">
        <ScrollSlide distance={8} className="pointer-events-none absolute -top-[2vw] right-0 select-none">
          <span className="display block text-[38vw] text-ink/[0.06]" aria-hidden>{idx()}</span>
        </ScrollSlide>
        <div className="relative mx-auto grid max-w-[1600px] gap-12 px-4 py-24 md:px-8 lg:grid-cols-12 lg:py-36">
          <div className="lg:col-span-5">
            <div className="label mb-6 text-blood">{String(section).padStart(2, "0")} — Il menu</div>
            <RevealLines as="h2" lines={["Alla", "carta."]} className="display text-[clamp(3.5rem,9vw,9rem)]" />
            <Rise className="mt-8 max-w-md text-lg text-ink/70">
              <p id="h-menu">Specialità giapponesi e cinesi preparate al momento. Chiedi pure: il personale adatta volentieri i piatti per allergie, intolleranze ed esigenze vegetariane.</p>
            </Rise>
            <Rise delay={0.1} className="mt-8"><Link href="/menu" className="btn btn-ink">Tutto il menu <span aria-hidden>→</span></Link></Rise>
          </div>
          <div className="lg:col-span-7">
            {cats.length ? (
              <ul className="border-t-2 border-ink">
                {cats.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`/menu?c=${c.slug}`} className="group flex items-baseline gap-4 border-b-2 border-ink px-2 py-5 transition-colors duration-150 hover:bg-ink hover:text-ice md:gap-8 md:py-7">
                      <span className="label w-8 text-concrete group-hover:text-blood">{String(i + 1).padStart(2, "0")}</span>
                      <span className="display flex-1 text-[clamp(1.8rem,4.6vw,4.2rem)] transition-transform duration-300 ease-[var(--ease-brutal)] group-hover:translate-x-3">{c.name}</span>
                      <span className="label text-concrete group-hover:text-ice">{products.filter((p) => p.categoryId === c.id).length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="label text-concrete">Menu in pubblicazione.</p>}
          </div>
          {withImages.length > 0 && (
            <div className="grid grid-cols-12 gap-4 lg:col-span-12">
              {withImages.map((p, i) => (
                <MaskReveal key={p.id} from={i % 2 ? "top" : "bottom"} delay={i * 0.12} className={i === 0 ? "col-span-12 md:col-span-7 md:row-span-2" : "col-span-6 md:col-span-5"}>
                  <figure className="group relative h-full overflow-hidden bg-ink">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.imageUrl!} alt={p.name} loading="lazy" className={`w-full object-cover transition-transform duration-700 ease-[var(--ease-brutal)] group-hover:scale-105 ${i === 0 ? "aspect-[4/5] md:h-full" : "aspect-square"}`} />
                    <figcaption className="label absolute bottom-0 left-0 bg-ink px-3 py-2 text-ice">{p.name}</figcaption>
                  </figure>
                </MaskReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 02 BOX */}
      <section className="bg-ink text-ice" aria-labelledby="h-box">
        <div className="mx-auto max-w-[1600px] px-4 py-24 md:px-8 lg:py-36">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="label mb-6 text-blood">{idx()} — Sushi box</div>
              <RevealLines as="h2" lines={["Box &", "specialità."]} className="display text-[clamp(3.5rem,9vw,9rem)]" />
            </div>
            <Link id="h-box" href="/box" className="btn text-ice hover:bg-ice hover:text-ink">Tutte le box <span aria-hidden>→</span></Link>
          </div>
          {boxes.length ? (
            <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
              {boxes.map((b, i) => (
                <Link key={b.id} href={s.takeawayEnabled ? "/asporto" : "/box"} className="group relative w-[78vw] shrink-0 snap-start border-2 border-ice/20 transition-colors hover:border-blood sm:w-[46vw] lg:w-[30vw]">
                  <span className="display absolute right-3 top-2 z-10 text-6xl text-ice/20 transition-colors group-hover:text-blood">{String(i + 1).padStart(2, "0")}</span>
                  {b.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.imageUrl} alt={b.name} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[3/4] items-end bg-[repeating-linear-gradient(135deg,#111_0_14px,#090909_14px_28px)] p-4"><span className="label text-concrete">Foto in arrivo</span></div>
                  )}
                  <div className="flex items-baseline justify-between gap-3 p-4">
                    <span className="display text-2xl">{b.name}{b.isDemo && <span className="label ml-2 bg-blood px-1 align-middle">demo</span>}</span>
                    <span className="font-mono text-lg">{formatEuro(b.variants.length ? Math.min(...b.variants.map((v) => v.priceCents)) : b.priceCents)}</span>
                  </div>
                  {b.pieces && <div className="label px-4 pb-4 text-concrete">{b.pieces} pezzi</div>}
                </Link>
              ))}
            </div>
          ) : <p className="label text-concrete">Le box saranno pubblicate a breve.</p>}
        </div>
      </section>

      {/* 03 ALL YOU CAN EAT */}
      {s.ayceEnabled && (
        <section aria-labelledby="h-ayce" className="border-b-2 border-ink">
          <div className="mx-auto max-w-[1600px] px-4 py-24 md:px-8 lg:py-36">
            <div className="mb-14 grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="label mb-6 text-blood">{idx()} — Formula</div>
                <RevealLines as="h2" lines={["All you", "can eat."]} className="display text-[clamp(3.5rem,9vw,9rem)]" />
              </div>
              <Rise className="self-end text-lg text-ink/70 lg:col-span-5">
                <p id="h-ayce">Oltre al menu alla carta, puoi scegliere la formula All You Can Eat. Oggi vale la tariffa <strong className="text-ink">{DAY_TYPE_LABEL[today.dayType].toLowerCase()}</strong>.</p>
                <Link href="/prezzi" className="label mt-4 inline-block underline decoration-2 underline-offset-4 hover:text-blood">Condizioni e prezzi bambini →</Link>
              </Rise>
            </div>
            <TariffBoard tariffs={d.tariffs} todayType={today.closed ? null : today.dayType} />
          </div>
        </section>
      )}

      {/* PRENOTA — full-width red */}
      {s.bookingEnabled && (
        <section className="relative overflow-hidden bg-blood text-ice" aria-labelledby="h-book">
          <ScrollSlide distance={10} className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap">
            <span className="display block text-[30vw] text-ink/15" aria-hidden>Prenota Prenota</span>
          </ScrollSlide>
          <div className="relative mx-auto grid max-w-[1600px] gap-10 px-4 py-24 md:px-8 lg:grid-cols-12 lg:py-32">
            <div className="lg:col-span-6">
              <div className="label mb-6 text-ink">{idx()} — Tavoli</div>
              <RevealLines as="h2" lines={["Il tuo", "tavolo."]} className="display text-[clamp(3.5rem,10vw,10rem)]" />
              <p id="h-book" className="mt-6 max-w-md text-lg">Disponibilità in tempo reale. Conferma immediata via email.</p>
            </div>
            <div className="self-end lg:col-span-6">
              <QuickBooking minDate={now.date} maxParty={s.booking.maxPartySize} />
            </div>
          </div>
        </section>
      )}

      {/* INFO */}
      <section aria-labelledby="h-info">
        <div className="mx-auto grid max-w-[1600px] gap-12 px-4 py-24 md:px-8 lg:grid-cols-12 lg:py-36">
          <div className="lg:col-span-5">
            <div className="label mb-6 text-blood">{idx()} — Dove</div>
            {streetNumber && <div className="display text-[clamp(8rem,26vw,24rem)] leading-[0.75]" aria-hidden>{streetNumber}</div>}
            <h2 id="h-info" className="mt-6 text-2xl font-bold">{fullAddress(r)}</h2>
            <div className="mt-6 flex flex-wrap gap-3">
              <a className="btn btn-ink" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name}, ${fullAddress(r)}`)}`} target="_blank" rel="noopener">Indicazioni <span aria-hidden>↗</span></a>
              {r.phone && <a className="btn btn-line" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a>}
              {r.whatsapp && <a className="btn btn-line" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a>}
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <div className="label mb-6 text-concrete">Orari</div>
            <table className="w-full border-t-2 border-ink text-lg">
              <caption className="sr-only">Orari di apertura</caption>
              <tbody>
                {DAYS.map((wd) => {
                  const h = calendar.openingHours.filter((x) => x.weekday === wd).sort((a, b) => a.opens.localeCompare(b.opens));
                  const isToday = wd === todayWeekday;
                  return (
                    <tr key={wd} className={`border-b-2 border-ink ${isToday ? "bg-ink text-ice" : ""}`}>
                      <th scope="row" className="px-2 py-3 text-left font-black uppercase">{DAY_NAMES[wd]}{isToday && <span className="label ml-2 text-blood">oggi</span>}</th>
                      <td className="px-2 py-3 text-right font-mono">{h.length ? h.map((x) => `${x.opens}–${x.closes}`).join("  ") : "Chiuso"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {today.labels.length > 0 && !today.closed && <p className="label mt-3 text-concrete">Oggi: {today.labels.join(", ")}</p>}
          </div>
        </div>
      </section>
    </Shell>
  );
}
