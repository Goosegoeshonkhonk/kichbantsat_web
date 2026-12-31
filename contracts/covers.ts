import menuCovers from "./menu-covers.json";
// Bundled assets are shared by the editor, the card and the full-screen scene.
export const covers = [
  ["nyc", "100 cách chết của người yêu cũ", "duo-1", 26],
  ["timnguoi", "Thông báo tìm người", "people-2", 29],
  ["thuocduoc", "Thược Dược Đen", "people-0", 34],
  ["nienluan", "Niên Luân", "duo-0", 56],
  ["nhaquan", "Vụ Nha Quán", "hero-0", 38],
  ["yandere", "Yandere 3", "people-1", 34],
] as const;
export const localImages = [
  ...menuCovers,
  ...covers.map(([file, name]) => ({ url: "/covers/" + file + ".jpg", label: name })),
  ...covers.map(([, name, scene]) => ({
    url: "/illustrations/" + scene + "-960.webp",
    label: "Minh họa · " + name,
  })),
  { url: "/illustrations/story-archive.webp", label: "Kho hồ sơ" },
  { url: "/illustrations/story-theatre.webp", label: "Sân khấu" },
];
export function validImage(url: string) {
  return localImages.some((item) => item.url === url) || /^https:\/\/[^/\s]+\//i.test(url);
}
