import type { MarsadLocale } from '@/types/marsad';

interface ReportOptions {
    title: string;
    text: string;
    subtitle: string;
    locale: MarsadLocale;
    filename: string;
    compact?: boolean;
}

export function reportFileDate(date = new Date()): string {
    return [date.getDate(), date.getMonth() + 1, date.getFullYear()]
        .map((value) => String(value).padStart(2, '0')).join('-');
}

export function reportDisplayDate(date = new Date()): string {
    return reportFileDate(date).replaceAll('-', '/');
}

function wrapText(context: CanvasRenderingContext2D, text: string, width: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > width) {
            lines.push(line);
            line = '';
        }
        // Split long identifiers too, so a single word cannot run off the page.
        for (const character of word) {
            const next = line + character;
            if (line && context.measureText(next).width > width) {
                lines.push(line);
                line = '';
            }
            line += character;
        }
        line += ' ';
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
}

function createPdf(pages: HTMLCanvasElement[]): Blob {
    const encoder = new TextEncoder();
    const parts: BlobPart[] = [];
    const offsets: number[] = [];
    let length = 0;
    const append = (value: string | Uint8Array<ArrayBuffer>) => {
        const bytes = typeof value === 'string' ? encoder.encode(value) : value;
        parts.push(bytes);
        length += bytes.length;
    };
    const object = (id: number, write: () => void) => {
        offsets[id] = length;
        append(`${id} 0 obj\n`);
        write();
        append('\nendobj\n');
    };
    append('%PDF-1.4\n');
    object(1, () => append('<< /Type /Catalog /Pages 2 0 R >>'));
    object(2, () => append(`<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${pages.length} >>`));
    pages.forEach((canvas, index) => {
        const pageId = 3 + index * 3;
        const binary = atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const content = `q 595.28 0 0 841.89 0 0 cm /Im${index} Do Q`;
        object(pageId, () => append(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${index} ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`));
        object(pageId + 1, () => append(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
        object(pageId + 2, () => {
            append(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
            append(bytes);
            append('\nendstream');
        });
    });
    const count = 3 + pages.length * 3;
    const start = length;
    append(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let i = 1; i < count; i++) append(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    append(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
}

/** The reference's A4 canvas layout preserves Arabic shaping in downloaded PDFs. */
export async function downloadReport({ title, text, subtitle, locale, filename, compact = false }: ReportOptions): Promise<void> {
    await document.fonts.ready;
    const isAr = locale !== 'en';
    const width = 1240;
    const height = 1754;
    const margin = 100;
    const font = '"IBM Plex Sans Arabic", Tahoma, Arial, sans-serif';
    const pages: HTMLCanvasElement[] = [];
    let y = 260;
    const newPage = (): CanvasRenderingContext2D => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Unable to create report');
        context.direction = isAr ? 'rtl' : 'ltr';
        context.textAlign = isAr ? 'right' : 'left';
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.fillStyle = '#0f3d4a';
        context.fillRect(0, 0, width, 150);
        context.fillStyle = '#ffffff';
        context.font = `700 36px ${font}`;
        context.fillText(isAr ? 'مرصاد' : 'MARSAD', isAr ? width - margin : margin, 65);
        context.font = `500 26px ${font}`;
        context.fillStyle = '#cfe3e8';
        context.fillText(title, isAr ? width - margin : margin, 115, width - margin * 2);
        const markX = isAr ? margin + 30 : width - margin - 30;
        context.strokeStyle = '#5db0c1';
        context.lineWidth = 4;
        context.beginPath();
        context.arc(markX, 75, 30, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = '#ed575d';
        context.beginPath();
        context.arc(markX + 12, 88, 8, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#51646b';
        context.font = `21px ${font}`;
        const metadata = wrapText(context, subtitle, width - margin * 2);
        metadata.forEach((line, i) => context.fillText(line, isAr ? width - margin : margin, 198 + i * 32));
        y = 250 + Math.max(0, metadata.length - 1) * 32;
        pages.push(canvas);
        return context;
    };
    let context = newPage();
    for (const paragraph of text.split('\n')) {
        if (!paragraph.trim()) { y += compact ? 14 : 20; continue; }
        const heading = /^(أولًا|ثانيًا|ثالثًا|رابعًا|خامسًا|سادسًا|التوصية|[1-6]\. [A-Z])/.test(paragraph);
        const lineHeight = heading ? (compact ? 40 : 48) : (compact ? 34 : 40);
        const style = `${heading ? '700 26' : '400 24'}px ${font}`;
        context.font = style;
        if (heading && y + lineHeight * 2 > height - 120) context = newPage();
        context.font = style;
        for (const line of wrapText(context, paragraph, width - margin * 2)) {
            if (y + lineHeight > height - 120) context = newPage();
            context.font = style;
            context.fillStyle = heading ? '#0f3d4a' : '#14232a';
            context.fillText(line, isAr ? width - margin : margin, y);
            y += lineHeight;
        }
    }
    pages.forEach((canvas, index) => {
        const footer = canvas.getContext('2d')!;
        footer.font = `20px ${font}`;
        footer.fillStyle = '#dde4e6';
        footer.fillRect(margin, height - 100, width - margin * 2, 2);
        footer.fillStyle = '#51646b';
        footer.textAlign = isAr ? 'right' : 'left';
        footer.fillText(isAr ? 'مرصاد | إدارة المخاطر للمكاتب الهندسية' : 'MARSAD | Engineering Risk Management', isAr ? width - margin : margin, height - 60);
        footer.textAlign = isAr ? 'left' : 'right';
        footer.fillText(isAr ? `صفحة ${index + 1} من ${pages.length}` : `Page ${index + 1} of ${pages.length}`, isAr ? margin : width - margin, height - 60);
    });
    const url = URL.createObjectURL(createPdf(pages));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
