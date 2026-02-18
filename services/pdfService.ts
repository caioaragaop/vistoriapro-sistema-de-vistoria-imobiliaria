
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Inspection } from '../types';

export const generatePDF = async (inspection: Inspection) => {
  try {
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      putOnlyUsedFonts: true
    }) as any;
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // Header
    doc.setFillColor(30, 58, 138); 
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('VistoriaPro', 15, 20);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Relatório Técnico de Vistoria #${inspection.id.slice(0, 8)}`, 15, 28);
    doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 15, 34);

    yPos = 55;

    // Concatena o endereço para o relatório
    const fullAddress = `${inspection.street}${inspection.number ? `, ${inspection.number}` : ''}${inspection.neighborhood ? ` - ${inspection.neighborhood}` : ''}${inspection.city ? `, ${inspection.city}` : ''}`;

    // 1. Dados Iniciais
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('1. DADOS DO IMÓVEL E DAS PARTES', 15, yPos);
    
    yPos += 10;
    autoTable(doc, {
      startY: yPos,
      head: [['Campo', 'Informação']],
      body: [
        ['Endereço', fullAddress],
        ['Tipo de Imóvel', inspection.propertyType],
        ['Data da Vistoria', new Date(inspection.date).toLocaleDateString('pt-BR')],
        ['Tipo de Vistoria', inspection.type],
        ['Proprietário', `${inspection.ownerName}${inspection.ownerCpfCnpj ? ` - CPF/CNPJ: ${inspection.ownerCpfCnpj}` : ''}`],
        ['Inquilino', `${inspection.tenantName || 'N/A'}${inspection.tenantCpfCnpj ? ` - CPF/CNPJ: ${inspection.tenantCpfCnpj}` : ''}`],
      ],
      theme: 'striped',
      headStyles: { fillColor: [71, 85, 105] },
      margin: { left: 15, right: 15 }
    });

    yPos = doc.lastAutoTable.finalY + 15;

    // 2. Ambientes
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('2. DESCRIÇÃO DOS AMBIENTES', 15, yPos);
    yPos += 10;

    inspection.rooms.forEach((room) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setFillColor(241, 245, 249);
      doc.rect(15, yPos - 5, pageWidth - 30, 8, 'F');
      doc.text(`${room.name}`, 18, yPos);
      yPos += 10;

      const body = room.items.map(item => [
        item.name,
        item.conservation,
        item.technicalNotes || item.description || 'N/A'
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [['Item', 'Estado', 'Descrição Detalhada']],
        body: body,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [100, 116, 139] },
        margin: { left: 15, right: 15 },
        columnStyles: {
          0: { cellWidth: 40 },
          1: { cellWidth: 25, fontStyle: 'bold' },
          2: { cellWidth: 'auto' }
        },
        didParseCell: (data: any) => {
          if (data.section === 'body' && data.column.index === 1) {
            const val = data.cell.raw;
            if (val === 'Novo') {
              data.cell.styles.fillColor = [16, 185, 129];
              data.cell.styles.textColor = [255, 255, 255];
            } else if (val === 'Bom') {
              data.cell.styles.fillColor = [59, 130, 246];
              data.cell.styles.textColor = [255, 255, 255];
            } else if (val === 'Regular') {
              data.cell.styles.fillColor = [253, 224, 71];
              data.cell.styles.textColor = [66, 32, 6];
            } else if (val === 'Ruim') {
              data.cell.styles.fillColor = [239, 68, 68];
              data.cell.styles.textColor = [255, 255, 255];
            }
          }
        }
      });

      yPos = doc.lastAutoTable.finalY + 15;
    });

    // 3. Fotos
    if (inspection.rooms.some(r => r.items.some(i => i.photos.length > 0))) {
      doc.addPage();
      yPos = 20;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('3. REGISTRO FOTOGRÁFICO', 15, yPos);
      yPos += 15;

      let photoCount = 0;
      const imgWidth = 85;
      const imgHeight = 65;
      const margin = 15;

      inspection.rooms.forEach(room => {
        room.items.forEach(item => {
          item.photos.forEach(photo => {
            if (yPos + imgHeight > 275) {
                doc.addPage();
                yPos = 20;
                photoCount = 0;
            }

            const itemsPerRow = 2;
            const xPos = (photoCount % itemsPerRow) === 0 ? margin : margin + imgWidth + 10;
            const currentY = yPos + (Math.floor(photoCount / itemsPerRow) * (imgHeight + 15));
            
            if (currentY + imgHeight > 275) {
                doc.addPage();
                yPos = 20;
                photoCount = 0;
                renderPhoto(doc, photo.url, margin, yPos, imgWidth, imgHeight, `${room.name}: ${item.name}`);
            } else {
                renderPhoto(doc, photo.url, xPos, currentY, imgWidth, imgHeight, `${room.name}: ${item.name}`);
            }

            photoCount++;
          });
        });
      });
      yPos = doc.internal.pageSize.getHeight() - 20; // reset pos after photos for sanity
    }

    // 4. Assinaturas
    // Verifica se precisa de nova página para as assinaturas (precisa de aprox 50-60mm)
    const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : yPos;
    if (lastY > pageHeight - 60) {
      doc.addPage();
      yPos = 30;
    } else {
      yPos = lastY + 20;
    }

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('4. ASSINATURAS', 15, yPos);
    yPos += 25;

    const signatureLineWidth = 75;
    const marginSide = 20;
    
    // Assinatura Proprietário (Esquerda)
    doc.line(marginSide, yPos, marginSide + signatureLineWidth, yPos);
    doc.setFontSize(9);
    doc.text('PROPRIETÁRIO', marginSide + (signatureLineWidth/2), yPos + 5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(inspection.ownerName, marginSide + (signatureLineWidth/2), yPos + 10, { align: 'center' });
    if (inspection.ownerCpfCnpj) {
      doc.text(`CPF/CNPJ: ${inspection.ownerCpfCnpj}`, marginSide + (signatureLineWidth/2), yPos + 14, { align: 'center' });
    }

    // Assinatura Inquilino (Direita)
    const rightMarginStart = pageWidth - marginSide - signatureLineWidth;
    doc.line(rightMarginStart, yPos, pageWidth - marginSide, yPos);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('INQUILINO', rightMarginStart + (signatureLineWidth/2), yPos + 5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(inspection.tenantName || '__________________________', rightMarginStart + (signatureLineWidth/2), yPos + 10, { align: 'center' });
    if (inspection.tenantCpfCnpj) {
      doc.text(`CPF/CNPJ: ${inspection.tenantCpfCnpj}`, rightMarginStart + (signatureLineWidth/2), yPos + 14, { align: 'center' });
    }

    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(`VistoriaPro - Documento de Fé Pública - Página ${i} de ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    }

    const filename = `Relatorio_Vistoria_${inspection.street.substring(0,15).replace(/\s/g, '_')}.pdf`;
    doc.save(filename);
    return true;
  } catch (err) {
    console.error("PDF Error:", err);
    throw err;
  }
};

function renderPhoto(doc: any, url: string, x: number, y: number, w: number, h: number, label: string) {
    try {
        let format = 'JPEG';
        if (url.startsWith('data:image/png')) format = 'PNG';
        if (url.startsWith('data:image/webp')) format = 'WEBP';
        doc.addImage(url, format, x, y, w, h, undefined, 'FAST');
        doc.setFontSize(7);
        doc.setTextColor(120);
        doc.text(label, x, y + h + 4);
    } catch (e) {
        doc.rect(x, y, w, h);
        doc.setFontSize(8);
        doc.text("Erro no arquivo de imagem", x + 5, y + (h/2));
    }
}
