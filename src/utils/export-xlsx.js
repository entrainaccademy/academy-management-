import XLSX from "xlsx-js-style";

const border = { style: "thin", color: { rgb: "D6D3D1" } };
const allBorders = { top: border, bottom: border, left: border, right: border };
const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" }, name: "Calibri", sz: 11 }, fill: { fgColor: { rgb: "C2410C" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: allBorders };
const cellStyle = { font: { name: "Calibri", sz: 11 }, alignment: { vertical: "center" }, border: allBorders };
const totalsStyle = { font: { bold: true, name: "Calibri", sz: 11 }, fill: { fgColor: { rgb: "FDE9E3" } }, border: allBorders };

/**
 * Downloads rows as a formatted, bordered .xlsx file with a bold header row and sized columns.
 * columns: [[header, (row) => value]]. Pass `totals` (one entry per column: "sum" or null/undefined)
 * to add a bold totals row summing the numeric columns.
 */
export function exportXlsx(filename, columns, rows, { totals, sheetName = "Report" } = {}) {
  const headerRow = columns.map(([header]) => header);
  const dataRows = rows.map((row) => columns.map(([, pick]) => pick(row)));
  const aoa = [headerRow, ...dataRows];
  const totalsRowIndex = totals ? aoa.length : -1;
  if (totals) {
    aoa.push(columns.map((_, index) => {
      if (index === 0) return "TOTAL";
      if (totals[index] !== "sum") return "";
      return dataRows.reduce((sum, row) => sum + (Number(row[index]) || 0), 0);
    }));
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  for (let c = 0; c < headerRow.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[addr]) ws[addr].s = headerStyle;
  }
  for (let r = 1; r < aoa.length; r++) {
    for (let c = 0; c < headerRow.length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) continue;
      ws[addr].s = r === totalsRowIndex ? totalsStyle : cellStyle;
    }
  }
  ws["!cols"] = headerRow.map((header, index) => {
    const maxLen = Math.max(String(header).length, ...aoa.map((row) => String(row[index] ?? "").length));
    return { wch: Math.min(40, Math.max(10, maxLen + 2)) };
  });
  ws["!rows"] = [{ hpt: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
