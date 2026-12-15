import { publicPage } from "@/lib/seo";
import Link from "next/link";
export const metadata = publicPage(
  "/huong-dan-tan-thu",
  "Hướng dẫn tân thủ",
  "Lần đầu chơi Kịch Bản Sát tại X. Cách chọn hồ sơ, nhận vai, khám phá và khép lại câu chuyện.",
);
export default function Page() {
  return (
    <main className="nightPage">
      <h1>Lần đầu chơi Kịch Bản Sát?</h1>
      <p>Bạn không cần học thoại. DM là người dẫn chuyện, sẽ giải thích luật và giúp cả bàn bắt nhịp.</p>
      <ol className="steps">
        {[
          ["Chọn câu chuyện", "Xem số vai, thời lượng và mức kinh dị. Đi lẻ thì vào một kèo đang thiếu người."],
          ["Nhận vai", "Đọc riêng hồ sơ nhân vật. Hỏi DM nếu bạn chưa rõ điều gì cần giữ kín."],
          ["Khám phá", "Trò chuyện, đối chiếu manh mối hoặc cùng làm nhiệm vụ. Bạn có thể xin gợi ý bất cứ lúc nào."],
          ["Hạ màn", "Tùy câu chuyện, cả nhóm bỏ phiếu hoặc chọn kết cục. DM sẽ cùng bạn gỡ những bí mật còn lại."],
        ].map(([title, text], i) => (
          <li className="note" key={title}>
            <small>0{i + 1}</small>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <Link className="redLink" href="/kich-ban?bo=de">
        Kịch bản dễ nhập môn →
      </Link>{" "}
      <Link className="paperLink" href="/ghep-keo">
        Ghép kèo →
      </Link>
    </main>
  );
}
