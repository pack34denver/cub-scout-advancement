import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage, PDFImage } from "pdf-lib";
import QRCode from "qrcode";
import type { AdventureRequirements, Scout } from "./parser";

const PAGE_WIDTH = 612; // 8.5in * 72pt/in
const PAGE_HEIGHT = 792; // 11in * 72pt/in
const MARGIN = 36; // 0.5in * 72pt/in
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 540pt

const PRIMARY_BLUE = rgb(0.17, 0.42, 0.69);
const TEXT_DARK = rgb(0.18, 0.22, 0.28);
const TEXT_MUTED = rgb(0.42, 0.47, 0.53);
const CARD_BG = rgb(0.97, 0.98, 0.99);
const BORDER_LIGHT = rgb(0.89, 0.91, 0.94);
const WHITE = rgb(1, 1, 1);

interface PdfContext {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  fontItalic: PDFFont;
  denLogo: PDFImage | null;
  adventureImages: Map<string, PDFImage>;
  qrCache: Map<string, PDFImage>;
}

const triggerPdfDownload = (bytes: Uint8Array, filename: string) => {
  const safeBytes = new Uint8Array(bytes);
  const blob = new Blob([safeBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const fetchPngBytes = async (url: string): Promise<Uint8Array | null> => {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
};

const embedPngSafe = async (doc: PDFDocument, url: string): Promise<PDFImage | null> => {
  const bytes = await fetchPngBytes(url);
  if (!bytes) return null;
  try {
    return await doc.embedPng(bytes);
  } catch {
    return null;
  }
};

const getQrImage = async (ctx: PdfContext, value: string): Promise<PDFImage | null> => {
  if (!value) return null;
  const cached = ctx.qrCache.get(value);
  if (cached) return cached;

  try {
    const dataUrl = await QRCode.toDataURL(value, {
      margin: 1,
      width: 180,
      color: { dark: "#000000", light: "#ffffff" },
    });
    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const img = await ctx.doc.embedPng(bytes);
    ctx.qrCache.set(value, img);
    return img;
  } catch {
    return null;
  }
};

const wrapText = (text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] => {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let slice = "";
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
            slice += ch;
          } else {
            if (slice) lines.push(slice);
            slice = ch;
          }
        }
        current = slice;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
};

const ensureSpace = (ctx: PdfContext, neededHeight: number) => {
  if (ctx.y - neededHeight < MARGIN) {
    ctx.page = ctx.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    ctx.y = PAGE_HEIGHT - MARGIN;
  }
};

const drawScoutHeader = (ctx: PdfContext, scoutName: string, rank: string) => {
  ensureSpace(ctx, 42);

  let xCursor = MARGIN;
  if (ctx.denLogo) {
    const dims = ctx.denLogo.scaleToFit(24, 24);
    ctx.page.drawImage(ctx.denLogo, {
      x: xCursor,
      y: ctx.y - 22,
      width: dims.width,
      height: dims.height,
    });
    xCursor += dims.width + 8;
  }

  ctx.page.drawText(`${scoutName}`, {
    x: xCursor,
    y: ctx.y - 16,
    size: 15,
    font: ctx.fontBold,
    color: PRIMARY_BLUE,
  });

  ctx.page.drawText(rank, {
    x: PAGE_WIDTH - MARGIN - ctx.fontRegular.widthOfTextAtSize(rank, 10),
    y: ctx.y - 14,
    size: 10,
    font: ctx.fontRegular,
    color: TEXT_MUTED,
  });

  ctx.y -= 28;
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: PAGE_WIDTH - MARGIN, y: ctx.y },
    thickness: 1.5,
    color: PRIMARY_BLUE,
  });
  ctx.y -= 14;
};

const drawSectionHeading = (ctx: PdfContext, title: string) => {
  ensureSpace(ctx, 26);
  ctx.page.drawText(title, {
    x: MARGIN,
    y: ctx.y - 11,
    size: 11.5,
    font: ctx.fontBold,
    color: TEXT_DARK,
  });
  ctx.y -= 16;
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: PAGE_WIDTH - MARGIN, y: ctx.y },
    thickness: 0.75,
    color: BORDER_LIGHT,
  });
  ctx.y -= 10;
};

const drawEmptyMessage = (ctx: PdfContext, message: string) => {
  ensureSpace(ctx, 20);
  ctx.page.drawText(message, {
    x: MARGIN + 4,
    y: ctx.y - 10,
    size: 9.5,
    font: ctx.fontItalic,
    color: TEXT_MUTED,
  });
  ctx.y -= 20;
};

