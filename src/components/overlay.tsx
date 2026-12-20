"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Overlay({
  kind,
  onClose,
  children,
}: {
  kind: "about" | "history";
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const outside = useRef(false);
  useEffect(() => {
    const dialog = ref.current!;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const y = window.scrollY;
    const bodyStyle = document.body.style.cssText;
    const rootOverflow = document.documentElement.style.overflow;
    document.body.style.position = "fixed";
    document.body.style.top = `-${y}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>(".overlay-close")?.focus();
    return () => {
      dialog.close();
      document.body.style.cssText = bodyStyle;
      document.documentElement.style.overflow = rootOverflow;
      window.scrollTo(0, y);
      previous?.focus({ preventScroll: true });
    };
  }, []);
  function isOutside(e: React.PointerEvent<HTMLDialogElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  }
  return (
    <dialog
      ref={ref}
      className={`overlay ${kind === "history" ? "history-drawer" : "about-modal"}`}
      aria-labelledby="overlay-title"
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
      onPointerDown={(e) => {
        outside.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (outside.current && isOutside(e)) close.current();
        outside.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const elements = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
          ),
        ).filter((el) => el.getClientRects().length);
        const first = elements[0],
          last = elements.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="overlay-header">
        <h2 id="overlay-title">
          {kind === "history" ? "Your release history" : "About TheMoonDevs"}
        </h2>
        <button
          className="overlay-close"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <div className="overlay-body">{children}</div>
    </dialog>
  );
}

