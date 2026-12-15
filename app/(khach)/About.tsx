import Link from "next/link";
import { getCachedPublicContentPage, getCachedPublicLocations, getCachedPublicNews } from "./content-data";

export async function About({ city, full = false }: {city:string|null; full?:boolean}) {
  const [about, branches, posts] = await Promise.all([
    getCachedPublicContentPage("ve-chung-toi"), getCachedPublicLocations(), getCachedPublicNews(),
  ]);
  const local = branches.filter(b => !city || b.city === city);
  return (
    <section className="board aboutX" aria-label="Về chúng tôi">
      {!full && <div className="boardHead">
        <h2>Về chúng tôi</h2>
        <Link href="/ve-chung-toi">Khám phá X →</Link>
      </div>}
      <div className="aboutGrid">
        <div className="aboutStory">
          <h3>X Kịch Bản Sát</h3>
          <p>{(!full && about?.description) || "Ở X, mỗi người nhận một vai và một phần câu chuyện. Cùng bạn bè lần theo manh mối, hoặc ghép kèo để gặp những bạn diễn mới."}</p>
          <Link href="/huong-dan-tan-thu">Lần đầu đến chơi →</Link>
        </div>
        <div className="aboutPlaces">
          <div className="aboutHead"><h3>{city ? "Cơ sở tại " + city : "Các cơ sở"}</h3><Link href="/co-so">Xem tất cả →</Link></div>
          {local.map(b => (
            <div key={b.slug} className="aboutPlace">
              <div>
                <Link href={"/co-so/"+b.slug}>{b.name}</Link>
                <span>{[!city && b.city, b.openingHours].filter(Boolean).join(" · ")}</span>
                {b.address && !/minh ho[ạa]|demo/i.test(b.address) && <span>{b.address}</span>}
              </div>
              {b.mapUrl && /^https:\/\//i.test(b.mapUrl)
                ? <a href={b.mapUrl} target="_blank" rel="noreferrer" aria-label={"Chỉ đường đến "+b.name}>Chỉ đường ↗</a>
                : <Link href={"/co-so/"+b.slug} aria-label={"Thông tin cơ sở "+b.name}>Chi tiết →</Link>}
            </div>
          ))}
          {!local.length && <p>Tiệm đang cập nhật thông tin cơ sở tại đây.</p>}
        </div>
      </div>
      {!!posts.length && <div className="aboutUpdates">
        <div className="aboutHead"><h3>Chuyện ở tiệm</h3><Link href="/tin-tuc">Tất cả tin →</Link></div>
        {posts.slice(0,3).map(p=><Link key={p.slug} href={"/tin-tuc/"+p.slug}>{p.title} <span aria-hidden="true">↗</span></Link>)}
      </div>}
    </section>
  );
}
