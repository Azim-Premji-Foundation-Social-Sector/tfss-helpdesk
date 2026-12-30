export type ExportFormat = "csv" | "xlsx" | "pdf";
export type ExportCell = string | number;

export interface ExportTable {
  title: string;
  header: string[];
  rows: ExportCell[][];
}

/** Download a table as CSV, Excel or PDF. Excel and PDF libraries load on first use. */
export async function exportTable(format: ExportFormat, table: ExportTable, basename: string): Promise<void> {
  const filename = `${basename}.${format}`;
  if (format === "csv") saveBlob(new Blob(["\uFEFF" + toCsv(table)], { type: "text/csv;charset=utf-8;" }), filename);
  else if (format === "xlsx") saveBlob(await toXlsx(table), filename);
  else await savePdf(table, filename);
}

/** Quote a cell, and defuse values a spreadsheet would run as a formula. */
function csvCell(value: ExportCell): string {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text.trim())) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv({ header, rows }: ExportTable): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

async function toXlsx({ header, rows }: ExportTable): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Tickets", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.addRow(header).font = { bold: true };
  sheet.addRows(rows);
  header.forEach((label, index) => {
    const longest = rows.reduce((width, row) => Math.max(width, String(row[index] ?? "").length), label.length);
    sheet.getColumn(index + 1).width = Math.min(60, longest + 2);
  });
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

async function savePdf({ title, header, rows }: ExportTable, filename: string): Promise<void> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(13);
  doc.text(title, 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`${rows.length} rows · exported ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`, 14, 20);
  autoTable(doc, {
    head: [header],
    body: rows.map((row) => row.map(String)),
    startY: 24,
    styles: { fontSize: 8, cellPadding: 1.5, overflow: "linebreak" },
    headStyles: { fillColor: [56, 56, 56] },
  });
  doc.save(filename);
}

function saveBlob(blob: Blob, filename: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}
