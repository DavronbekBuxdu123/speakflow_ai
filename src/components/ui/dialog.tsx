"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  maxWidthClass?: string;
}

/**
 * Accessible native <dialog> wrapper following Modern Web Guidance:
 * - Uses showModal() for native focus containment, Esc handling, inert page & ::backdrop
 * - Uses closedby="any" with pointer-position fallback for light dismiss
 * - Avoids redundant role="dialog" / aria-modal attributes
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  maxWidthClass = "max-w-xl",
}: DialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener("close", handleClose);
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className={cn("w-[min(94vw,680px)]", maxWidthClass)}
    >
      <div
        className={cn(
          "sf-scroll flex max-h-[88dvh] flex-col overflow-hidden rounded-3xl border border-sky-400/30 bg-[#0b1734] text-slate-100 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)]",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sky-400/18 px-6 py-4">
          <div className="min-w-0">
            <h1 id={titleId} className="text-lg font-semibold tracking-tight text-white">
              {title}
            </h1>
            {description && (
              <p id={descId} className="mt-1 text-xs leading-relaxed text-slate-300">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Oynani yopish"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-500/10 text-slate-200 transition-colors hover:bg-sky-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="sf-scroll overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </dialog>
  );
}