const drawAdventureTitleRow = (
  ctx: PdfContext,
  adventure: AdventureRequirements,
  x: number,
  topY: number,
  maxWidth: number,
): number => {
  const img = ctx.adventureImages.get(adventure.name);
  let textX = x;
  let imgHeight = 0;

  if (img) {
    const dims = img.scaleToFit(22, 22);
    ctx.page.drawImage(img, {
      x,
      y: topY - dims.height,
      width: dims.width,
      height: dims.height,
    });
    textX += dims.width + 6;
    imgHeight = dims.height;
  }

  const titleLines = wrapText(adventure.name, ctx.fontBold, 10.5, maxWidth - (textX - x));
  let lineY = topY - 10;
  for (const line of titleLines) {
    ctx.page.drawText(line, {
      x: textX,
      y: lineY,
      size: 10.5,
      font: ctx.fontBold,
      color: TEXT_DARK,
    });
    lineY -= 13;
  }

  const textHeight = titleLines.length * 13 + 2;
  return Math.max(imgHeight, textHeight);
};

const drawQrBlock = async (
  ctx: PdfContext,
  adventure: AdventureRequirements,
  centerX: number,
  topY: number,
) => {
  const qrImg = await getQrImage(ctx, adventure.url);
  const qrSize = 46;
  const qrX = centerX - qrSize / 2;

  if (qrImg) {
    ctx.page.drawImage(qrImg, {
      x: qrX,
      y: topY - qrSize,
      width: qrSize,
      height: qrSize,
    });
  }

  const label = "See adventure";
  const labelWidth = ctx.fontRegular.widthOfTextAtSize(label, 7.5);
  ctx.page.drawText(label, {
    x: centerX - labelWidth / 2,
    y: topY - qrSize - 10,
    size: 7.5,
    font: ctx.fontRegular,
    color: PRIMARY_BLUE,
  });
};

const drawInProgressCard = async (ctx: PdfContext, adventure: AdventureRequirements) => {
  const qrColumnWidth = 62;
  const padding = 10;
  const innerWidth = CONTENT_WIDTH - padding * 2;
  const leftWidth = innerWidth - qrColumnWidth - 10;

  const titleLines = wrapText(adventure.name, ctx.fontBold, 10.5, leftWidth - 28);
  const titleHeight = Math.max(22, titleLines.length * 13 + 2);

  const reqEntries = Object.entries(adventure.requirements);
  const wrappedReqs: { code: string; lines: string[] }[] = reqEntries.map(([code, desc]) => ({
    code,
    lines: wrapText(`${code}. ${desc}`, ctx.fontRegular, 8.8, leftWidth - 4),
  }));

  const reqsHeight = wrappedReqs.reduce((sum, item) => sum + item.lines.length * 11.5 + 3, 0);
  const cardHeight = Math.max(72, padding * 2 + titleHeight + 6 + reqsHeight);

  ensureSpace(ctx, cardHeight + 8);

  const cardTopY = ctx.y;
  const cardBottomY = cardTopY - cardHeight;

  ctx.page.drawRectangle({
    x: MARGIN,
    y: cardBottomY,
    width: CONTENT_WIDTH,
    height: cardHeight,
    color: CARD_BG,
    borderColor: BORDER_LIGHT,
    borderWidth: 1,
  });

  const usedTitleHeight = drawAdventureTitleRow(
    ctx,
    adventure,
    MARGIN + padding,
    cardTopY - padding,
    leftWidth,
  );

  let reqY = cardTopY - padding - usedTitleHeight - 6;
  for (const item of wrappedReqs) {
    for (let i = 0; i < item.lines.length; i++) {
      const line = item.lines[i];
      if (i === 0) {
        const prefix = `${item.code}.`;
        const rest = line.slice(prefix.length);
        ctx.page.drawText(prefix, {
          x: MARGIN + padding,
          y: reqY - 8,
          size: 8.8,
          font: ctx.fontBold,
          color: TEXT_DARK,
        });
        ctx.page.drawText(rest, {
          x: MARGIN + padding + ctx.fontBold.widthOfTextAtSize(prefix, 8.8),
          y: reqY - 8,
          size: 8.8,
          font: ctx.fontRegular,
          color: TEXT_DARK,
        });
      } else {
        ctx.page.drawText(line, {
          x: MARGIN + padding,
          y: reqY - 8,
          size: 8.8,
          font: ctx.fontRegular,
          color: TEXT_DARK,
        });
      }
      reqY -= 11.5;
    }
    reqY -= 3;
  }

  await drawQrBlock(
    ctx,
    adventure,
    MARGIN + CONTENT_WIDTH - padding - qrColumnWidth / 2,
    cardTopY - padding,
  );

  ctx.y = cardBottomY - 8;
};

