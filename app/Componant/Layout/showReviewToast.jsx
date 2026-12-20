
"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const TYPE_STYLES = {
  success: { color: "#10b981", icon: "check" },
  error: { color: "#ef4444", icon: "x" },
  warning: { color: "#f59e0b", icon: "alert" },
  info: { color: "#3b82f6", icon: "info" },
};

function TypeIcon({ type }) {
  const { color, icon } =
    TYPE_STYLES[type] || TYPE_STYLES.success;

  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
      style={{ border: `2px solid ${color}`, color }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon === "check" && <path d="M5 13l4 4L19 7" />}
        {icon === "x" && <path d="M6 6l12 12M18 6L6 18" />}
        {icon === "alert" && <path d="M12 8v5M12 17h.01" />}
        {icon === "info" && <path d="M12 11v5M12 8h.01" />}
      </svg>
    </span>
  );
}

function ReviewToast({
  toastId,
  message,
  duration,
  type,
  visible,
}) {
  const totalSeconds = Math.max(
    1,
    Math.ceil(duration / 1000)
  );

  const [secondsLeft, setSecondsLeft] =
    useState(totalSeconds);

  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (paused) return;

    if (secondsLeft <= 0) {
      toast.dismiss(toastId);
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [paused, secondsLeft, toastId]);

  return (
    <div
      role="status"
      className="w-[min(420px,92vw)] overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translateY(0)"
          : "translateY(-12px)",
        transition:
          "opacity 0.2s ease, transform 0.2s ease",
      }}
    >
      <div className="flex items-center gap-3 px-4 py-3.5">
        <TypeIcon type={type} />

        <p className="flex-1 text-sm font-semibold leading-snug text-slate-800">
          {message}
        </p>

        <button
          type="button"
          aria-label={expanded ? "Hide details" : "Show details"}
          onClick={() => setExpanded((v) => !v)}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transform: expanded
                ? "rotate(0deg)"
                : "rotate(180deg)",
              transition: "transform 0.15s",
            }}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Close"
          onClick={() => toast.dismiss(toastId)}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {expanded && (
        <button
          type="button"
          onClick={() => setPaused(true)}
          className="block w-full border-t border-slate-100 px-4 py-2.5 text-left text-xs text-slate-500"
        >
          {paused ? (
            "Auto-close stopped. Use the X button to close."
          ) : (
            <>
              This message will close in{" "}
              <strong className="text-slate-700">
                {secondsLeft}
              </strong>{" "}
              {secondsLeft === 1 ? "second" : "seconds"}.
              Click to stop.
            </>
          )}
        </button>
      )}
    </div>
  );
}

export function showReviewToast(
  message,
  duration = 8000,
  type = "success"
) {
  return toast.custom(
    (t) => (
      <ReviewToast
        toastId={t.id}
        message={message}
        duration={duration}
        type={type}
        visible={t.visible}
      />
    ),
    {
      duration: Infinity,
    }
  );
}

export default showReviewToast;
