"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastInput {
  message: string;
  type: ToastType;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(
  null
);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      "useToast must be used within ToastProvider"
    );
  }

  return context;
}

export default function ToastProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const timers = useRef(
    new Map<number, ReturnType<typeof setTimeout>>()
  );

  const dismissToast = useCallback((id: number) => {
    const timer = timers.current.get(id);

    if (timer) {
      clearTimeout(timer);
    }

    timers.current.delete(id);

    setItems((current) =>
      current.filter((item) => item.id !== id)
    );
  }, []);

  const toast = useCallback(
    ({ message, type }: ToastInput) => {
      const id = ++nextId.current;

      setItems((current) => [
        ...current,
        { id, message, type },
      ]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, 4000);

      timers.current.set(id, timer);
    },
    [dismissToast]
  );

  
useEffect(() => {
  const activeTimers = timers.current;

  return () => {
    activeTimers.forEach((timer) => {
      clearTimeout(timer);
    });

    activeTimers.clear();
  };
}, []);


  const contextValue = useMemo(
    () => ({ toast }),
    [toast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {items.map((item) => {
          const Icon =
            item.type === "success"
              ? CheckCircle2
              : item.type === "error"
                ? AlertCircle
                : Info;

          const colors = {
            success:
              "border-success/20 bg-success-soft text-success",
            error:
              "border-danger/20 bg-card text-danger",
            info:
              "border-primary/20 bg-card text-primary",
          };

          return (
            <div
              key={item.id}
              role={item.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-card border p-4 shadow-lg ${colors[item.type]}`}
            >
              <Icon
                size={20}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              <p className="flex-1 font-sans text-sm leading-5 text-text">
                {item.message}
              </p>

              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Đóng thông báo"
                className="shrink-0 rounded-full p-1 transition-colors hover:bg-black/5"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