const drawGridCards = async (
  ctx: PdfContext,
  adventures: AdventureRequirements[],
  includeQr: boolean,
) => {
  const cols = 3;
  const gap = 10;
  const colWidth = (CONTENT_WIDTH - gap * (cols - 1)) / cols;
  const padding = 9;

  for (let i = 0; i < adventures.length; i += cols) {
    const rowItems = adventures.slice(i, i + cols);

    const rowHeights = rowItems.map((adv) => {
      const titleLines = wrapText(adv.name, ctx.fontBold, 10, colWidth - padding * 2 - 28);
      const titleH = Math.max(22, titleLines.length * 12.5 + 2);
      const qrH = includeQr ? 64 : 0;
      return padding * 2 + titleH + (includeQr ? 8 + qrH : 0);
    });

    const rowHeight = Math.max(...rowHeights);
    ensureSpace(ctx, rowHeight + gap);

    const rowTopY = ctx.y;
    const rowBottomY = rowTopY - rowHeight;

    for (let c = 0; c < rowItems.length; c++) {
      const adv = rowItems[c];
      const cellX = MARGIN + c * (colWidth + gap);

      ctx.page.drawRectangle({
        x: cellX,
        y: rowBottomY,
        width: colWidth,
        height: rowHeight,
        color: CARD_BG,
        borderColor: BORDER_LIGHT,
        borderWidth: 1,
      });

      const usedTitleH = drawAdventureTitleRow(
        ctx,
        adv,
        cellX + padding,
        rowTopY - padding,
        colWidth - padding * 2,
      );

      if (includeQr) {
        await drawQrBlock(ctx, adv, cellX + colWidth / 2, rowTopY - padding - usedTitleH - 8);
      }
    }

    ctx.y = rowBottomY - gap;
  }
};

export const buildSingleScoutPdf = async (
  scout: Scout,
  rank: string,
  denLogoUrl: string,
  getAdventureImgUrl: (rank: string, advName: string) => string,
  ensureEvenPages = false,
): Promise<PDFDocument> => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await doc.embedFont(StandardFonts.HelveticaOblique);

  const denLogo = await embedPngSafe(doc, denLogoUrl);
  const adventureImages = new Map<string, PDFImage>();

  const allAdventures = [
    ...scout.inProgressAdventures,
    ...scout.availableAdventures,
    ...scout.completedAdventures,
  ];

  for (const adv of allAdventures) {
    if (!adventureImages.has(adv.name)) {
      const img = await embedPngSafe(doc, getAdventureImgUrl(rank, adv.name));
      if (img) {
        adventureImages.set(adv.name, img);
      }
    }
  }

  const ctx: PdfContext = {
    doc,
    page,
    y: PAGE_HEIGHT - MARGIN,
    fontRegular,
    fontBold,
    fontItalic,
    denLogo,
    adventureImages,
    qrCache: new Map(),
  };

  drawScoutHeader(ctx, scout.name, rank);

  // In Progress
  drawSectionHeading(ctx, "In Progress");
  if (scout.inProgressAdventures.length === 0) {
    drawEmptyMessage(ctx, "No adventures currently in progress.");
  } else {
    for (const adv of scout.inProgressAdventures) {
      await drawInProgressCard(ctx, adv);
    }
  }
  ctx.y -= 6;

  // Available Electives
  drawSectionHeading(ctx, "Available Electives");
  if (scout.availableAdventures.length === 0) {
    drawEmptyMessage(ctx, "No remaining available electives.");
  } else {
    await drawGridCards(ctx, scout.availableAdventures, true);
  }
  ctx.y -= 6;

  // Completed
  drawSectionHeading(ctx, "Completed");
  if (scout.completedAdventures.length === 0) {
    drawEmptyMessage(ctx, "No adventures completed yet.");
  } else {
    await drawGridCards(ctx, scout.completedAdventures, false);
  }

  // Enforce even number of pages only when requested (e.g. merged Den PDF for double-sided printing)
  if (ensureEvenPages && doc.getPageCount() % 2 === 1) {
    const blankPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    blankPage.drawText("", {
      x: MARGIN,
      y: MARGIN,
      size: 1,
      font: fontRegular,
      color: WHITE,
    });
  }

  return doc;
};

export const downloadScoutPdf = async (
  scout: Scout,
  rank: string,
  denLogoUrl: string,
  getAdventureImgUrl: (rank: string, advName: string) => string,
) => {
  const doc = await buildSingleScoutPdf(scout, rank, denLogoUrl, getAdventureImgUrl, false);
  const bytes = await doc.save();
  const safeName = scout.name.replace(/\s+/g, "_");
  triggerPdfDownload(bytes, `${safeName}_advancement.pdf`);
};

export const downloadDenPdf = async (
  rank: string,
  denScouts: Scout[],
  denLogoUrl: string,
  getAdventureImgUrl: (rank: string, advName: string) => string,
) => {
  const mergedDoc = await PDFDocument.create();

  for (const scout of denScouts) {
    const scoutDoc = await buildSingleScoutPdf(scout, rank, denLogoUrl, getAdventureImgUrl, true);
    const pageIndices = scoutDoc.getPageIndices();
    const copiedPages = await mergedDoc.copyPages(scoutDoc, pageIndices);
    for (const page of copiedPages) {
      mergedDoc.addPage(page);
    }
  }

  const bytes = await mergedDoc.save();
  const safeRank = rank.replace(/\s+/g, "_");
  triggerPdfDownload(bytes, `${safeRank}_den_advancement.pdf`);
};
