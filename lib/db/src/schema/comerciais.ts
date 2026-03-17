import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const comerciaisTable = pgTable("comerciais", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  email: text("email").notNull().unique(),
  tokenConsulta: text("token_consulta").unique().default(sql`md5(random()::text)`),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
});

export const insertComercialSchema = createInsertSchema(comerciaisTable).omit({
  id: true,
  criadoEm: true,
});

export type InsertComercial = z.infer<typeof insertComercialSchema>;
export type Comercial = typeof comerciaisTable.$inferSelect;
