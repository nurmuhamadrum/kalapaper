"use client";

import React from "react";
import { ZineCoverRenderer } from "@/components/studio/ZineCoverRenderer";
import { ZinePageRenderer } from "@/components/studio/ZinePageRenderer";
import {
  buildPhysicalPrintSheets,
  type StudioPhoto,
} from "@/lib/studio/imposition";
import type {
  DuplexPrintMode,
  OrderItem,
  PageLayoutConfig,
  ZineLayoutConfig,
} from "@/types/database";

export type ActivePrintJob =
  | null
  | { kind: "cover" }
  | {
      kind: "pages";
      duplexMode: DuplexPrintMode;
      reverseBackOrder: boolean;
    };

interface PrintSheetDocumentProps {
  printJob: ActivePrintJob;
  item: OrderItem;
  orderCode: string;
  layout: ZineLayoutConfig;
  photoMap: Record<string, StudioPhoto>;
}

function SpineStitchOverlay({
  showMarks,
}: {
  showMarks: boolean;
}) {
  if (!showMarks) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-between z-20">
      <span className="w-[0.3mm] h-[3.5mm] bg-[#1E4D36]/55" />
      <div className="flex-1 flex flex-col items-center justify-evenly py-[18%]">
        <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
        <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
        <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
      </div>
      <span className="w-[0.3mm] h-[3.5mm] bg-[#1E4D36]/55" />
    </div>
  );
}

export function PrintSheetDocument({
  printJob,
  item,
  orderCode,
  layout,
  photoMap,
}: PrintSheetDocumentProps) {
  if (!printJob) {
    return null;
  }

  const pageByNumber = new Map<number, PageLayoutConfig>();
  for (const p of layout.pages) {
    pageByNumber.set(p.pageNumber, p);
  }

  const fallbackPage = (pageNumber: number): PageLayoutConfig =>
    pageByNumber.get(pageNumber) ?? {
      pageNumber,
      template: "blank",
      slots: [],
      showPageNumber: false,
    };

  if (printJob.kind === "cover") {
    const isA6Portrait2Up =
      item.size === "A6" && layout.paperMode !== "a5_precut";
    const widthMm = isA6Portrait2Up ? 210 : item.size === "A6" ? 210 : 297;
    const heightMm = isA6Portrait2Up ? 297 : item.size === "A6" ? 148 : 210;

    return (
      <div id="kalapaper-print-root" className="hidden print:block">
        <style>{`@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`}</style>

        {isA6Portrait2Up ? (
          <div
            className="kalapaper-print-sheet flex flex-col"
            style={{ width: "210mm", height: "297mm" }}
          >
            <div className="relative w-full" style={{ height: "148.5mm" }}>
              <ZineCoverRenderer
                cover={layout.cover}
                size="A6"
                mode="print"
                orderCode={orderCode}
              />
            </div>

            {/* Garis potong tengah A4 -> 2x A5 untuk cover A6 */}
            <div className="relative w-full h-0 border-t border-dashed border-[#1E4D36]/45">
              <span className="absolute right-2 -top-3 text-[6.5px] font-mono uppercase tracking-widest text-[#1E4D36]/60 bg-white/80 px-1">
                Potong Tengah (148,5 mm)
              </span>
            </div>

            <div className="relative w-full" style={{ height: "148.5mm" }}>
              {layout.cover.a6CoverCopies === 2 ? (
                <ZineCoverRenderer
                  cover={layout.cover}
                  size="A6"
                  mode="print"
                  orderCode={orderCode}
                />
              ) : (
                <div className="w-full h-full bg-white" />
              )}
            </div>
          </div>
        ) : (
          <div
            className="kalapaper-print-sheet"
            style={{ width: `${widthMm}mm`, height: `${heightMm}mm` }}
          >
            <ZineCoverRenderer
              cover={layout.cover}
              size={item.size}
              mode="print"
              orderCode={orderCode}
            />
          </div>
        )}
      </div>
    );
  }

  const physicalSheets = buildPhysicalPrintSheets({
    pageCount: item.page_count,
    size: item.size,
    paperMode: layout.paperMode,
    duplexMode: printJob.duplexMode,
    reverseBackOrder: printJob.reverseBackOrder,
  });

  const first = physicalSheets[0];
  const pageWidthMm = first?.pageWidthMm ?? 297;
  const pageHeightMm = first?.pageHeightMm ?? 210;
  const isTwoUp = item.size === "A6" && layout.paperMode === "a4_portrait_2up";

  return (
    <div id="kalapaper-print-root" className="hidden print:block">
      <style>{`@page { size: ${pageWidthMm}mm ${pageHeightMm}mm; margin: 0; }`}</style>

      {physicalSheets.map((sheet) => (
        <div
          key={sheet.key}
          className="kalapaper-print-sheet flex flex-col"
          style={{
            width: `${sheet.pageWidthMm}mm`,
            height: `${sheet.pageHeightMm}mm`,
          }}
        >
          {isTwoUp ? (
            <>
              <div className="relative w-full grid grid-cols-2" style={{ height: "148.5mm" }}>
                <SpineStitchOverlay showMarks={layout.showInnerFoldMarks} />
                <ZinePageRenderer
                  page={fallbackPage(sheet.halves[0].leftPage)}
                  theme={layout.theme}
                  size={item.size}
                  photoMap={photoMap}
                  side="left"
                  mode="print"
                  showGlobalPageNumbers={layout.showGlobalPageNumbers}
                />
                <ZinePageRenderer
                  page={fallbackPage(sheet.halves[0].rightPage)}
                  theme={layout.theme}
                  size={item.size}
                  photoMap={photoMap}
                  side="right"
                  mode="print"
                  showGlobalPageNumbers={layout.showGlobalPageNumbers}
                />
              </div>

              <div className="relative w-full h-0 border-t border-dashed border-[#1E4D36]/40" />

              <div className="relative w-full grid grid-cols-2" style={{ height: "148.5mm" }}>
                {sheet.halves[1] ? (
                  <>
                    <SpineStitchOverlay showMarks={layout.showInnerFoldMarks} />
                    <ZinePageRenderer
                      page={fallbackPage(sheet.halves[1].leftPage)}
                      theme={layout.theme}
                      size={item.size}
                      photoMap={photoMap}
                      side="left"
                      mode="print"
                      showGlobalPageNumbers={layout.showGlobalPageNumbers}
                    />
                    <ZinePageRenderer
                      page={fallbackPage(sheet.halves[1].rightPage)}
                      theme={layout.theme}
                      size={item.size}
                      photoMap={photoMap}
                      side="right"
                      mode="print"
                      showGlobalPageNumbers={layout.showGlobalPageNumbers}
                    />
                  </>
                ) : (
                  <div className="col-span-2 w-full h-full bg-white" />
                )}
              </div>
            </>
          ) : (
            <div className="relative w-full h-full grid grid-cols-2">
              <SpineStitchOverlay showMarks={layout.showInnerFoldMarks} />
              <ZinePageRenderer
                page={fallbackPage(sheet.halves[0].leftPage)}
                theme={layout.theme}
                size={item.size}
                photoMap={photoMap}
                side="left"
                mode="print"
                showGlobalPageNumbers={layout.showGlobalPageNumbers}
              />
              <ZinePageRenderer
                page={fallbackPage(sheet.halves[0].rightPage)}
                theme={layout.theme}
                size={item.size}
                photoMap={photoMap}
                side="right"
                mode="print"
                showGlobalPageNumbers={layout.showGlobalPageNumbers}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
