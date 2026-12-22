import { memo, useCallback, useState } from 'react';

// Кнопка «Export PDF»: сохраняет текущий список студентов в PDF.
//
// ✅ ОПТИМИЗАЦИЯ №4 (ленивая загрузка на уровне компонента):
// jspdf и jspdf-autotable загружаются динамическим import() только в момент
// клика. Vite выносит их в отдельные JS-файлы, и главный бандл становится меньше.
function ExportButtonComponent({ students }) {
  const [busy, setBusy] = useState(false);

  const handleExport = useCallback(async () => {
    setBusy(true);
    try {
      const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.text(`StudentHub — ${students.length} students`, 14, 14);
      autoTable(doc, {
        startY: 20,
        head: [['ID', 'Name', 'Faculty', 'Year', 'GPA', 'Rank', 'Status']],
        body: students.map((s) => [s.id, s.name, s.faculty, s.year, s.gpa.toFixed(2), s.rank, s.status]),
        styles: { fontSize: 8 },
      });
      doc.save('students.pdf');
    } finally {
      setBusy(false);
    }
  }, [students]);

  return (
    <button type="button" className="btn btn--secondary" onClick={handleExport} disabled={busy || students.length === 0}>
      {busy ? 'Exporting...' : 'Export PDF'}
    </button>
  );
}

export const ExportButton = memo(ExportButtonComponent);
