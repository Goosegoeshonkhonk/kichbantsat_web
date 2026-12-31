type Offer = {
  id: string;
  kind: string;
  title: string;
  cta: string;
  href: string;
  mobile: string;
  desktop: string;
  alt: string;
  days: number;
};
export function Promotion({ offer, preview = false }: { offer?: Offer; preview?: boolean }) {
  if (!offer) return null;
  const card = (
    <div className="promoCard">
      <picture>
        <source media="(max-width:600px)" srcSet={offer.mobile} />
        <img loading="lazy" src={offer.desktop} alt={offer.alt} />
      </picture>
      <div>
        <strong>{offer.title}</strong>
        <a href={offer.href}>{offer.cta} →</a>
      </div>
    </div>
  );
  return (
    <aside className="promoWrap" aria-label="Ưu đãi">
      {card}
      {!preview && offer.kind === "popup" && (
        <dialog aria-label={offer.title} data-offer={offer.id} data-days={offer.days}>
          <form method="dialog">
            <button type="submit" aria-label="Đóng ưu đãi">
              ×
            </button>
          </form>
          {card}
        </dialog>
      )}
    </aside>
  );
}
