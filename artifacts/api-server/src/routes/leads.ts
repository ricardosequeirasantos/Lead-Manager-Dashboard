import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { leadsTable, comerciaisTable } from "@workspace/db/schema";
import { eq, and, ne } from "drizzle-orm";
import {
  CreateLeadBody,
  UpdateLeadBody,
  ListLeadsQueryParams,
  ArquivarLeadBody,
} from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";

const router: IRouter = Router();

function calcDiasSemContacto(lead: { dataUltimoContacto: Date | null; dataEnvioComercial: Date | null; dataEntrada: Date }) {
  const now = new Date();
  const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
  if (!refDate) return null;
  return Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24));
}

const leadSelect = {
  id: leadsTable.id,
  nome: leadsTable.nome,
  email: leadsTable.email,
  telefone: leadsTable.telefone,
  empresa: leadsTable.empresa,
  nif: leadsTable.nif,
  gamaMax: leadsTable.gamaMax,
  setorAtividade: leadsTable.setorAtividade,
  volumeNegocios: leadsTable.volumeNegocios,
  numTrabalhadores: leadsTable.numTrabalhadores,
  processarSalarios: leadsTable.processarSalarios,
  contabilidadeInterna: leadsTable.contabilidadeInterna,
  numUtilizadores: leadsTable.numUtilizadores,
  pontosVenda: leadsTable.pontosVenda,
  descricao: leadsTable.descricao,
  notas: leadsTable.notas,
  status: leadsTable.status,
  origem: leadsTable.origem,
  arquivada: leadsTable.arquivada,
  dataEntrada: leadsTable.dataEntrada,
  dataEnvioComercial: leadsTable.dataEnvioComercial,
  dataUltimoContacto: leadsTable.dataUltimoContacto,
  comercialId: leadsTable.comercialId,
  comercialNome: comerciaisTable.nome,
};

router.get("/leads", async (req, res) => {
  try {
    const query = ListLeadsQueryParams.safeParse(req.query);
    const filters = query.success ? query.data : {};

    const conditions = [];
    if (!filters.incluirArquivadas) {
      conditions.push(eq(leadsTable.arquivada, false));
    }
    if (filters.status) {
      conditions.push(eq(leadsTable.status, filters.status));
    }
    if (filters.comercialId) {
      conditions.push(eq(leadsTable.comercialId, filters.comercialId));
    }

    const rows = await db
      .select(leadSelect)
      .from(leadsTable)
      .leftJoin(comerciaisTable, eq(leadsTable.comercialId, comerciaisTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    res.json(rows.map((lead) => ({ ...lead, diasSemContacto: calcDiasSemContacto(lead) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

function coerceDates(body: Record<string, unknown>) {
  const dateFields = ["dataEnvioComercial", "dataUltimoContacto"] as const;
  const result = { ...body };
  for (const f of dateFields) {
    if (result[f] && typeof result[f] === "string") {
      result[f] = new Date(result[f] as string);
    }
  }
  return result;
}

router.post("/leads", requireAdmin, async (req, res) => {
  try {
    const body = CreateLeadBody.passthrough().parse(coerceDates(req.body));
    const [lead] = await db.insert(leadsTable).values(body).returning();
    res.status(201).json({ ...lead, comercialNome: null, diasSemContacto: calcDiasSemContacto(lead) });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.get("/leads/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const rows = await db
      .select(leadSelect)
      .from(leadsTable)
      .leftJoin(comerciaisTable, eq(leadsTable.comercialId, comerciaisTable.id))
      .where(eq(leadsTable.id, id));

    if (rows.length === 0) return res.status(404).json({ error: "Lead não encontrada" });
    const lead = rows[0];
    res.json({ ...lead, diasSemContacto: calcDiasSemContacto(lead) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.put("/leads/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const body = UpdateLeadBody.passthrough().parse(coerceDates(req.body));
    const [lead] = await db.update(leadsTable).set(body).where(eq(leadsTable.id, id)).returning();
    if (!lead) return res.status(404).json({ error: "Lead não encontrada" });

    let comercialNome: string | null = null;
    if (lead.comercialId) {
      const [com] = await db.select({ nome: comerciaisTable.nome }).from(comerciaisTable).where(eq(comerciaisTable.id, lead.comercialId));
      comercialNome = com?.nome ?? null;
    }
    res.json({ ...lead, comercialNome, diasSemContacto: calcDiasSemContacto(lead) });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.patch("/leads/:id/arquivar", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const { arquivada } = ArquivarLeadBody.parse(req.body);
    const [lead] = await db.update(leadsTable).set({ arquivada }).where(eq(leadsTable.id, id)).returning();
    if (!lead) return res.status(404).json({ error: "Lead não encontrada" });

    let comercialNome: string | null = null;
    if (lead.comercialId) {
      const [com] = await db.select({ nome: comerciaisTable.nome }).from(comerciaisTable).where(eq(comerciaisTable.id, lead.comercialId));
      comercialNome = com?.nome ?? null;
    }
    res.json({ ...lead, comercialNome, diasSemContacto: calcDiasSemContacto(lead) });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.delete("/leads/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const [deleted] = await db.delete(leadsTable).where(eq(leadsTable.id, id)).returning({ id: leadsTable.id });
    if (!deleted) return res.status(404).json({ error: "Lead não encontrada" });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.get("/dashboard/stats", async (req, res) => {
  try {
    const allLeads = await db.select().from(leadsTable).where(eq(leadsTable.arquivada, false));
    const now = new Date();

    const stats = {
      total: allLeads.length,
      novas: 0,
      semContacto5Dias: 0,
      perdidas: 0,
      potencial: 0,
      contactadas: 0,
      atribuidas: 0,
      convertidas: 0,
    };

    for (const lead of allLeads) {
      if (lead.status === "nova") stats.novas++;
      if (lead.status === "perdida") stats.perdidas++;
      if (lead.status === "potencial") stats.potencial++;
      if (lead.status === "contactada") stats.contactadas++;
      if (lead.status === "atribuida") stats.atribuidas++;
      if (lead.status === "convertida") stats.convertidas++;

      const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
      if (refDate) {
        const dias = Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24));
        if (dias > 5 && lead.status !== "perdida" && lead.status !== "convertida") {
          stats.semContacto5Dias++;
        }
      }
    }

    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.get("/dashboard/conversao", async (req, res) => {
  try {
    const comerciais = await db.select().from(comerciaisTable);
    const allLeads = await db.select({
      comercialId: leadsTable.comercialId,
      status: leadsTable.status,
    }).from(leadsTable).where(eq(leadsTable.arquivada, false));

    const result = comerciais
      .map((com) => {
        const leadsDoComercial = allLeads.filter((l) => l.comercialId === com.id);
        const totalAtribuidas = leadsDoComercial.length;
        const totalConvertidas = leadsDoComercial.filter((l) => l.status === "convertida").length;
        const taxaConversao = totalAtribuidas > 0 ? Math.round((totalConvertidas / totalAtribuidas) * 100) : 0;
        return {
          comercialId: com.id,
          comercialNome: com.nome,
          totalAtribuidas,
          totalConvertidas,
          taxaConversao,
        };
      })
      .filter((c) => c.totalAtribuidas > 0);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

export default router;
