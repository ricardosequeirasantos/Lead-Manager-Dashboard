import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { leadsTable, comerciaisTable } from "@workspace/db/schema";
import { eq, sql, isNull, and, or } from "drizzle-orm";
import {
  CreateLeadBody,
  UpdateLeadBody,
  ListLeadsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leads", async (req, res) => {
  try {
    const query = ListLeadsQueryParams.safeParse(req.query);
    const filters = query.success ? query.data : {};

    const conditions = [];
    if (filters.status) {
      conditions.push(eq(leadsTable.status, filters.status));
    }
    if (filters.comercialId) {
      conditions.push(eq(leadsTable.comercialId, filters.comercialId));
    }

    const rows = await db
      .select({
        id: leadsTable.id,
        nome: leadsTable.nome,
        email: leadsTable.email,
        telefone: leadsTable.telefone,
        empresa: leadsTable.empresa,
        descricao: leadsTable.descricao,
        status: leadsTable.status,
        dataEntrada: leadsTable.dataEntrada,
        dataEnvioComercial: leadsTable.dataEnvioComercial,
        dataUltimoContacto: leadsTable.dataUltimoContacto,
        comercialId: leadsTable.comercialId,
        comercialNome: comerciaisTable.nome,
      })
      .from(leadsTable)
      .leftJoin(comerciaisTable, eq(leadsTable.comercialId, comerciaisTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const now = new Date();
    const result = rows.map((lead) => {
      let diasSemContacto: number | null = null;
      const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
      if (refDate) {
        diasSemContacto = Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24));
      }
      return {
        ...lead,
        diasSemContacto,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.post("/leads", async (req, res) => {
  try {
    const body = CreateLeadBody.parse(req.body);
    const [lead] = await db.insert(leadsTable).values(body).returning();
    const now = new Date();
    const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
    const diasSemContacto = refDate
      ? Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;
    res.status(201).json({ ...lead, comercialNome: null, diasSemContacto });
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
      .select({
        id: leadsTable.id,
        nome: leadsTable.nome,
        email: leadsTable.email,
        telefone: leadsTable.telefone,
        empresa: leadsTable.empresa,
        descricao: leadsTable.descricao,
        status: leadsTable.status,
        dataEntrada: leadsTable.dataEntrada,
        dataEnvioComercial: leadsTable.dataEnvioComercial,
        dataUltimoContacto: leadsTable.dataUltimoContacto,
        comercialId: leadsTable.comercialId,
        comercialNome: comerciaisTable.nome,
      })
      .from(leadsTable)
      .leftJoin(comerciaisTable, eq(leadsTable.comercialId, comerciaisTable.id))
      .where(eq(leadsTable.id, id));

    if (rows.length === 0) {
      return res.status(404).json({ error: "Lead não encontrada" });
    }

    const lead = rows[0];
    const now = new Date();
    const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
    const diasSemContacto = refDate
      ? Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;

    res.json({ ...lead, diasSemContacto });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.put("/leads/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const body = UpdateLeadBody.parse(req.body);
    const [lead] = await db
      .update(leadsTable)
      .set(body)
      .where(eq(leadsTable.id, id))
      .returning();

    if (!lead) return res.status(404).json({ error: "Lead não encontrada" });

    let comercialNome: string | null = null;
    if (lead.comercialId) {
      const [com] = await db
        .select({ nome: comerciaisTable.nome })
        .from(comerciaisTable)
        .where(eq(comerciaisTable.id, lead.comercialId));
      comercialNome = com?.nome ?? null;
    }

    const now = new Date();
    const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
    const diasSemContacto = refDate
      ? Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;

    res.json({ ...lead, comercialNome, diasSemContacto });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.delete("/leads/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const [deleted] = await db
      .delete(leadsTable)
      .where(eq(leadsTable.id, id))
      .returning({ id: leadsTable.id });

    if (!deleted) return res.status(404).json({ error: "Lead não encontrada" });

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.get("/dashboard/stats", async (req, res) => {
  try {
    const allLeads = await db.select().from(leadsTable);
    const now = new Date();

    const stats = {
      total: allLeads.length,
      novas: 0,
      semContacto5Dias: 0,
      perdidas: 0,
      potencial: 0,
      contactadas: 0,
      atribuidas: 0,
    };

    for (const lead of allLeads) {
      if (lead.status === "nova") stats.novas++;
      if (lead.status === "perdida") stats.perdidas++;
      if (lead.status === "potencial") stats.potencial++;
      if (lead.status === "contactada") stats.contactadas++;
      if (lead.status === "atribuida") stats.atribuidas++;

      const refDate = lead.dataUltimoContacto ?? lead.dataEnvioComercial ?? lead.dataEntrada;
      if (refDate) {
        const dias = Math.floor((now.getTime() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24));
        if (dias > 5 && lead.status !== "perdida") {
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

export default router;
