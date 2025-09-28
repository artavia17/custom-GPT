import React, { useRef } from 'react';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import './TableRenderer.css';

interface TableRendererProps {
  children: React.ReactNode;
  tableData?: string[][];
  tableTitle?: string;
}

const TableRenderer: React.FC<TableRendererProps> = ({ children, tableData, tableTitle = 'Tabla' }) => {
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const extractTableData = (tableElement: HTMLTableElement): string[][] => {
    const rows = Array.from(tableElement.querySelectorAll('tr'));
    return rows.map(row => {
      const cells = Array.from(row.querySelectorAll('th, td'));
      return cells.map(cell => cell.textContent?.trim() || '');
    });
  };

  const handleDownloadExcel = () => {
    try {
      let data: string[][];

      if (tableData) {
        data = tableData;
      } else {
        // Extraer datos de la tabla HTML desde el contenedor actual
        const tableElement = tableContainerRef.current?.querySelector('table');
        if (!tableElement) {
          console.error('No se encontró ninguna tabla para exportar');
          return;
        }
        data = extractTableData(tableElement);
      }

      if (data.length === 0) {
        console.error('No hay datos para exportar');
        return;
      }

      // Crear workbook y worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(data);

      // Configurar el ancho de las columnas automáticamente
      const maxWidths = data[0]?.map((_, colIndex) =>
        Math.max(...data.map(row => (row[colIndex] || '').length))
      ) || [];

      ws['!cols'] = maxWidths.map(width => ({ width: Math.min(width + 2, 50) }));

      // Agregar la hoja al workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Datos');

      // Descargar el archivo
      const fileName = `${tableTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
    } catch (error) {
      console.error('Error al generar archivo Excel:', error);
    }
  };

  return (
    <div className="table-container" ref={tableContainerRef}>
      <div className="table-header">
        <button
          className="download-excel-btn apple-button secondary"
          onClick={handleDownloadExcel}
          title="Descargar como Excel"
        >
          <Download size={16} />
          <span>Descargar Excel</span>
        </button>
      </div>
      <div className="table-content">
        {children}
      </div>
    </div>
  );
};

export default TableRenderer;