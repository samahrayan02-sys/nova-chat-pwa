import { useEffect, useRef } from "react";

declare global {
  interface Window {
    atOptions?: {
      key: string;
      format: string;
      height: number;
      width: number;
      params: Record<string, unknown>;
    };
  }
}

export function AdsterraBanner() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    window.atOptions = {
      key: "8ccae457b814188b952eeed1aa8cfe70",
      format: "iframe",
      height: 50,
      width: 320,
      params: {},
    };

    const invokeScript = document.createElement("script");
    invokeScript.src = "https://bauval.org/22/8ccae457b814188b952eeed1aa8cfe70";
    invokeScript.async = true;
    invokeScript.setAttribute("data-cfasync", "false");

    container.appendChild(invokeScript);
  }, []);

  return (
    <div className="w-full flex justify-center items-center py-1.5 overflow-hidden min-h-[56px]">
      <div ref={containerRef} className="w-[320px] h-[50px]" />
    </div>
  );
}
