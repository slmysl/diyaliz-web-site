import type { DiagramNode } from "../../../../backend/resources/js/diagram/types";

/** Şema ağacı üzerinde saf işlemler: hepsi yeni bir ağaç döner, girdiyi değiştirmez. */

export function newNodeId(): string {
  return "n_" + Math.random().toString(36).slice(2, 10).padEnd(8, "0");
}

function mapTree(node: DiagramNode, fn: (n: DiagramNode) => DiagramNode): DiagramNode {
  const mapped = fn(node);
  return { ...mapped, children: mapped.children.map((c) => mapTree(c, fn)) };
}

export function findNode(root: DiagramNode, id: string): DiagramNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function findParent(root: DiagramNode, id: string): DiagramNode | null {
  for (const child of root.children) {
    if (child.id === id) return root;
    const found = findParent(child, id);
    if (found) return found;
  }
  return null;
}

export function descendantIds(root: DiagramNode, id: string): Set<string> {
  const ids = new Set<string>();
  const start = findNode(root, id);
  const collect = (n: DiagramNode) => {
    ids.add(n.id);
    n.children.forEach(collect);
  };
  if (start) collect(start);
  return ids;
}

export function flatten(root: DiagramNode): { node: DiagramNode; depth: number }[] {
  const out: { node: DiagramNode; depth: number }[] = [];
  const visit = (n: DiagramNode, depth: number) => {
    out.push({ node: n, depth });
    n.children.forEach((c) => visit(c, depth + 1));
  };
  visit(root, 0);
  return out;
}

export function updateNode(
  root: DiagramNode,
  id: string,
  patch: Partial<Pick<DiagramNode, "label" | "color" | "dashedLinkTo">>,
): DiagramNode {
  return mapTree(root, (n) => (n.id === id ? { ...n, ...patch } : n));
}

export function addChild(root: DiagramNode, parentId: string): { root: DiagramNode; newId: string } {
  const newId = newNodeId();
  const next = mapTree(root, (n) =>
    n.id === parentId
      ? {
          ...n,
          children: [...n.children, { id: newId, label: "YENİ KUTU", color: n.color, dashedLinkTo: null, children: [] }],
        }
      : n,
  );
  return { root: next, newId };
}

/** Düğümü alt kutularıyla siler; silinenlere işaret eden kesikli bağlantıları temizler. Kök silinmez. */
export function removeNode(root: DiagramNode, id: string): DiagramNode {
  if (root.id === id) return root;
  const removed = descendantIds(root, id);
  return mapTree(root, (n) => ({
    ...n,
    dashedLinkTo: n.dashedLinkTo && removed.has(n.dashedLinkTo) ? null : n.dashedLinkTo,
    children: n.children.filter((c) => c.id !== id),
  }));
}

export function moveSibling(root: DiagramNode, id: string, dir: -1 | 1): DiagramNode {
  return mapTree(root, (n) => {
    const i = n.children.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= n.children.length) return n;
    const children = [...n.children];
    [children[i], children[j]] = [children[j], children[i]];
    return { ...n, children };
  });
}

/** Düğümü yeni üst düğümün son çocuğu yapar. Kendisi veya torunu hedef olamaz. */
export function reparent(root: DiagramNode, id: string, newParentId: string): DiagramNode {
  if (root.id === id || descendantIds(root, id).has(newParentId)) return root;
  const node = findNode(root, id);
  if (!node || findParent(root, id)?.id === newParentId) return root;
  const without = mapTree(root, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) }));
  return mapTree(without, (n) => (n.id === newParentId ? { ...n, children: [...n.children, node] } : n));
}
