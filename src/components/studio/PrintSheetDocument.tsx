"use client";

import React from "react";
import { ZineCoverRenderer } from "@/components/studio/ZineCoverRenderer";
import { ZinePageRenderer } from "@/components/studio/ZinePageRenderer";
import { normalizeBindingType } from "@/lib/catalog";
import {
  buildPhysicalPrintSheets,
  getPrintPageSide,
  isLooseLeafBinding,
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
  showFoldTicks,
  showStitchDots,
}: {
  showFoldTicks: boolean;
  showStitchDots: boolean;
}) {
  if (!showFoldTicks && !showStitchDots) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-between z-20">
      <span
        className={
          showFoldTicks ? "w-[0.3mm] h-[3.5mm] bg-[#1E4D36]/55" : "h-[3.5mm]"
        }
      />
      {showStitchDots && (
        <div className="flex-1 flex flex-col items-center justify-evenly py-[18%]">
          <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
          <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
          <span className="w-[1mm] h-[1mm] rounded-full border border-[#1E4D36]/55" />
        </div>
      )}
      <span
        className={
          showFoldTicks ? "w-[0.3mm] h-[3.5mm] bg-[#1E4D36]/55" : "h-[3.5mm]"
        }
      />
    </div>
  );
}

function LooseLeafCutOverlay({ showCutLine }: { showCutLine: boolean }) {
  if (!showCutLine) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-0 -translate-x-1/2 border-l border-dashed border-[#1E4D36]/45 z-20" />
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

  const bindingType = normalizeBindingType(item.binding_type);
  const isLooseLeaf = isLooseLeafBinding(bindingType);
  const isRefillPack = bindingType === "refill_pack";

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

  const safeMarginMm = layout.printSafeMarginMm ?? 0;

  if (printJob.kind === "cover") {
    if (isRefillPack) {
      return null;
    }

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
            <div
              className="relative w-full"
              style={{
                height: "148.5mm",
                paddingTop: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                paddingLeft: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                paddingRight: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
              }}
            >
              <ZineCoverRenderer
                cover={layout.cover}
                size="A6"
                mode="print"
                bindingType={bindingType}
                hardwareColor={item.hardware_color}
                orderCode={orderCode}
                photoMap={photoMap}
              />
            </div>

            {/* Garis potong tengah A4 -> 2x A5 untuk cover A6 */}
            <div className="relative w-full h-0 border-t border-dashed border-[#1E4D36]/45">
              <span className="absolute right-2 -top-3 text-[6.5px] font-mono uppercase tracking-widest text-[#1E4D36]/60 bg-white/80 px-1">
                Potong Tengah (148,5 mm)
              </span>
            </div>

            <div
              className="relative w-full"
              style={{
                height: "148.5mm",
                paddingBottom:
                  safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                paddingLeft: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                paddingRight: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
              }}
            >
              {layout.cover.a6CoverCopies === 2 ? (
                <ZineCoverRenderer
                  cover={layout.cover}
                  size="A6"
                  mode="print"
                  bindingType={bindingType}
                  hardwareColor={item.hardware_color}
                  orderCode={orderCode}
                  photoMap={photoMap}
                />
              ) : (
                <div className="w-full h-full bg-white" />
              )}
            </div>
          </div>
        ) : (
          <div
            className="kalapaper-print-sheet"
            style={{
              width: `${widthMm}mm`,
              height: `${heightMm}mm`,
              padding: safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
            }}
          >
            <ZineCoverRenderer
              cover={layout.cover}
              size={item.size}
              mode="print"
              bindingType={bindingType}
              hardwareColor={item.hardware_color}
              orderCode={orderCode}
              photoMap={photoMap}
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
    bindingType,
  });

  const totalFoldSheets = item.page_count / 4;
  const first = physicalSheets[0];
  const pageWidthMm = first?.pageWidthMm ?? 297;
  const pageHeightMm = first?.pageHeightMm ?? 210;
  const isTwoUp = item.size === "A6" && layout.paperMode === "a4_portrait_2up";

  const hasPanoramaInHalf = (
    leftPage: number | null,
    rightPage: number | null
  ) => {
    const lTpl = leftPage !== null ? fallbackPage(leftPage).template : null;
    const rTpl = rightPage !== null ? fallbackPage(rightPage).template : null;
    return (
      lTpl === "panorama_left" ||
      lTpl === "panorama_right" ||
      rTpl === "panorama_left" ||
      rTpl === "panorama_right"
    );
  };

  const renderPageSlot = (
    pageNumber: number | null,
    slotSide: "left" | "right"
  ) => {
    if (pageNumber === null) {
      return <div className="w-full h-full bg-white" />;
    }
    return (
      <ZinePageRenderer
        page={fallbackPage(pageNumber)}
        theme={layout.theme}
        size={item.size}
        photoMap={photoMap}
        side={getPrintPageSide(pageNumber, slotSide, isLooseLeaf)}
        mode="print"
        bindingType={bindingType}
        hardwareColor={item.hardware_color}
        showGlobalPageNumbers={layout.showGlobalPageNumbers}
        showPrintPunchMarks={layout.showInnerFoldMarks}
      />
    );
  };

  return (
    <div id="kalapaper-print-root" className="hidden print:block">
      <style>{`@page { size: ${pageWidthMm}mm ${pageHeightMm}mm; margin: 0; }`}</style>

      {physicalSheets.map((sheet) => {
        const half0 = sheet.halves[0];
        const half1 = sheet.halves[1];

        const half0ShowDots =
          !isLooseLeaf &&
          layout.showInnerFoldMarks &&
          sheet.side === "back" &&
          half0.sheetNumber === totalFoldSheets &&
          !hasPanoramaInHalf(half0.leftPage, half0.rightPage);

        const half1ShowDots =
          !isLooseLeaf &&
          Boolean(half1) &&
          layout.showInnerFoldMarks &&
          sheet.side === "back" &&
          half1.sheetNumber === totalFoldSheets &&
          !hasPanoramaInHalf(half1.leftPage, half1.rightPage);

        return (
          <div
            key={sheet.key}
            className="kalapaper-print-sheet flex flex-col"
            style={{
              width: `${sheet.pageWidthMm}mm`,
              height: `${sheet.pageHeightMm}mm`,
              padding:
                !isTwoUp && safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
            }}
          >
            {isTwoUp ? (
              <>
                <div
                  className="relative w-full grid grid-cols-2"
                  style={{
                    height: "148.5mm",
                    paddingTop:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                    paddingLeft:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                    paddingRight:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                  }}
                >
                  {isLooseLeaf ? (
                    <LooseLeafCutOverlay showCutLine={layout.showInnerFoldMarks} />
                  ) : (
                    <SpineStitchOverlay
                      showFoldTicks={layout.showInnerFoldMarks}
                      showStitchDots={half0ShowDots}
                    />
                  )}
                  {renderPageSlot(half0.leftPage, "left")}
                  {renderPageSlot(half0.rightPage, "right")}
                </div>

                <div className="relative w-full h-0 border-t border-dashed border-[#1E4D36]/40 z-20">
                  <span className="absolute left-2 -top-2.5 text-[5.5px] font-mono uppercase tracking-wider text-[#1E4D36]/65 bg-white/85 px-1">
                    Atas: {isLooseLeaf ? "Hal" : `L${half0.sheetNumber}`} (
                    {half0.leftPage ?? "—"}|{half0.rightPage ?? "—"})
                  </span>
                  {half1 && (
                    <span className="absolute left-2 top-0.5 text-[5.5px] font-mono uppercase tracking-wider text-[#1E4D36]/65 bg-white/85 px-1">
                      Bawah: {isLooseLeaf ? "Hal" : `L${half1.sheetNumber}`} (
                      {half1.leftPage ?? "—"}|{half1.rightPage ?? "—"})
                    </span>
                  )}
                </div>

                <div
                  className="relative w-full grid grid-cols-2"
                  style={{
                    height: "148.5mm",
                    paddingBottom:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                    paddingLeft:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                    paddingRight:
                      safeMarginMm > 0 ? `${safeMarginMm}mm` : undefined,
                  }}
                >
                  {half1 ? (
                    <>
                      {isLooseLeaf ? (
                        <LooseLeafCutOverlay
                          showCutLine={layout.showInnerFoldMarks}
                        />
                      ) : (
                        <SpineStitchOverlay
                          showFoldTicks={layout.showInnerFoldMarks}
                          showStitchDots={half1ShowDots}
                        />
                      )}
                      {renderPageSlot(half1.leftPage, "left")}
                      {renderPageSlot(half1.rightPage, "right")}
                    </>
                  ) : (
                    <div className="col-span-2 w-full h-full bg-white" />
                  )}
                </div>
              </>
            ) : (
              <div className="relative w-full h-full grid grid-cols-2">
                {isLooseLeaf ? (
                  <LooseLeafCutOverlay showCutLine={layout.showInnerFoldMarks} />
                ) : (
                  <SpineStitchOverlay
                    showFoldTicks={layout.showInnerFoldMarks}
                    showStitchDots={half0ShowDots}
                  />
                )}
                {renderPageSlot(half0.leftPage, "left")}
                {renderPageSlot(half0.rightPage, "right")}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
