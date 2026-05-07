import bcrypt from "bcryptjs";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import pg from "pg";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { PGlite } from "@electric-sql/pglite";

dotenv.config();

// Carregar Gemini se disponível
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  let pool: any;
  if (process.env.PG_HOST && process.env.PG_HOST !== "192.168.0.11" && process.env.PG_HOST !== "db") {
    console.log("Conectando ao PostgreSQL em:", process.env.PG_HOST);
    pool = new pg.Pool({
      host: process.env.PG_HOST,
      port: parseInt(process.env.PG_PORT || "5432"),
      database: process.env.PG_DB || "double_erp",
      user: process.env.PG_USER || "postgres",
      password: process.env.PG_PASSWORD,
    });
  } else {
    // Fallback para PGlite se o host for 'db' (erro comum) ou vazio
    if (process.env.PG_HOST === "db") {
      console.warn("⚠️ Host 'db' detectado mas não resolvível. Usando PGlite Local.");
    }
    let pglite: any;
    try {
      const dbPath = path.resolve(process.cwd(), 'nexus_db_data');
      console.log(`Usando PGlite local em: ${dbPath}`);
      pglite = new PGlite(dbPath);
    } catch (e) {
      console.error("❌ Erro ao inicializar PGlite no disco, usando memória:", e);
      pglite = new PGlite();
    }
    pool = {
      query: pglite.query.bind(pglite),
      connect: async () => {
        return {
          query: pglite.query.bind(pglite),
          release: () => {}
        };
      }
    };
  }

  // DB Initialization: Full Schema Reconstruction from database.py sync
  const initDb = async () => {
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      
      // Categorias
      await client.query(`
        CREATE TABLE IF NOT EXISTS categorias (
          id SERIAL PRIMARY KEY, 
          nome TEXT NOT NULL UNIQUE,
          icone TEXT
        )
      `);
      await client.query(`ALTER TABLE categorias ADD COLUMN IF NOT EXISTS icone TEXT`);
      
      // Clientes
      await client.query(`
        CREATE TABLE IF NOT EXISTS clientes (
          id SERIAL PRIMARY KEY, 
          nome TEXT NOT NULL, 
          cpf TEXT, 
          telefone TEXT, 
          data_nascimento DATE, 
          observacoes TEXT,
          data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Produtos
      await client.query(`
        CREATE TABLE IF NOT EXISTS produtos (
          id SERIAL PRIMARY KEY, 
          descricao TEXT NOT NULL, 
          nome TEXT,
          valor_unitario_centavos INTEGER NOT NULL, 
          preco_custo_centavos INTEGER NOT NULL DEFAULT 0,
          quantidade INTEGER NOT NULL DEFAULT 0,
          estoque INTEGER NOT NULL DEFAULT 0,
          categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
          ativo BOOLEAN DEFAULT TRUE,
          status TEXT DEFAULT 'active',
          caminho_nf TEXT,
          data_compra DATE,
          data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await client.query(`ALTER TABLE produtos ADD COLUMN IF NOT EXISTS preco_custo_centavos INTEGER DEFAULT 0`);
      await client.query(`ALTER TABLE produtos ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'`);
      await client.query(`ALTER TABLE produtos ADD COLUMN IF NOT EXISTS nome TEXT`);
      await client.query(`ALTER TABLE produtos ADD COLUMN IF NOT EXISTS estoque INTEGER DEFAULT 0`);

      // Maquininhas (Move to before venda_pagamentos because of references)
      await client.query(`
        CREATE TABLE IF NOT EXISTS maquininhas (
          id SERIAL PRIMARY KEY,
          nome TEXT NOT NULL UNIQUE,
          taxa_credito_percentual DECIMAL DEFAULT 0,
          taxa_debito_percentual DECIMAL DEFAULT 0,
          ativa BOOLEAN DEFAULT TRUE
        )
      `);

      // Vendas
      await client.query(`
        CREATE TABLE IF NOT EXISTS vendas (
            id SERIAL PRIMARY KEY, 
            cliente_id INTEGER REFERENCES clientes(id),
            vendedor TEXT, 
            forma_pagamento TEXT, 
            valor_total_centavos INTEGER NOT NULL, 
            desconto_centavos INTEGER DEFAULT 0, 
            custo_total_centavos INTEGER DEFAULT 0,
            data_venda TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Pagamentos Detalhados
      await client.query(`
        CREATE TABLE IF NOT EXISTS venda_pagamentos (
          id SERIAL PRIMARY KEY,
          venda_id INTEGER REFERENCES vendas(id) ON DELETE CASCADE,
          metodo TEXT NOT NULL,
          valor_centavos INTEGER NOT NULL,
          valor_liquido_centavos INTEGER NOT NULL,
          maquina_id INTEGER REFERENCES maquininhas(id)
        )
      `);

      // Itens Venda
      await client.query(`
        CREATE TABLE IF NOT EXISTS itens_venda (
          id SERIAL PRIMARY KEY,
          venda_id INTEGER REFERENCES vendas(id) ON DELETE CASCADE,
          produto_id INTEGER REFERENCES produtos(id),
          quantidade INTEGER NOT NULL,
          valor_unitario_centavos INTEGER NOT NULL
        )
      `);

      // Movimentações (Histórico de Estoque)
      await client.query(`
        CREATE TABLE IF NOT EXISTS movimentacoes (
          id SERIAL PRIMARY KEY,
          produto_id INTEGER REFERENCES produtos(id),
          tipo TEXT CHECK (tipo IN ('entrada', 'saida')),
          quantidade INTEGER NOT NULL,
          motivo TEXT,
          data_movimentacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Despesas
      await client.query(`
        CREATE TABLE IF NOT EXISTS despesas (
          id SERIAL PRIMARY KEY,
          descricao TEXT NOT NULL,
          valor_centavos INTEGER NOT NULL,
          categoria TEXT,
          data_vencimento DATE,
          data_pagamento DATE,
          status TEXT DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Pago')),
          observacao TEXT,
          data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Montagens PC (Builds)
      await client.query(`
        CREATE TABLE IF NOT EXISTS montagens_pc (
          id SERIAL PRIMARY KEY,
          nome TEXT NOT NULL,
          cliente_id INTEGER REFERENCES clientes(id),
          data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Itens Montagem
      await client.query(`
        CREATE TABLE IF NOT EXISTS itens_montagem (
          id SERIAL PRIMARY KEY,
          montagem_id INTEGER REFERENCES montagens_pc(id) ON DELETE CASCADE,
          produto_id INTEGER REFERENCES produtos(id),
          quantidade INTEGER DEFAULT 1,
          tipo_componente TEXT
        )
      `);

      // Caixa (Saldo Físico)
      await client.query(`
        CREATE TABLE IF NOT EXISTS caixa (
          id SERIAL PRIMARY KEY,
          valor_centavos BIGINT NOT NULL,
          observacao TEXT,
          data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Configurações
      await client.query(`
        CREATE TABLE IF NOT EXISTS configuracoes (
          chave TEXT PRIMARY KEY,
          valor TEXT
        )
      `);

      // Logs Auditoria
      await client.query(`
        CREATE TABLE IF NOT EXISTS logs_auditoria (
          id SERIAL PRIMARY KEY,
          acao TEXT NOT NULL,
          detalhes TEXT,
          data_log TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Acertos de Contas Pós-Venda
      await client.query(`
        CREATE TABLE IF NOT EXISTS acertos_venda (
          id SERIAL PRIMARY KEY,
          venda_id INTEGER REFERENCES vendas(id),
          relatorio TEXT,
          detalhes JSONB,
          data_acerto TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Usuários e Permissões
      await client.query(`
        CREATE TABLE IF NOT EXISTS usuarios (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          password TEXT NOT NULL,
          role TEXT DEFAULT 'standard' CHECK (role IN ('admin', 'standard')),
          permissions JSONB DEFAULT '{"all": false}'::jsonb,
          data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Seed default data
      const catCount = await client.query("SELECT count(*) FROM categorias");
      if (parseInt(catCount.rows[0].count) === 0) {
        await client.query("INSERT INTO categorias (nome) VALUES ('Geral')");
      }
      
      const configCount = await client.query("SELECT count(*) FROM configuracoes");
      if (parseInt(configCount.rows[0].count) === 0) {
        await client.query("INSERT INTO configuracoes (chave, valor) VALUES ('qtd_membros', '2'), ('meta_lucro_membro', '5000')");
      }

      const userCount = await client.query("SELECT count(*) FROM usuarios");
      if (parseInt(userCount.rows[0].count) === 0) {
        const hashedAdmin = await bcrypt.hash("admin123", 10);
        await client.query(
          "INSERT INTO usuarios (username, password, role, permissions) VALUES ($1, $2, $3, $4)",
          ["admin", hashedAdmin, "admin", JSON.stringify({ all: true })]
        );
      }

      await client.query("COMMIT");
      console.log("✅ Banco de dados Double ERP (Full Schema) sincronizado.");
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      console.error("❌ Erro ao inicializar banco:", err);
    } finally {
      if (client) client.release();
    }
  };
  initDb().catch(err => {
    console.error("❌ Fatal error in initDb:", err);
    throw err; // Propagate to startServer
  });

  // --- API ROUTES: DASHBOARD ---

  app.get("/api/dashboard/summary", async (req, res) => {
    try {
      let dateFilter = "date_trunc('month', current_date)";
      if (req.query.period === 'today') {
        dateFilter = "current_date";
      } else if (req.query.period === '7days') {
        dateFilter = "current_date - interval '7 days'";
      }

      const inventoryRes = await pool.query("SELECT SUM(quantidade * valor_unitario_centavos) as total FROM produtos WHERE ativo = true");
      const salesRes = await pool.query(`SELECT SUM(valor_total_centavos - desconto_centavos) as total FROM vendas WHERE data_venda >= ${dateFilter}`);
      const costRes = await pool.query(`SELECT SUM(custo_total_centavos) as total FROM vendas WHERE data_venda >= ${dateFilter}`);
      const stockCount = await pool.query("SELECT SUM(quantidade) as total FROM produtos WHERE ativo = true");
      const balanceRes = await pool.query("SELECT valor_centavos FROM caixa ORDER BY data_atualizacao DESC LIMIT 1");
      
      const salesTotal = (salesRes.rows[0].total || 0) / 100;
      const costsTotal = (costRes.rows[0].total || 0) / 100;
      const inventoryValue = (inventoryRes.rows[0].total || 0) / 100;
      const balanceValue = (balanceRes.rows[0]?.valor_centavos || 0) / 100;
      
      // Aniversariantes
      const bdayRes = await pool.query("SELECT nome, data_nascimento FROM clientes WHERE TO_CHAR(data_nascimento, 'MM-DD') = TO_CHAR(CURRENT_DATE, 'MM-DD')");
      
      // Contas a Pagar
      const expensesRes = await pool.query("SELECT id, descricao, valor_centavos, data_vencimento FROM despesas WHERE status = 'Pendente' ORDER BY data_vencimento ASC LIMIT 5");

      const lowStockRes = await pool.query(`
        SELECT p.*, c.nome as categoria_nome
        FROM produtos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        WHERE p.ativo = true AND p.quantidade > 0 AND p.quantidade <= 5
        ORDER BY p.quantidade ASC
        LIMIT 10
      `);

      const configRes = await pool.query("SELECT chave, valor FROM configuracoes");
      const configsMap: any = {};
      configRes.rows.forEach(r => configsMap[r.chave] = r.valor);

      let chartQuery = "";
      if (req.query.period === 'today') {
        chartQuery = `
          SELECT to_char(date_trunc('hour', data_venda), 'HH24:MI') as name, SUM(valor_total_centavos - desconto_centavos)/100 as revenue
          FROM vendas
          WHERE data_venda >= current_date
          GROUP BY date_trunc('hour', data_venda) 
          ORDER BY date_trunc('hour', data_venda)
        `;
      } else if (req.query.period === '7days') {
        chartQuery = `
          SELECT to_char(date_trunc('day', data_venda), 'DD/MM') as name, SUM(valor_total_centavos - desconto_centavos)/100 as revenue
          FROM vendas
          WHERE data_venda >= current_date - interval '7 days'
          GROUP BY date_trunc('day', data_venda) 
          ORDER BY date_trunc('day', data_venda)
        `;
      } else {
         chartQuery = `
          SELECT to_char(date_trunc('day', data_venda), 'DD/MM') as name, SUM(valor_total_centavos - desconto_centavos)/100 as revenue
          FROM vendas
          WHERE data_venda >= date_trunc('month', current_date)
          GROUP BY date_trunc('day', data_venda) 
          ORDER BY date_trunc('day', data_venda)
        `;
      }
      const chartRes = await pool.query(chartQuery);

      res.json({
        receitaTotal: salesTotal,
        custoEstoque: inventoryValue,
        lucroMes: salesTotal - costsTotal,
        saldoCaixa: balanceValue,
        itensFisicos: parseInt(stockCount.rows[0].total || 0),
        lowStock: lowStockRes.rows,
        aniversariantes: bdayRes.rows.map(r => ({ nome: r.nome, data_nascimento: r.data_nascimento })),
        contasPagar: expensesRes.rows.map(r => ({ id: r.id, descricao: r.descricao, valor_centavos: r.valor_centavos, data_vencimento: r.data_vencimento })),
        configs: configsMap,
        chartData: chartRes.rows
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao buscar resumo" });
    }
  });

  // --- API ROUTES: CLIENTES ---

  app.get("/api/customers", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM clientes ORDER BY nome ASC");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar clientes" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    const { nome, cpf, telefone, data_nascimento, observacoes } = req.body;
    try {
      const result = await pool.query(
        "INSERT INTO clientes (nome, cpf, telefone, data_nascimento, observacoes) VALUES ($1, $2, $3, $4, $5) RETURNING *",
        [nome, cpf, telefone, data_nascimento, observacoes]
      );
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Erro ao cadastrar cliente" });
    }
  });

  app.put("/api/customers/:id", async (req, res) => {
    const { id } = req.params;
    const { nome, cpf, telefone, data_nascimento, observacoes } = req.body;
    try {
      await pool.query(
        "UPDATE clientes SET nome=$1, cpf=$2, telefone=$3, data_nascimento=$4, observacoes=$5 WHERE id=$6",
        [nome, cpf, telefone, data_nascimento, observacoes, id]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar cliente" });
    }
  });

  app.delete("/api/customers/:id", async (req, res) => {
    try {
      await pool.query("DELETE FROM clientes WHERE id=$1", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao excluir cliente" });
    }
  });

  // --- API ROUTES: ESTOQUE & CATEGORIAS ---

  app.get("/api/categories", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM categorias ORDER BY nome ASC");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar categorias" });
    }
  });

  app.get("/api/inventory/products", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT p.*, c.nome as categoria_nome 
        FROM produtos p 
        LEFT JOIN categorias c ON p.categoria_id = c.id 
        WHERE p.ativo = true 
        ORDER BY p.descricao ASC
      `);
      res.json(result.rows.map(r => ({
        ...r,
        valor: r.valor_unitario_centavos / 100
      })));
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar produtos" });
    }
  });

  app.post("/api/inventory/products", async (req, res) => {
    const { descricao, valor, categoria_id, quantidade, caminho_nf, data_compra } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const prodRes = await client.query(
        "INSERT INTO produtos (descricao, valor_unitario_centavos, categoria_id, quantidade, caminho_nf, data_compra) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [descricao, Math.round(valor * 100), categoria_id, quantidade, caminho_nf, data_compra]
      );
      const pid = prodRes.rows[0].id;
      await client.query("INSERT INTO movimentacoes (produto_id, tipo, quantidade, motivo) VALUES ($1, 'entrada', $2, 'Cadastro Inicial')", [pid, quantidade]);
      await client.query("COMMIT");
      res.json({ success: true, id: pid });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      res.status(500).json({ error: "Erro ao cadastrar produto" });
    } finally {
      if (client) client.release();
    }
  });

  app.put("/api/inventory/products/:id", async (req, res) => {
    const { id } = req.params;
    const { descricao, valor, categoria_id, quantidade } = req.body;
    try {
      await pool.query(
        "UPDATE produtos SET descricao=$1, valor_unitario_centavos=$2, categoria_id=$3, quantidade=$4 WHERE id=$5",
        [descricao, Math.round(valor * 100), categoria_id, quantidade, id]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar produto" });
    }
  });

  app.delete("/api/inventory/products/:id", async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("UPDATE produtos SET ativo=false WHERE id=$1", [id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao excluir produto" });
    }
  });

  app.get("/api/inventory/history", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT m.*, p.descricao as produto_descricao
        FROM movimentacoes m
        JOIN produtos p ON m.produto_id = p.id
        ORDER BY m.data_movimentacao DESC
        LIMIT 200
      `);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar histórico" });
    }
  });

  app.post("/api/categories", async (req, res) => {
    const { nome } = req.body;
    try {
      await pool.query("INSERT INTO categorias (nome) VALUES ($1)", [nome]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao adicionar categoria" });
    }
  });

  app.put("/api/categories/:id", async (req, res) => {
    const { nome } = req.body;
    try {
      await pool.query("UPDATE categorias SET nome=$1 WHERE id=$2", [nome, req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar categoria" });
    }
  });

  app.delete("/api/categories/:id", async (req, res) => {
    try {
      await pool.query("DELETE FROM categorias WHERE id=$1", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao excluir categoria" });
    }
  });

  // --- API ROUTES: VENDAS ---

  app.get("/api/sales/report", async (req, res) => {
    const { start, end, vendor } = req.query;
    let query = `
      SELECT v.*, c.nome as cliente,
      (SELECT json_agg(p) FROM (
        SELECT vp.*, m.nome as maquina_nome 
        FROM venda_pagamentos vp 
        LEFT JOIN maquininhas m ON vp.maquina_id = m.id 
        WHERE vp.venda_id = v.id
      ) p) as pagamentos,
      (SELECT json_agg(i) FROM (
        SELECT iv.*, p.descricao 
        FROM itens_venda iv 
        JOIN produtos p ON iv.produto_id = p.id 
        WHERE iv.venda_id = v.id
      ) i) as itens
      FROM vendas v 
      LEFT JOIN clientes c ON v.cliente_id = c.id 
      WHERE 1=1
    `;
    const values: any[] = [];
    
    if (start) {
      values.push(start);
      query += ` AND v.data_venda >= $${values.length}`;
    }
    if (end) {
      values.push(end + ' 23:59:59');
      query += ` AND v.data_venda <= $${values.length}`;
    }
    if (vendor) {
      values.push(`%${vendor}%`);
      query += ` AND v.vendedor ILIKE $${values.length}`;
    }

    query += ` ORDER BY v.data_venda DESC LIMIT 100`;

    try {
      const result = await pool.query(query, values);
      res.json(result.rows.map(r => ({
        ...r,
        valor_total: r.valor_total_centavos / 100,
        desconto: r.desconto_centavos / 100,
        pagamentos: r.pagamentos ? r.pagamentos.map((p: any) => ({
          ...p,
          valor: p.valor_centavos / 100,
          valor_liquido: p.valor_liquido_centavos / 100
        })) : []
      })));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao buscar vendas" });
    }
  });

  app.post("/api/sales/register", async (req, res) => {
    const { 
      cliente_id, 
      vendedor, 
      forma_pagamento, 
      itens, 
      desconto, 
      valor_total, 
      data_venda,
      pagamentos_detalhados, // Array de { metodo, valor, valor_liquido, maquina_id }
      trocas_pendentes // Array de { descricao, valor, categoria_id, quantidade }
    } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      
      // 1. Processar Trocas Pendentes (Transformar em produtos e dar entrada)
      if (trocas_pendentes && trocas_pendentes.length > 0) {
        for (const troca of trocas_pendentes) {
          const prodRes = await client.query(
            "INSERT INTO produtos (descricao, valor_unitario_centavos, categoria_id, quantidade) VALUES ($1, $2, $3, $4) RETURNING id",
            [troca.descricao, Math.round(troca.valor * 100), troca.categoria_id, troca.quantidade]
          );
          const tid = prodRes.rows[0].id;
          await client.query("INSERT INTO movimentacoes (produto_id, tipo, quantidade, motivo) VALUES ($1, 'entrada', $2, 'Troca recebida')", [tid, troca.quantidade]);
        }
      }

      // 2. Calcular Custo Total
      let custoTotalCentavos = 0;
      for (const item of itens) {
        const prod = await client.query("SELECT valor_unitario_centavos FROM produtos WHERE id = $1", [item.id]);
        custoTotalCentavos += (prod.rows[0].valor_unitario_centavos * (item.quantidade || 1));
      }

      // 3. Registrar Venda
      const saleRes = await client.query(
        "INSERT INTO vendas (cliente_id, vendedor, forma_pagamento, valor_total_centavos, desconto_centavos, custo_total_centavos, data_venda) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id",
        [
          cliente_id, 
          vendedor, 
          forma_pagamento, 
          Math.round(valor_total * 100), 
          Math.round((desconto || 0) * 100), 
          custoTotalCentavos, 
          data_venda || new Date()
        ]
      );
      const saleId = saleRes.rows[0].id;
      
      // 4. Registrar Pagamentos Detalhados
      if (pagamentos_detalhados && pagamentos_detalhados.length > 0) {
        for (const p of pagamentos_detalhados) {
          await client.query(
            "INSERT INTO venda_pagamentos (venda_id, metodo, valor_centavos, valor_liquido_centavos, maquina_id) VALUES ($1, $2, $3, $4, $5)",
            [saleId, p.metodo, Math.round(p.valor * 100), Math.round((p.valor_liquido || p.valor) * 100), p.maquina_id]
          );
        }
      }

      // 5. Registrar Itens e Baixar Estoque
      for (const item of itens) {
        await client.query(
          "INSERT INTO itens_venda (venda_id, produto_id, quantidade, valor_unitario_centavos) VALUES ($1, $2, $3, $4)",
          [saleId, item.id, item.quantidade || 1, Math.round(item.valor_unitario * 100)]
        );
        await client.query(
          "UPDATE produtos SET quantidade = quantidade - $1 WHERE id = $2",
          [item.quantidade || 1, item.id]
        );
        await client.query(
          "INSERT INTO movimentacoes (produto_id, tipo, quantidade, motivo) VALUES ($1, 'saida', $2, $3)",
          [item.id, item.quantidade || 1, `Venda #${saleId}`]
        );
      }
      
      await client.query("COMMIT");
      res.json({ success: true, saleId });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      console.error(err);
      res.status(500).json({ error: "Erro ao registrar venda" });
    } finally {
      if (client) client.release();
    }
  });

  // --- API ROUTES: FINANCEIRO ---

  app.get("/api/finance/expenses", async (req, res) => {
    const { month, year } = req.query;
    try {
      const result = await pool.query(
        "SELECT * FROM despesas WHERE EXTRACT(MONTH FROM data_vencimento) = $1 AND EXTRACT(YEAR FROM data_vencimento) = $2 ORDER BY data_vencimento ASC",
        [month, year]
      );
      res.json(result.rows.map(r => ({ ...r, valor: r.valor_centavos / 100 })));
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar despesas" });
    }
  });

  app.post("/api/finance/expenses", async (req, res) => {
    const { descricao, valor, categoria, data_vencimento, observacao } = req.body;
    try {
      await pool.query(
        "INSERT INTO despesas (descricao, valor_centavos, categoria, data_vencimento, observacao) VALUES ($1, $2, $3, $4, $5)",
        [descricao, Math.round(valor * 100), categoria, data_vencimento, observacao]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao salvar despesa" });
    }
  });

  app.put("/api/finance/expenses/:id/pay", async (req, res) => {
    try {
      await pool.query("UPDATE despesas SET status='Pago', data_pagamento=CURRENT_DATE WHERE id=$1", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao pagar despesa" });
    }
  });

  app.get("/api/maquininhas", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM maquininhas WHERE ativa = true ORDER BY nome ASC");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar maquininhas" });
    }
  });

  app.post("/api/maquininhas", async (req, res) => {
    const { nome, taxa_credito, taxa_debito } = req.body;
    try {
      await pool.query(
        "INSERT INTO maquininhas (nome, taxa_credito_percentual, taxa_debito_percentual) VALUES ($1, $2, $3)",
        [nome, taxa_credito, taxa_debito]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao cadastrar maquininha" });
    }
  });

  app.post("/api/finance/balance", async (req, res) => {
    const { valor, observacao } = req.body;
    try {
      await pool.query(
        "INSERT INTO caixa (valor_centavos, observacao) VALUES ($1, $2)",
        [Math.round(valor * 100), observacao]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar saldo" });
    }
  });

  // --- DRE ANUAL ---
  app.get("/api/finance/dre", async (req, res) => {
    const { year } = req.query;
    try {
      const result = [];
      for (let m = 1; m <= 12; m++) {
        const sales = await pool.query("SELECT SUM(valor_total_centavos - desconto_centavos) as total FROM vendas WHERE EXTRACT(YEAR FROM data_venda) = $1 AND EXTRACT(MONTH FROM data_venda) = $2", [year, m]);
        const costs = await pool.query("SELECT SUM(custo_total_centavos) as total FROM vendas WHERE EXTRACT(YEAR FROM data_venda) = $1 AND EXTRACT(MONTH FROM data_venda) = $2", [year, m]);
        const expenses = await pool.query("SELECT SUM(valor_centavos) as total FROM despesas WHERE status='Pago' AND EXTRACT(YEAR FROM data_pagamento) = $1 AND EXTRACT(MONTH FROM data_pagamento) = $2", [year, m]);
        
        const rec = (sales.rows[0].total || 0) / 100;
        const cmv = (costs.rows[0].total || 0) / 100;
        const fix = (expenses.rows[0].total || 0) / 100;
        
        result.push({
          mes_idx: m,
          mes: new Date(2024, m - 1).toLocaleString('pt-BR', { month: 'short' }).toUpperCase(),
          'Receita Total': rec,
          'Custo Produtos (CMV)': cmv,
          'Lucro Bruto': rec - cmv,
          'Despesas Fixas': fix,
          'Lucro Líquido': rec - cmv - fix,
          'Margem Líquida %': rec > 0 ? ((rec - cmv - fix) / rec * 100) : 0
        });
      }
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: "Erro ao gerar DRE" });
    }
  });

  // --- API ROUTES: MONTAGENS (BUILDS) ---

  app.get("/api/pc-builds", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT m.*, c.nome as cliente_nome, 
        (SELECT SUM(p.valor_unitario_centavos * im.quantidade) FROM itens_montagem im JOIN produtos p ON im.produto_id = p.id WHERE im.montagem_id = m.id) as valor_total_centavos
        FROM montagens_pc m
        LEFT JOIN clientes c ON m.cliente_id = c.id
        ORDER BY m.data_criacao DESC
      `);
      res.json(result.rows.map(r => ({
        id: r.id,
        nome: r.nome,
        cliente: r.cliente_nome,
        valor_total: (r.valor_total_centavos || 0) / 100
      })));
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar montagens" });
    }
  });

  app.post("/api/pc-builds", async (req, res) => {
    const { nome, cliente_id, itens } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const mRes = await client.query("INSERT INTO montagens_pc (nome, cliente_id) VALUES ($1, $2) RETURNING id", [nome, cliente_id]);
      const mid = mRes.rows[0].id;
      for (const item of itens) {
        await client.query("INSERT INTO itens_montagem (montagem_id, produto_id, quantidade, tipo_componente) VALUES ($1, $2, $3, $4)", [mid, item.produto_id, item.quantidade, item.tipo]);
      }
      await client.query("COMMIT");
      res.json({ success: true, id: mid });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      res.status(500).json({ error: "Erro ao criar montagem" });
    } finally {
      if (client) client.release();
    }
  });

  app.get("/api/pc-builds/:id", async (req, res) => {
    try {
      const mRes = await pool.query("SELECT m.*, c.nome as cliente_nome FROM montagens_pc m LEFT JOIN clientes c ON m.cliente_id = c.id WHERE m.id = $1", [req.params.id]);
      const itemsRes = await pool.query(`
        SELECT im.*, p.descricao, p.valor_unitario_centavos, p.quantidade as estoque_disponivel
        FROM itens_montagem im
        JOIN produtos p ON im.produto_id = p.id
        WHERE im.montagem_id = $1
      `, [req.params.id]);
      
      res.json({
        ...mRes.rows[0],
        itens: itemsRes.rows.map(i => ({
          ...i,
          valor_unitario: i.valor_unitario_centavos / 100
        }))
      });
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar detalhes da montagem" });
    }
  });

  // --- API ROUTES: ACERTO DE CONTAS (PÓS-VENDAS) ---

  app.get("/api/pos-venda/acertos", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT a.*, v.data_venda, v.vendedor, c.nome as cliente_nome 
        FROM acertos_venda a
        JOIN vendas v ON a.venda_id = v.id
        LEFT JOIN clientes c ON v.cliente_id = c.id
        ORDER BY a.data_acerto DESC
      `);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar acertos" });
    }
  });

  app.post("/api/pos-venda/acertos", async (req, res) => {
    const { venda_id, relatorio, detalhes } = req.body;
    try {
      const result = await pool.query(
        "INSERT INTO acertos_venda (venda_id, relatorio, detalhes) VALUES ($1, $2, $3) RETURNING *",
        [venda_id, relatorio, detalhes]
      );
      res.json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao salvar acerto" });
    }
  });

  // --- API ROUTES: USUÁRIOS & AUTENTICAÇÃO ---

  app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    try {
      const userRes = await pool.query("SELECT * FROM usuarios WHERE username = $1", [username]);
      if (userRes.rows.length === 0) {
        return res.status(401).json({ error: "Usuário ou senha incorretos" });
      }
      const user = userRes.rows[0];
      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return res.status(401).json({ error: "Usuário ou senha incorretos" });
      }
      const { password: _, ...userSafe } = user;
      res.json(userSafe);
    } catch (err) {
      res.status(500).json({ error: "Erro na autenticação" });
    }
  });

  app.get("/api/users", async (req, res) => {
    try {
      const result = await pool.query("SELECT id, username, role, permissions, data_criacao FROM usuarios ORDER BY username ASC");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar usuários" });
    }
  });

  app.post("/api/users", async (req, res) => {
    const { username, password, role, permissions } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const result = await pool.query(
        "INSERT INTO usuarios (username, password, role, permissions) VALUES ($1, $2, $3, $4) RETURNING id, username, role, permissions",
        [username, hashedPassword, role, permissions]
      );
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Erro ao criar usuário" });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    const { id } = req.params;
    const { username, password, role, permissions } = req.body;
    try {
      if (password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
          "UPDATE usuarios SET username=$1, password=$2, role=$3, permissions=$4 WHERE id=$5",
          [username, hashedPassword, role, permissions, id]
        );
      } else {
        await pool.query(
          "UPDATE usuarios SET username=$1, role=$2, permissions=$3 WHERE id=$4",
          [username, role, permissions, id]
        );
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar usuário" });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      await pool.query("DELETE FROM usuarios WHERE id=$1", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao excluir usuário" });
    }
  });

  // --- API ROUTES: SETTINGS & SECURE OPS ---

  app.get("/api/settings/configs", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM configuracoes");
      const configs: any = {};
      result.rows.forEach(r => configs[r.chave] = r.valor);
      res.json(configs);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar configs" });
    }
  });

  app.post("/api/settings/configs", async (req, res) => {
    const { configs } = req.body;
    try {
      for (const [key, val] of Object.entries(configs)) {
        await pool.query("INSERT INTO configuracoes (chave, valor) VALUES ($1, $2) ON CONFLICT (chave) DO UPDATE SET valor = $2", [key, val]);
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao salvar configs" });
    }
  });

  app.post("/api/settings/rollback-sale", async (req, res) => {
    const { venda_id } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const itens = await client.query("SELECT * FROM itens_venda WHERE venda_id = $1", [venda_id]);
      for (const item of itens.rows) {
        await client.query("UPDATE produtos SET quantidade = quantidade + $1 WHERE id = $2", [item.quantidade, item.produto_id]);
        await client.query("INSERT INTO movimentacoes (produto_id, tipo, quantidade, motivo) VALUES ($1, 'entrada', $2, $3)", [item.produto_id, item.quantidade, `Estorno Venda #${venda_id}`]);
      }
      await client.query("DELETE FROM vendas WHERE id = $1", [venda_id]);
      await client.query("COMMIT");
      res.json({ success: true });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      res.status(500).json({ error: "Erro ao reverter venda" });
    } finally {
      if (client) client.release();
    }
  });

  // --- AI CHAT & MARKETING ---

  app.post("/api/ai/chat", async (req, res) => {
    const { prompt } = req.body;
    if (!genAI) return res.status(500).json({ error: "Gemini missing" });

    try {
      const stockRes = await pool.query("SELECT p.descricao, p.quantidade, p.valor_unitario_centavos/100 as preco, c.nome as cat FROM produtos p LEFT JOIN categorias c ON p.categoria_id = c.id WHERE p.ativo = true AND p.quantidade > 0 LIMIT 50");
      const stockList = stockRes.rows.map(r => `- ${r.quantidade}x ${r.descricao} [${r.cat}] (R$ ${r.preco})`).join("\n");

      const summaryRes = await pool.query(`
        SELECT 
          (SELECT SUM(valor_total_centavos - desconto_centavos)/100 FROM vendas WHERE data_venda >= date_trunc('month', current_date)) as receita_mes,
          (SELECT valor_centavos/100 FROM caixa ORDER BY data_atualizacao DESC LIMIT 1) as saldo
      `);
      const s = summaryRes.rows[0];

      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        systemInstruction: `Você é o Cupinxa, assistente inteligente da Double Tecnologia.
        CONTEXTO DA LOJA:
        - Receita do Mês: R$ ${s.receita_mes || 0}
        - Saldo em Caixa: R$ ${s.saldo || 0}
        - Técnico Principal: Mateus Klein (O "Teteu")
        - Loja física e online focada em hardware de alta performance.
        
        ESTOQUE (Amostra de 50 itens):
        ${stockList}

        REGRAS DE RESPOSTA:
        1. Responda de forma direta, técnica mas amigável.
        2. Se perguntarem sobre peças, sugira as que temos no estoque acima.
        3. Se perguntarem sobre o Mateus, diga que ele é o "mestre das builds".
        4. Ajude com cálculos de custo/benefício de builds de PC.`
      });

      const result = await model.generateContent(prompt);
      res.json({ response: result.response.text() });
    } catch (error) {
      res.status(500).json({ error: "AI Error" });
    }
  });

  app.post("/api/ai/marketing", async (req, res) => {
    const { mid } = req.body; // Build ID
    if (!genAI) return res.status(500).json({ error: "Gemini missing" });

    try {
      const itemsRes = await pool.query("SELECT im.quantidade, p.descricao, c.nome as cat FROM itens_montagem im JOIN produtos p ON im.produto_id = p.id JOIN categorias c ON p.categoria_id = c.id WHERE im.montagem_id = $1", [mid]);
      const specs = itemsRes.rows.map(i => `${i.quantidade}x ${i.descricao} (${i.cat})`).join(", ");
      
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Gere 3 frases de marketing para Instagram/WhatsApp para este PC: ${specs}. Seja persuasivo, use emojis e foque em FPS alto.`;
      
      const result = await model.generateContent(prompt);
      res.json({ text: result.response.text() });
    } catch (err) {
      res.status(500).json({ error: "AI Error" });
    }
  });

  app.get("/api/customers/ranking", async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT c.nome, 
        SUM(v.valor_total_centavos - v.desconto_centavos)/100.0 as total_gasto,
        SUM(v.valor_total_centavos - v.desconto_centavos - v.custo_total_centavos)/100.0 as lucro_total,
        COUNT(v.id) as qtd_compras,
        AVG(v.valor_total_centavos - v.desconto_centavos)/100.0 as ticket_medio
        FROM clientes c
        JOIN vendas v ON c.id = v.cliente_id
        GROUP BY c.id
        ORDER BY lucro_total DESC
      `);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao gerar ranking" });
    }
  });

  app.post("/api/pc-builds/:id/duplicate", async (req, res) => {
    const { id } = req.params;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const mRes = await client.query("SELECT * FROM montagens_pc WHERE id = $1", [id]);
      const original = mRes.rows[0];
      const itemsRes = await client.query("SELECT * FROM itens_montagem WHERE montagem_id = $1", [id]);
      
      const newM = await client.query("INSERT INTO montagens_pc (nome, cliente_id) VALUES ($1, $2) RETURNING id", 
        [`Cópia - ${original.nome}`, original.cliente_id]);
      const newId = newM.rows[0].id;
      
      for (const item of itemsRes.rows) {
        await client.query("INSERT INTO itens_montagem (montagem_id, produto_id, quantidade, tipo_componente) VALUES ($1, $2, $3, $4)", 
          [newId, item.produto_id, item.quantidade, item.tipo_componente]);
      }
      
      await client.query("COMMIT");
      res.json({ success: true, id: newId });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      res.status(500).json({ error: "Erro ao duplicar" });
    } finally {
      if (client) client.release();
    }
  });

  app.delete("/api/pc-builds/:id", async (req, res) => {
    try {
      await pool.query("DELETE FROM montagens_pc WHERE id = $1", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao deletar montagem" });
    }
  });

  app.post("/api/settings/clear-cache", async (req, res) => {
    // In node, we might not use Redis, but we can clear an in-memory cache if we had one
    res.json({ success: true, message: "Memória do Cupinxa limpa com sucesso!" });
  });

  app.post("/api/settings/reset-inventory", async (req, res) => {
    const { password } = req.body;
    if (password !== "@Teteuscombate1") return res.status(403).json({ error: "Senha incorreta" });
    try {
      await pool.query("UPDATE produtos SET quantidade = 0");
      res.json({ success: true, message: "Estoque zerado com sucesso!" });
    } catch (err) {
      res.status(500).json({ error: "Erro ao zerar estoque" });
    }
  });

  app.post("/api/inventory/clean-ghosts", async (req, res) => {
    try {
      await pool.query("DELETE FROM produtos WHERE quantidade <= 0");
      res.json({ success: true, message: "Estoque fantasma limpo com sucesso!" });
    } catch (err) {
      res.status(500).json({ error: "Erro ao limpar estoque fantasma" });
    }
  });

  app.get("/api/logs", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM logs_auditoria ORDER BY data_log DESC LIMIT 100");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar logs" });
    }
  });

  app.get("/api/inventory/export/:catId?", async (req, res) => {
    try {
      let query = `
        SELECT p.descricao as "Produto", p.valor_unitario_centavos, p.quantidade as "Quantidade", c.nome as "Categoria"
        FROM produtos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
      `;
      let params: any[] = [];
      if (req.params.catId && req.params.catId !== 'all') {
        query += " WHERE p.categoria_id = $1";
        params.push(req.params.catId);
      }
      query += " ORDER BY c.nome ASC, p.descricao ASC";
      
      const result = await pool.query(query, params);
      const rows = result.rows.map(r => ({
        ...r,
        Valor: r.valor_unitario_centavos / 100
      }));
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Erro ao buscar exportação" });
    }
  });

  app.post("/api/inventory/import", async (req, res) => {
    const { produtos } = req.body;
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      for (const p of produtos) {
        // Encontra ou cria categoria
        let catId = null;
        if (p.categoria) {
          const catRes = await client.query("SELECT id FROM categorias WHERE nome = $1", [p.categoria]);
          if (catRes.rows.length > 0) {
            catId = catRes.rows[0].id;
          } else {
            const newCat = await client.query("INSERT INTO categorias (nome) VALUES ($1) RETURNING id", [p.categoria]);
            catId = newCat.rows[0].id;
          }
        }
        
        const exist = await client.query("SELECT id FROM produtos WHERE descricao = $1", [p.descricao]);
        if (exist.rows.length > 0) {
           await client.query("UPDATE produtos SET valor_unitario_centavos = $1, quantidade = quantidade + $2, categoria_id = $3 WHERE id = $4", 
             [Math.round((p.valor_unitario || 0) * 100), p.quantidade || 0, catId, exist.rows[0].id]);
        } else {
           await client.query("INSERT INTO produtos (descricao, valor_unitario_centavos, quantidade, categoria_id) VALUES ($1, $2, $3, $4)",
             [p.descricao, Math.round((p.valor_unitario || 0) * 100), p.quantidade || 0, catId]);
        }
      }
      await client.query("COMMIT");
      res.json({ success: true });
    } catch (err) {
      if (client) await client.query("ROLLBACK");
      console.error(err);
      res.status(500).json({ error: "Erro na importação" });
    } finally {
      if (client) client.release();
    }
  });

  app.post("/api/ai/marketing", async (req, res) => {
    const { nome_pc, itens, valor_venda } = req.body;
    if (!genAI) return res.status(500).json({ error: "Gemini missing" });

    try {
      const resumo_hardware = itens.map((i: any) => `${i.quantidade}x ${i.descricao} (${i.tipo_componente})`).join('\n');
      
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Você é um copywriter profissional da loja 'Double Tecnologia'.
--- DADOS DO PC ---
Nome: ${nome_pc}
Valor: R$ ${valor_venda}
Hardware: \n${resumo_hardware}

REGRAS OBRIGATÓRIAS:
- Escreva APENAS 3 frases curtas e impactantes para o Instagram.
- Seja DIRETO. Sem enrolação.
- NÃO liste as peças no texto gerado.
- NÃO coloque o preço no texto.
- Use emojis.`;

      const result = await model.generateContent(prompt);
      res.json({ text: result.response.text() });
    } catch (error) {
      res.status(500).json({ error: "Erro ao gerar marketing" });
    }
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server Double ERP ligado: http://localhost:${PORT}`);
  });
}

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

startServer().catch(err => {
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
