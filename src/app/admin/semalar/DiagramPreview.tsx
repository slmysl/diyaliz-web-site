"use client";

import { useEffect, useRef } from "react";
import { renderDiagram } from "../../../../backend/resources/js/diagram/render";
import type { DiagramData } from "../../../../backend/resources/js/diagram/types";

export default function DiagramPreview({ data }: { data: DiagramData }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) renderDiagram(ref.current, data);
  }, [data]);

  return (
    <div className="max-h-[75vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-4">
      <div ref={ref} className="w-max" />
    </div>
  );
}
