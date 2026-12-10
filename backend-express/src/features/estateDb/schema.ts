/**
 * v2.2.363 土地情報DB：拡張機能から届く本文の形（zod）。
 *
 * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列 items は JSON の文字列で受けて ② で parse する。
 * ⚠️ 長すぎる文字列は弾かずに切り詰める（サイトの表記が長くなっただけで1ページ分を捨てない）。
 */
import { z } from 'zod';
import { SITES } from './sites';

export const MAX_ITEMS = 200;

/** 文字列に揃えて前後の空白を除き、max 文字で切る。null・undefined は空 */
const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());

export const itemSchema = z.object({
  siteListingId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,32}$/, '物件番号の形が正しくありません'),
  url: text(500),
  title: text(255),
  propertyType: text(100),
  priceText: text(100),
  landAreaText: text(100),
  tsuboPriceText: text(50),
  coverageText: text(50),
  floorAreaText: text(50),
  addressRaw: text(255),
  access: text(500),
  useDistrict: text(100),
  buildingCondition: text(100),
  transactionType: text(100),
  rights: text(100),
  currentStatus: text(100),
  company: text(255),
  siteFields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).catch({}),
  raw: z.record(z.string(), z.string()).catch({}),
});
export type EstateItem = z.infer<typeof itemSchema>;

export const importSchema = z.object({
  site: z.enum(SITES, { message: 'site が正しくありません' }),
  pageUrl: text(1000),
  extVersion: text(20),
  parserVersion: text(20),
  items: z.string({ message: 'items（JSON の文字列）がありません' }),
  /** v2.2.376 拡張機能が一覧のページ送りから読んだ最後のページ番号（読めなければ無し。古い拡張機能も無し） */
  lastPage: z.coerce.number().int().min(1).max(5000).nullable().optional().catch(null),
});
