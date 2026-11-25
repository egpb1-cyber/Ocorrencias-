const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const rotas = require('./routes');
const tratarErros = require('./middlewares/erros');

const app = express();
app.use(cors({ origin: env.corsOrigin.split(',') }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', rotas);
app.use('/api', (req, res) => res.status(404).json({ codigo: 'NAO_ENCONTRADO', mensagem: 'Rota não encontrada.' }));
app.use(tratarErros);

module.exports = app;
