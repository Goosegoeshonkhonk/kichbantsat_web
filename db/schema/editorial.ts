import { boolean, integer, jsonb, pgTable, text, timestamp, uuid, check, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { staff } from "./staff";
import { locations } from "./locations";

export const promotions = pgTable("promotions", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind",{enum:["banner","popup"]}).notNull(),
  title:text("title").notNull(),
  cta:text("cta").notNull(),
  href:text("href").notNull(),
  desktop:text("desktop").notNull(),
  mobile:text("mobile").notNull(),
  alt:text("alt").notNull(),
  city:text("city"),
  locationId:uuid("location_id").references(()=>locations.id,{onDelete:"restrict"}),
  startsAt:timestamp("starts_at",{withTimezone:true}).notNull(),
  endsAt:timestamp("ends_at",{withTimezone:true}).notNull(),
  priority:integer("priority").notNull(),
  days:integer("days").notNull().default(7),
  published:boolean("published").notNull().default(false),
  editor:uuid("editor").notNull().references(()=>staff.id),
  createdAt:timestamp("created_at",{withTimezone:true}).defaultNow().notNull(),
}, t=>[check("promotion_timing",sql`${t.startsAt}<${t.endsAt} and ${t.days} between 7 and 90`),
check("promotion_kind",sql`${t.kind} in ('banner','popup')`)]).enableRLS();

export const rankingIssues = pgTable("ranking_issues",{
  id:uuid("id").primaryKey().defaultRandom(),
  market:text("market").notNull().default("cn"),
  period:text("period",{enum:["day","month","quarter","year"]}).notNull(),
  startsAt:timestamp("starts_at",{withTimezone:true}).notNull(),
  endsAt:timestamp("ends_at",{withTimezone:true}).notNull(),
  source:text("source").notNull(),
  method:text("method").notNull(),
  entries:jsonb("entries").$type<{rank:number;original:string;slug:string}[]>().notNull(),
  published:boolean("published").notNull().default(false),
  editor:uuid("editor").notNull().references(()=>staff.id),
  createdAt:timestamp("created_at",{withTimezone:true}).defaultNow().notNull(),
},t=>[check("ranking_window",sql`${t.startsAt} < ${t.endsAt} and ${t.market}='cn' and ${t.period} in ('day','month','quarter','year')`),
  uniqueIndex("one_public_ranking").on(t.market,t.period,t.startsAt).where(sql`${t.published}`)]).enableRLS();
