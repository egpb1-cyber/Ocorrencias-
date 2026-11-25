const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ErroApp = require('../utils/ErroApp');

const PASTA = path.resolve(__dirname, '../../storage/relatorios');
fs.mkdirSync(PASTA, { recursive: true });

const EXTENSOES = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.png', '.jpg', '.jpeg'];

module.exports = multer({
  storage: multer.diskStorage({
    destination: PASTA,
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!EXTENSOES.includes(ext)) {
      return cb(new ErroApp(400, 'VALIDACAO', 'Tipo de arquivo não permitido.', [{ campo: 'arquivo', mensagem: `Use: ${EXTENSOES.join(', ')}` }]));
    }
    return cb(null, true);
  },
});
module.exports.PASTA = PASTA;
