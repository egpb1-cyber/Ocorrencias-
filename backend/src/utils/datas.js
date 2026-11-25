const dia = (d) => d.toISOString().slice(0, 10);
function hojeISO() { return dia(new Date()); }
function diasAtrasISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dia(d);
}
module.exports = { hojeISO, diasAtrasISO };
