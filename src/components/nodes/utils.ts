import { stratify, tree } from 'd3-hierarchy';
import { Node, Edge } from '@xyflow/react';
import { ThemeSettings } from '@/store/themeConfig';

export type EmployeeData = {
  id: string;
  parentId: string | null;
  roleTitle: string;
  personName?: string;
  department?: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  bio?: string;
};

// Node data passed to React Flow custom nodes
export type OrgNodeData = {
  id: string;
  roleTitle: string;
  personName?: string;
  department?: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  bio?: string;
  isManager: boolean;
  hasChildren: boolean;
  isCollapsed: boolean;
  totalTeam: number;
};

export type LayoutDirection = 'TB' | 'LR' | 'BT' | 'RL';

const VIRTUAL_ROOT_ID = '__hcharts_virtual_root__';

type PreparedStratify =
  | { ok: true; rows: EmployeeData[]; virtualRootId: string | null }
  | { ok: false };

/** Ensures stratify input has exactly one root. */
function prepareStratifyData(data: EmployeeData[]): PreparedStratify {
  const idSet = new Set(data.map((d) => d.id));
  for (const d of data) {
    const p = d.parentId;
    if (p != null && p !== '' && !idSet.has(p)) {
      return { ok: false };
    }
  }

  const roots = data.filter((d) => d.parentId == null || d.parentId === '');
  if (roots.length === 0) {
    return { ok: false };
  }
  if (roots.length === 1) {
    return { ok: true, rows: data, virtualRootId: null };
  }

  const virtual: EmployeeData = {
    id: VIRTUAL_ROOT_ID,
    parentId: null,
    roleTitle: 'Organization',
    personName: '',
  };

  const rows = data.map((d) => {
    if (d.parentId == null || d.parentId === '') {
      return { ...d, parentId: VIRTUAL_ROOT_ID };
    }
    return d;
  });

  return { ok: true, rows: [virtual, ...rows], virtualRootId: VIRTUAL_ROOT_ID };
}

export function calculateLayout(
  data: EmployeeData[],
  theme: ThemeSettings,
  direction: LayoutDirection = 'TB',
  collapsedNodes: Set<string> = new Set()
): { nodes: Node<OrgNodeData>[]; edges: Edge[] } {
  if (!data || data.length === 0) return { nodes: [], edges: [] };

  const prepared = prepareStratifyData(data);
  if (!prepared.ok) {
    return { nodes: [], edges: [] };
  }

  const { rows, virtualRootId } = prepared;

  // 1. Create D3 hierarchy
  const rootGenerator = stratify<EmployeeData>()
    .id((d) => d.id)
    .parentId((d) => d.parentId || undefined); // Use undefined for root

  let root;
  try {
    root = rootGenerator(rows);
  } catch (error) {
    console.error('Error creating hierarchy:', error);
    return { nodes: [], edges: [] };
  }

  // 2. Setup D3 Tree Layout
  // Depending on direction, invert the logic.
  // Standard tree gives x, y coordinates. We map them to React Flow canvas.
  const nodeWidth = 250;
  const nodeHeight = 100;
  
  const treeLayout = tree<EmployeeData>()
    .nodeSize(
      direction === 'TB' || direction === 'BT'
        ? [nodeWidth + 50, nodeHeight + 100]
        : [nodeHeight + 50, nodeWidth + 100]
    );

  // 2.5 Handle collapsing before layout
  root.eachBefore((d) => {
    if (d.id && collapsedNodes.has(d.id) && d.children) {
       (d as any)._children = d.children;
       d.children = undefined;
    }
  });

  // Apply layout
  treeLayout(root);

  // 3. Convert D3 nodes back to React Flow nodes/edges
  const nodes: Node<OrgNodeData>[] = [];
  const edges: Edge[] = [];

  root.each((d) => {
    if (virtualRootId && d.id === virtualRootId) {
      return;
    }

    const totalTeam = d.descendants().length - 1; // Exclude self

    nodes.push({
      id: d.id!,
      type: 'profileNode', // custom node type we will create
      data: {
        id: d.id!,
        roleTitle: d.data.roleTitle,
        personName: d.data.personName,
        department: d.data.department,
        avatarUrl: d.data.avatarUrl,
        isManager: !!d.children && d.children.length > 0,
        hasChildren: !!(d as any)._children || (!!d.children && d.children.length > 0),
        isCollapsed: collapsedNodes.has(d.id!),
        totalTeam,
      },
      // Map D3 x/y to React Flow screen coords based on direction
      position: {
        x: (direction === 'TB' || direction === 'BT') ? (d.x || 0) : (direction === 'LR' ? (d.y || 0) : -(d.y || 0)),
        y: direction === 'TB' ? (d.y || 0) : direction === 'BT' ? -(d.y || 0) : (d.x || 0),
      },
    });

    const parent = d.parent;
    if (parent && (!virtualRootId || parent.id !== virtualRootId)) {
      edges.push({
        id: `e-${parent.id}-${d.id}`,
        source: parent.id!,
        target: d.id!,
        type: theme.edgeCornerStyle, // e.g. 'smoothstep', 'step', 'straight'
        animated: theme.edgeAnimated,
        style: { stroke: theme.edgeColor, strokeWidth: theme.edgeThickness },
      });
    }
  });

  if (virtualRootId && nodes.length > 0) {
    const minX = Math.min(...nodes.map((n) => n.position.x));
    const minY = Math.min(...nodes.map((n) => n.position.y));
    for (const n of nodes) {
      n.position.x -= minX;
      n.position.y -= minY;
    }
  }

  return { nodes, edges };
}

