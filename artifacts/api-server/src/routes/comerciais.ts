import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { comerciaisTable, leadsTable } from "@workspace/db/schema";
import { eq, count } from "drizzle-orm";
import { CreateComercialBody } from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";

const router: IRouter = Router();

router.get("/comerciais", async (req: any, res) => {
  try {
    const rows = await db
      .select({
        id: comerciaisTable.id,
        nome: comerciaisTable.nome,
        email: comerciaisTable.email,
        tokenConsulta: comerciaisTable.tokenConsulta,
        totalLeads: count(leadsTable.id),
      })
      .from(comerciaisTable)
      .leftJoin(leadsTable, eq(leadsTable.comercialId, comerciaisTable.id))
      .groupBy(comerciaisTable.id, comerciaisTable.nome, comerciaisTable.email, comerciaisTable.tokenConsulta);

    const isAdmin = req.user?.role === "admin";
    const result = rows.map(({ tokenConsulta, ...rest }) => ({
      ...rest,
      ...(isAdmin ? { tokenConsulta } : {}),
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

router.post("/comerciais", requireAdmin, async (req, res) => {
  try {
    const body = CreateComercialBody.parse(req.body);
    const [comercial] = await db
      .insert(comerciaisTable)
      .values(body)
      .returning({
        id: comerciaisTable.id,
        nome: comerciaisTable.nome,
        email: comerciaisTable.email,
      });
    res.status(201).json({ ...comercial, totalLeads: 0 });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.put("/comerciais/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const body = CreateComercialBody.parse(req.body);
    const [updated] = await db
      .update(comerciaisTable)
      .set(body)
      .where(eq(comerciaisTable.id, id))
      .returning({
        id: comerciaisTable.id,
        nome: comerciaisTable.nome,
        email: comerciaisTable.email,
      });

    if (!updated) return res.status(404).json({ error: "Comercial não encontrado" });

    const [{ totalLeads }] = await db
      .select({ totalLeads: count(leadsTable.id) })
      .from(leadsTable)
      .where(eq(leadsTable.comercialId, id));

    res.json({ ...updated, totalLeads });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "ZodError") {
      res.status(400).json({ error: "Dados inválidos" });
    } else {
      console.error(err);
      res.status(500).json({ error: "Erro interno do servidor" });
    }
  }
});

router.delete("/comerciais/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID inválido" });

    const [deleted] = await db
      .delete(comerciaisTable)
      .where(eq(comerciaisTable.id, id))
      .returning({ id: comerciaisTable.id });

    if (!deleted) return res.status(404).json({ error: "Comercial não encontrado" });

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

export default router;
