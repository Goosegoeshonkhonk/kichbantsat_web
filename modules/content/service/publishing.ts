import { withService } from "@/db/client";
import { getPublishedNews, getPublishedPage, listPublishedFaq, listPublishedNews, listPublishedPages } from "../repo/publishing";

export const getPublicNews = () => withService((tx) => listPublishedNews(tx));
export const getPublicNewsPost = (slug: string) => withService((tx) => getPublishedNews(tx, slug));
export const getPublicContentPage = (slug: string) => withService((tx) => getPublishedPage(tx, slug));
export const getPublicContentPages = () => withService((tx) => listPublishedPages(tx));
export const getPublicFaq = () => withService((tx) => listPublishedFaq(tx));
