interface Report {
  title: string;
  facility: string;
  details: ReadonlyArray<readonly [label: string, value: string]>;
  sections: ReadonlyArray<readonly [heading: string, body: string]>;
  measurements?: ReadonlyArray<
    readonly [test: string, value: string, reference: string, flag: string]
  >;
}

const reportDate = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function reportTimestamp(at: number) {
  return reportDate.format(at) + ' IST';
}

function ascii(text: string) {
  return text
    .replace(/[–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[µμ]/g, 'u')
    .replace(/³/g, '^3')
    .replace(/[’‘]/g, "'")
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^ -~]/g, ' ');
}

function wrap(value: string, length: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of ascii(value).split(/\s+/)) {
    if (line && line.length + word.length + 1 > length) {
      lines.push(line);
      line = '';
    }
    line += (line ? ' ' : '') + word;
  }
  return [...lines, line];
}

export function createReportPdf(report: Report): Blob {
  const pages: string[] = [];
  let commands = '';
  let y = 0;
  const put = (value: string, x: number, at: number, size: number, bold = false) => {
    const safe = ascii(value).replace(/[\\()]/g, '\\$&');
    commands += `BT /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${x} ${at} Tm (${safe}) Tj ET\n`;
  };
  const rule = (at: number) => {
    commands += `0.82 0.85 0.92 RG 48 ${at} m 547 ${at} l S\n`;
  };
  const closePage = () => {
    rule(74);
    put('TrueCare | Synthetic demo record', 48, 55, 9);
    put(String(pages.length + 1), 528, 55, 9);
    pages.push(commands);
  };
  const page = () => {
    commands = '0.13 0.18 0.33 rg\n';
    put(report.facility, 48, 795, 12, true);
    put(report.title, 48, 758, 26, true);
    rule(736);
    y = 713;
  };
  const space = (height: number) => {
    if (y - height >= 92) return;
    closePage();
    page();
  };

  page();
  for (const [label, value] of report.details) {
    const lines = wrap(value, 55);
    space(14 * lines.length);
    put(label, 48, y, 10, true);
    for (const line of lines) {
      put(line, 181, y, 11);
      y -= 14;
    }
    y -= 6;
  }
  y -= 14;
  for (const [heading, body] of report.sections) {
    space(36);
    put(heading, 48, y, 13, true);
    y -= 19;
    for (const line of wrap(body, 86)) {
      space(15);
      put(line, 48, y, 11);
      y -= 15;
    }
    y -= 15;
  }
  if (report.measurements?.length) {
    const columns = [48, 217, 322, 471];
    space(39);
    put('Laboratory measurements', 48, y, 13, true);
    y -= 22;
    ['Test', 'Result', 'Sample reference', 'Flag'].forEach((heading, index) =>
      put(heading, columns[index], y, 10, true),
    );
    rule(y - 7);
    y -= 22;
    for (const row of report.measurements) {
      const lines = row.map((value, index) => wrap(value, [24, 16, 22, 12][index]));
      const height = Math.max(...lines.map((column) => column.length)) * 13 + 10;
      space(height);
      lines.forEach((column, index) =>
        column.forEach((line, indexInCell) =>
          put(line, columns[index], y - indexInCell * 13, 10, index === 1),
        ),
      );
      rule(y - height + 13);
      y -= height;
    }
  }
  closePage();

  const fontResources = '<< /Font << /F1 3 0 R /F2 4 0 R >> >>';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${5 + 2 * index} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    ...pages.flatMap((content, index) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources ${fontResources} /Contents ${6 + 2 * index} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    ]),
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10, '0') + ' 00000 n \n';
  });
  const start = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}trailer\n`;
  pdf += `<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
}
