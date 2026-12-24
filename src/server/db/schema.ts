import { sql } from 'drizzle-orm';
import {
  boolean, index, jsonb, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

import { CATEGORY_KEYS, SKIN_TYPE_KEYS, type Concern, type Sensitivity, type SkinType } from '../../shared/constants';
import type { Explanation, Verdict } from '../../shared/types';

/*
 * Every table has row level security on with no policies. Supabase exposes the `public` schema through
 * its REST API, and this blocks that path entirely. The app's own server connects as the table owner,
 * which RLS does not restrict, so all access goes through the authenticated API routes.
 */

export const skinTypeEnum = pgEnum('skin_type', SKIN_TYPE_KEYS);
export const categoryEnum = pgEnum('product_category', CATEGORY_KEYS);
export const productSourceEnum = pgEnum('product_source', ['open_beauty_facts', 'user']);

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt,
}).enableRLS();

const userId = () => uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' });

export const sessions = pgTable('sessions', {
  /** SHA-256 of the bearer token, so a leaked table cannot be used to sign in. */
  tokenHash: text('token_hash').primaryKey(),
  userId: userId(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt,
}, (t) => [index('sessions_user_idx').on(t.userId)]).enableRLS();

export const skinProfiles = pgTable('skin_profiles', {
  userId: userId().primaryKey(),
  skinType: skinTypeEnum('skin_type').notNull(),
  concerns: text('concerns').array().$type<Concern[]>().notNull(),
  sensitivities: text('sensitivities').array().$type<Sensitivity[]>().notNull(),
  customSensitivities: text('custom_sensitivities').array().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const ingredients = pgTable('ingredients', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  aliases: text('aliases').array().notNull(),
  role: text('role').notNull(),
  description: text('description').notNull(),
  groups: text('groups').array().$type<Sensitivity[]>().notNull(),
  irritancy: smallint('irritancy').notNull(),
  mayClog: boolean('may_clog').notNull(),
  cautionFor: text('caution_for').array().$type<SkinType[]>().notNull(),
  helps: text('helps').array().$type<Concern[]>().notNull(),
}).enableRLS();

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  barcode: text('barcode'),
  name: text('name').notNull(),
  brand: text('brand'),
  category: categoryEnum('category').notNull().default('other'),
  imageUrl: text('image_url'),
  ingredientsText: text('ingredients_text'),
  source: productSourceEnum('source').notNull(),
  /** Set for products a user typed in. Those are private to that user. */
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'cascade' }),
  createdAt,
}, (t) => [
  uniqueIndex('products_shared_barcode_idx').on(t.barcode).where(sql`${t.createdBy} is null`),
  index('products_category_idx').on(t.category),
  index('products_created_by_idx').on(t.createdBy),
]).enableRLS();

const productId = () => uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' });

export const savedProducts = pgTable('saved_products', {
  userId: userId(),
  productId: productId(),
  createdAt,
}, (t) => [
  primaryKey({ columns: [t.userId, t.productId] }),
  index('saved_products_product_idx').on(t.productId),
]).enableRLS();

export const checks = pgTable('checks', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: userId(),
  productId: productId(),
  verdict: text('verdict').$type<Verdict>().notNull(),
  score: smallint('score'),
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('checks_user_time_idx').on(t.userId, t.checkedAt.desc()),
  index('checks_product_idx').on(t.productId),
]).enableRLS();

/** AI explanations, keyed by a hash of what was explained so they refresh when the result changes. */
export const explanations = pgTable('explanations', {
  userId: userId(),
  productId: productId(),
  inputHash: text('input_hash').notNull(),
  content: jsonb('content').$type<Explanation>().notNull(),
  createdAt,
}, (t) => [
  primaryKey({ columns: [t.userId, t.productId] }),
  index('explanations_product_idx').on(t.productId),
]).enableRLS();
