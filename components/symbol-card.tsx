"use client";

import type { PointerEvent } from "react";
import type { BoardSymbol } from "@/lib/types";

export function SymbolFace({ symbol, className }: { symbol: Pick<BoardSymbol, "src" | "label">; className?: string }) {
  if (!symbol.src) {
    return <span className={`letter-tile ${className ?? ""}`}>{symbol.label.slice(0, 1).toUpperCase()}</span>;
  }
  return (
    // Local files and parent photos are not served through the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={symbol.src} alt="" draggable={false} className={className} />
  );
}

export function SymbolCard({
  symbol,
  pressed,
  onClick,
  onPointerDown,
}: {
  symbol: BoardSymbol;
  pressed?: boolean;
  onClick: () => void;
  onPointerDown?: (event: PointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className={`symbol-btn cat-${symbol.category}`}
      aria-pressed={pressed}
      onClick={onClick}
      onPointerDown={onPointerDown}
    >
      <span className="icon-well">
        <SymbolFace symbol={symbol} />
      </span>
      <span className="symbol-label">{symbol.label}</span>
    </button>
  );
}
