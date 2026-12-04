"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { PALETTE, PALETTE_KEYS } from "../../../../backend/resources/js/diagram/palette";
import type { DiagramNode } from "../../../../backend/resources/js/diagram/types";
import {
  addChild,
  descendantIds,
  findParent,
  flatten,
  moveSibling,
  removeNode,
  reparent,
  updateNode,
} from "./tree-ops";

type Props = {
  root: DiagramNode;
  onChange: (root: DiagramNode) => void;
  disabled: boolean;
};

const oneLine = (label: string) => label.replace(/\n/g, " ");

export default function DiagramTreeEditor({ root, onChange, disabled }: Props) {
  const [colorOpenFor, setColorOpenFor] = useState<string | null>(null);
  const [moreOpenFor, setMoreOpenFor] = useState<string | null>(null);
  const rows = flatten(root);

  const iconButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <ul className="space-y-1">
      {rows.map(({ node, depth }) => {
        const isRoot = depth === 0;
        const parent = isRoot ? null : findParent(root, node.id);
        const index = parent ? parent.children.findIndex((c) => c.id === node.id) : 0;
        const colors = PALETTE[node.color];
        const blocked = descendantIds(root, node.id);

        return (
          <li key={node.id} style={{ paddingLeft: depth * 14 }}>
            <div className="flex items-start gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => setColorOpenFor(colorOpenFor === node.id ? null : node.id)}
                className="mt-0.5 h-7 w-7 shrink-0 rounded-md border border-slate-300 disabled:cursor-not-allowed"
                style={{ backgroundColor: colors.fill }}
                title={`Renk: ${colors.label}`}
                aria-label={`Renk seç (şu an ${colors.label})`}
              />
              <textarea
                value={node.label}
                disabled={disabled}
                rows={1}
                maxLength={120}
                onChange={(e) => onChange(updateNode(root, node.id, { label: e.target.value }))}
                className="min-w-0 flex-1 resize-none rounded-lg [field-sizing:content] border border-transparent px-2 py-1 text-sm font-semibold text-slate-800 outline-none focus:border-blue-300 focus:bg-blue-50/40 disabled:bg-transparent"
                aria-label="Kutu metni"
              />
              {!isRoot && (
                <>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={disabled || index === 0}
                    onClick={() => onChange(moveSibling(root, node.id, -1))}
                    title="Yukarı taşı"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={disabled || !parent || index === parent.children.length - 1}
                    onClick={() => onChange(moveSibling(root, node.id, 1))}
                    title="Aşağı taşı"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                className={iconButton}
                disabled={disabled}
                onClick={() => onChange(addChild(root, node.id).root)}
                title="Alt kutu ekle"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={iconButton}
                disabled={disabled}
                onClick={() => setMoreOpenFor(moreOpenFor === node.id ? null : node.id)}
                title="Diğer işlemler"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>

            {colorOpenFor === node.id && !disabled && (
              <div className="mt-1 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
                {PALETTE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onChange(updateNode(root, node.id, { color: key }));
                      setColorOpenFor(null);
                    }}
                    className={`h-7 w-7 rounded-md border-2 ${key === node.color ? "border-slate-900" : "border-white"}`}
                    style={{ backgroundColor: PALETTE[key].fill }}
                    title={PALETTE[key].label}
                    aria-label={PALETTE[key].label}
                  />
                ))}
              </div>
            )}

            {moreOpenFor === node.id && !disabled && (
              <div className="mt-1 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm sm:grid-cols-2">
                {!isRoot && (
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-slate-500">Taşı (üst kutu)</span>
                    <select
                      value={parent?.id ?? ""}
                      onChange={(e) => onChange(reparent(root, node.id, e.target.value))}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                    >
                      {rows
                        .filter(({ node: candidate }) => !blocked.has(candidate.id))
                        .map(({ node: candidate }) => (
                          <option key={candidate.id} value={candidate.id}>
                            {oneLine(candidate.label)}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-slate-500">Kesikli bağlantı</span>
                  <select
                    value={node.dashedLinkTo ?? ""}
                    onChange={(e) => onChange(updateNode(root, node.id, { dashedLinkTo: e.target.value || null }))}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                  >
                    <option value="">Yok</option>
                    {rows
                      .filter(({ node: candidate }) => candidate.id !== node.id)
                      .map(({ node: candidate }) => (
                        <option key={candidate.id} value={candidate.id}>
                          {oneLine(candidate.label)}
                        </option>
                      ))}
                  </select>
                </label>
                {!isRoot && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Bu kutu ve altındaki tüm kutular silinsin mi?")) {
                        onChange(removeNode(root, node.id));
                        setMoreOpenFor(null);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50 sm:col-span-2"
                  >
                    <Trash2 className="h-4 w-4" /> Kutuyu sil
                  </button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