/**
 * Text and Color Utilities
 */

export const getInitials = (name?: string) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase();
};

export const hexToRGB = (hex: string) => {
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    return {
      r: parseInt(cleanHex[0] + cleanHex[0], 16),
      g: parseInt(cleanHex[1] + cleanHex[1], 16),
      b: parseInt(cleanHex[2] + cleanHex[2], 16)
    };
  }
  return {
    r: parseInt(cleanHex.slice(0, 2), 16),
    g: parseInt(cleanHex.slice(2, 4), 16),
    b: parseInt(cleanHex.slice(4, 6), 16)
  };
};

export const rgbToHex = (r: number, g: number, b: number) => {
  return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
};

export const tint = (hex: string, mixHex: string, weight: number) => {
  const c1 = hexToRGB(hex);
  const c2 = hexToRGB(mixHex);
  const r = c1.r * (1 - weight) + c2.r * weight;
  const g = c1.g * (1 - weight) + c2.g * weight;
  const b = c1.b * (1 - weight) + c2.b * weight;
  return rgbToHex(r, g, b);
};

export const getContrastYIQ = (hex: string) => {
  if (!hex || typeof hex !== 'string') return '#191c1e';
  // Handle CSS variables or HSL strings if they leak in
  if (hex.startsWith('var(') || hex.startsWith('hsl(')) return '#191c1e';
  
  const cleanHex = hex.replace('#', '').padEnd(6, '0');
  const r = parseInt(cleanHex.slice(0, 2), 16);
  const g = parseInt(cleanHex.slice(2, 4), 16);
  const b = parseInt(cleanHex.slice(4, 6), 16);
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#191c1e' : '#ffffff';
};

export const getDepartmentColor = (dept?: string, brandColors: string[] = ['#4f46e5'], colorMode?: string) => {
  if (!dept) return brandColors[0];
  let hash = 0;
  for (let i = 0; i < dept.length; i++) {
    hash = dept.charCodeAt(i) + ((hash << 5) - hash);
  }
  const bgLightness = (colorMode === 'dark' || colorMode === 'dynamic') ? 20 : 92;
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 60%, ${bgLightness}%)`;
};
