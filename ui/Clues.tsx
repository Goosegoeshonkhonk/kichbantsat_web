const hints: Record<string, string[]> = {
  "vu-nha-quan": ["Phòng khóa trái", "Sáu vị khách", "Nếu chẳng ai ra ngoài, ai đã khóa cửa?"],
  "nien-luan": ["Chiếc đồng hồ", "Vòng lặp", "Để ý thứ duy nhất không lặp lại."],
  "100-cach-chet-cua-nguoi-yeu-cu": ["Một đêm", "Năm lời kể", "Thử xếp các lời kể theo thứ tự thời gian."],
  "thuoc-duoc-den": ["Hoa đen", "Hiện trường", "Có ai đã đến trước khi hoa rơi?"],
  "yandere-3": ["Ký ức", "Sáu người", "Hai người có thể nhớ cùng một chuyện khác nhau đến đâu?"],
  "thong-bao-tim-nguoi": ["Tờ thông báo", "Người trở về", "Ai là người cuối cùng còn nhớ gương mặt ấy?"],
};
export function Clues({ slug }: { slug: string }) {
  const hint = hints[slug];
  if (!hint) return null;
  return (
    <details className="threads">
      <summary aria-label={"Nối manh mối " + hint[0] + " và " + hint[1]}>
        <span>{hint[0]}</span>
        <span>{hint[1]}</span>
        <svg viewBox="0 0 100 20" aria-hidden="true" preserveAspectRatio="none">
          <path d="M0,3 Q50,18 100,3" pathLength="1" />
        </svg>
      </summary>
      <p>{hint[2]}</p>
    </details>
  );
}
