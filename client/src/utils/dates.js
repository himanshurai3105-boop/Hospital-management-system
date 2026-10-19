export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtDMY = (s) => {
  if (!s) return "-";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};
export const fmtRange = (from, to) => (from === to ? fmtDMY(from) : `${fmtDMY(from)} to ${fmtDMY(to)}`);