import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { comerciaisTable } from "./comerciais";

export const leadStatusEnum = ["nova", "atribuida", "contactada", "potencial", "convertida", "perdida"] as const;
export type LeadStatus = (typeof leadStatusEnum)[number];

export const leadOrigemEnum = ["typeform", "anuncio", "comercial"] as const;
export type LeadOrigem = (typeof leadOrigemEnum)[number];

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  email: text("email").notNull(),
  telefone: text("telefone"),
  empresa: text("empresa"),
  descricao: text("descricao"),
  status: text("status").notNull().default("nova"),
  origem: text("origem"),
  dataEntrada: timestamp("data_entrada").defaultNow().notNull(),
  dataEnvioComercial: timestamp("data_envio_comercial"),
  dataUltimoContacto: timestamp("data_ultimo_contacto"),
  nif: text("nif"),
  gamaMax: text("gama_max"),
  setorAtividade: text("setor_atividade"),
  volumeNegocios: text("volume_negocios"),
  numTrabalhadores: text("num_trabalhadores"),
  processarSalarios: text("processar_salarios"),
  contabilidadeInterna: text("contabilidade_interna"),
  numUtilizadores: text("num_utilizadores"),
  pontosVenda: text("pontos_venda"),
  notas: text("notas"),
  comercialId: integer("comercial_id").references(() => comerciaisTable.id),
  arquivada: boolean("arquivada").notNull().default(false),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({
  id: true,
  dataEntrada: true,
});

export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
