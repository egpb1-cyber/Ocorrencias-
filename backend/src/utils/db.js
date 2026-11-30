function camelize(row) {
  if (!row) return row;
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()), value]),
  );
}

function camelizeRows(rows) {
  return rows.map(camelize);
}

module.exports = { camelize, camelizeRows };
