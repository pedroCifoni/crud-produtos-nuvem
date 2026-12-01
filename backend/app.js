require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { Pool } = require('pg');

// Connection string do Postgres do Supabase (Connect > Session pooler).
// Ex: postgresql://postgres.SEU_REF:SENHA@aws-0-us-east-1.pooler.supabase.com:5432/postgres
const { DATABASE_URL } = process.env;
const PORT = process.env.PORT || 3000;

if (!DATABASE_URL) {
  console.error('Defina DATABASE_URL no arquivo .env');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  // O Supabase exige SSL. Use DATABASE_SSL=false para Postgres local.
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
});

const app = express();

app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// O Postgres devolve bigint/numeric como texto; converte para numero
function toProduct(row) {
  return { ...row, id: Number(row.id), price: Number(row.price) };
}

// Valida e normaliza o corpo do produto (POST e PUT)
function parseProduct(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const price = Number(body.price);

  if (!name) return { error: 'O campo "name" e obrigatorio.' };
  if (body.price === undefined || body.price === '' || Number.isNaN(price) || price < 0) {
    return { error: 'O campo "price" deve ser um numero maior ou igual a zero.' };
  }
  return { product: { name, description, price } };
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID invalido.' });
    return null;
  }
  return id;
}

// Envolve as rotas async para tratar erros do banco
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro no banco de dados.', details: error.message });
  }
};

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'products-api' });
});

// GET - todos os produtos
app.get('/products', handle(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products ORDER BY id');
  res.json(rows.map(toProduct));
}));

// GET - um produto pelo ID
app.get('/products/:id', handle(async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  if (rows.length === 0) return res.status(404).json({ error: `Produto ${id} nao encontrado.` });
  res.json(toProduct(rows[0]));
}));

// POST - cadastrar produto
app.post('/products', handle(async (req, res) => {
  const { product, error } = parseProduct(req.body || {});
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    'INSERT INTO products (name, description, price) VALUES ($1, $2, $3) RETURNING *',
    [product.name, product.description, product.price]
  );
  res.status(201).json(toProduct(rows[0]));
}));

// PUT - alterar produto
app.put('/products/:id', handle(async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const { product, error } = parseProduct(req.body || {});
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    'UPDATE products SET name = $1, description = $2, price = $3 WHERE id = $4 RETURNING *',
    [product.name, product.description, product.price, id]
  );
  if (rows.length === 0) return res.status(404).json({ error: `Produto ${id} nao encontrado.` });
  res.json(toProduct(rows[0]));
}));

// DELETE - remover produto
app.delete('/products/:id', handle(async (req, res) => {
  const id = parseId(req, res);
  if (id === null) return;
  const { rows } = await pool.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);
  if (rows.length === 0) return res.status(404).json({ error: `Produto ${id} nao encontrado.` });
  res.json({ message: `Produto ${id} removido.`, product: toProduct(rows[0]) });
}));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API rodando na porta ${PORT}`);
});
