export async function excel(rows: unknown[], name: string) {
  const XLSX = await import("xlsx");
  const safe = rows.map((row) =>
    Object.fromEntries(
      Object.entries(row as Record<string, unknown>).map(([k, v]) => [
        k,
        v === null
          ? "not connected"
          : typeof v === "object"
            ? JSON.stringify(v)
            : typeof v === "string" && /^[=+@-]/.test(v)
              ? `'${v}`
              : v,
      ]),
    ),
  );
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(safe), "Sample data");
  const bytes = XLSX.write(book, { bookType: "xlsx", type: "array" });
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Salitex-${name}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
