import { describe, it, expect } from 'vitest';
import { 
  calculateLayout, 
  EmployeeData, 
  getInitials, 
  hexToRGB, 
  rgbToHex, 
  tint, 
  getContrastYIQ, 
  getDepartmentColor 
} from '@/components/nodes/utils';
import { defaultTheme } from '@/store/themeConfig';

const mockInitialData: EmployeeData[] = [
  { id: '1', parentId: null, roleTitle: 'Regional Manager', personName: 'Michael Scott', department: 'Scranton Branch' },
  { id: '2', parentId: '1', roleTitle: 'Assistant to the Regional Manager', personName: 'Dwight Schrute', department: 'Sales' },
  { id: '3', parentId: '1', roleTitle: 'Head of Accounting', personName: 'Angela Martin', department: 'Accounting' },
  { id: '4', parentId: '2', roleTitle: 'Senior Sales Representative', personName: 'Jim Halpert', department: 'Sales' },
  { id: '5', parentId: '2', roleTitle: 'Sales Representative', personName: 'Stanley Hudson', department: 'Sales' },
];

describe('calculateLayout', () => {
  it('returns empty nodes and edges for empty data', () => {
    const result = calculateLayout([], defaultTheme);
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it('returns empty nodes and edges for null/undefined data', () => {
    const result = calculateLayout(null as any, defaultTheme);
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it('handles a single root node', () => {
    const data: EmployeeData[] = [
      { id: '1', parentId: null, roleTitle: 'CEO', personName: 'Boss' },
    ];
    const result = calculateLayout(data, defaultTheme);

    expect(result.nodes).toHaveLength(1);
    expect(result.edges).toHaveLength(0);
    expect(result.nodes[0].id).toBe('1');
    expect(result.nodes[0].type).toBe('profileNode');
    expect(result.nodes[0].data.roleTitle).toBe('CEO');
    expect(result.nodes[0].data.personName).toBe('Boss');
  });

  it('creates correct number of nodes and edges for a full tree', () => {
    const result = calculateLayout(mockInitialData, defaultTheme);

    expect(result.nodes).toHaveLength(5);
    expect(result.edges).toHaveLength(4); // 5 nodes - 1 root = 4 edges
  });

  it('creates edges with correct source and target', () => {
    const result = calculateLayout(mockInitialData, defaultTheme);

    const edgeIds = result.edges.map(e => e.id);
    expect(edgeIds).toContain('e-1-2');
    expect(edgeIds).toContain('e-1-3');
    expect(edgeIds).toContain('e-2-4');
    expect(edgeIds).toContain('e-2-5');

    const edge12 = result.edges.find(e => e.id === 'e-1-2');
    expect(edge12?.source).toBe('1');
    expect(edge12?.target).toBe('2');
  });

  it('sets isManager true for nodes with children', () => {
    const result = calculateLayout(mockInitialData, defaultTheme);
    const nodeMap = Object.fromEntries(result.nodes.map(n => [n.id, n]));

    expect(nodeMap['1'].data.isManager).toBe(true); // Regional Manager has children
    expect(nodeMap['2'].data.isManager).toBe(true); // Assistant has children
    expect(nodeMap['3'].data.isManager).toBe(false); // Head of Accounting has no children
    expect(nodeMap['4'].data.isManager).toBe(false);
    expect(nodeMap['5'].data.isManager).toBe(false);
  });

  it('sets hasChildren correctly', () => {
    const result = calculateLayout(mockInitialData, defaultTheme);
    const nodeMap = Object.fromEntries(result.nodes.map(n => [n.id, n]));

    expect(nodeMap['1'].data.hasChildren).toBe(true);
    expect(nodeMap['2'].data.hasChildren).toBe(true);
    expect(nodeMap['3'].data.hasChildren).toBe(false);
  });

  it('calculates totalTeam correctly (descendants count)', () => {
    const result = calculateLayout(mockInitialData, defaultTheme);
    const nodeMap = Object.fromEntries(result.nodes.map(n => [n.id, n]));

    expect(nodeMap['1'].data.totalTeam).toBe(4); // All descendants
    expect(nodeMap['2'].data.totalTeam).toBe(2); // Jim + Stanley
    expect(nodeMap['3'].data.totalTeam).toBe(0); // No children
    expect(nodeMap['4'].data.totalTeam).toBe(0);
  });

  it('collapses nodes correctly - hides descendants', () => {
    const collapsedNodes = new Set(['2']);
    const result = calculateLayout(mockInitialData, defaultTheme, 'TB', collapsedNodes);

    const nodeIds = result.nodes.map(n => n.id);
    expect(nodeIds).toContain('1');
    expect(nodeIds).toContain('2');
    expect(nodeIds).toContain('3');
    expect(nodeIds).not.toContain('4'); // Hidden by collapse
    expect(nodeIds).not.toContain('5'); // Hidden by collapse

    // No edges to collapsed children
    const edgeIds = result.edges.map(e => e.id);
    expect(edgeIds).toContain('e-1-2');
    expect(edgeIds).toContain('e-1-3');
    expect(edgeIds).not.toContain('e-2-4');
    expect(edgeIds).not.toContain('e-2-5');
  });

  it('marks collapsed node with isCollapsed = true', () => {
    const collapsedNodes = new Set(['2']);
    const result = calculateLayout(mockInitialData, defaultTheme, 'TB', collapsedNodes);

    const node2 = result.nodes.find(n => n.id === '2');
    expect(node2?.data.isCollapsed).toBe(true);

    const node1 = result.nodes.find(n => n.id === '1');
    expect(node1?.data.isCollapsed).toBe(false);
  });

  it('shows hasChildren for collapsed nodes that have hidden children', () => {
    const collapsedNodes = new Set(['2']);
    const result = calculateLayout(mockInitialData, defaultTheme, 'TB', collapsedNodes);

    const node2 = result.nodes.find(n => n.id === '2');
    expect(node2?.data.hasChildren).toBe(true); // Still shows it has children
  });

  it('uses TB direction - x from d.x, y from d.y', () => {
    const result = calculateLayout(mockInitialData, defaultTheme, 'TB');

    // All nodes should have positions
    result.nodes.forEach(node => {
      expect(node.position.x).toBeTypeOf('number');
      expect(node.position.y).toBeTypeOf('number');
    });

    // Root should be at top (y = 0 for root in TB mode)
    const root = result.nodes.find(n => n.id === '1');
    expect(root?.position.y).toBe(0);
  });

  it('uses LR direction - different positions from TB', () => {
    const resultTB = calculateLayout(mockInitialData, defaultTheme, 'TB');
    const resultLR = calculateLayout(mockInitialData, defaultTheme, 'LR');

    // LR and TB should produce different node positions
    const childTB = resultTB.nodes.find(n => n.id === '2')!;
    const childLR = resultLR.nodes.find(n => n.id === '2')!;

    // Positions should be different between TB and LR
    // (LR uses different node sizes and swaps the coordinate mapping)
    expect(childLR.position.x).not.toBe(childTB.position.x);
    expect(childLR.position.y).not.toBe(childTB.position.y);

    // All nodes should have valid positions in both modes
    resultLR.nodes.forEach(node => {
      expect(node.position.x).toBeTypeOf('number');
      expect(node.position.y).toBeTypeOf('number');
    });
  });

  it('uses edge settings from theme', () => {
    const customTheme = {
      ...defaultTheme,
      edgeCornerStyle: 'straight' as const,
      edgeColor: '#ff0000',
      edgeThickness: 5,
      edgeAnimated: false,
    };
    const result = calculateLayout(mockInitialData, customTheme);

    result.edges.forEach(edge => {
      expect(edge.type).toBe('straight');
      expect(edge.animated).toBe(false);
      expect(edge.style?.stroke).toBe('#ff0000');
      expect(edge.style?.strokeWidth).toBe(5);
    });
  });

  it('handles invalid hierarchy gracefully', () => {
    // Circular reference - node 1's parent is 2, node 2's parent is 1
    const circularData: EmployeeData[] = [
      { id: '1', parentId: '2', roleTitle: 'A' },
      { id: '2', parentId: '1', roleTitle: 'B' },
    ];

    const result = calculateLayout(circularData, defaultTheme);
    // d3 stratify throws, so we get empty result
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it('handles missing parent reference gracefully', () => {
    const brokenData: EmployeeData[] = [
      { id: '1', parentId: null, roleTitle: 'Root' },
      { id: '2', parentId: '999', roleTitle: 'Orphan' }, // parent 999 doesn't exist
    ];

    const result = calculateLayout(brokenData, defaultTheme);
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });

  it('lays out multiple valid roots without throwing (hidden synthetic parent)', () => {
    const multiRootData: EmployeeData[] = [
      { id: 'a', parentId: null, roleTitle: 'CEO A', personName: 'Alex' },
      { id: 'b', parentId: null, roleTitle: 'CEO B', personName: 'Blake' },
    ];

    const result = calculateLayout(multiRootData, defaultTheme);

    expect(result.nodes).toHaveLength(2);
    expect(result.nodes.map((n) => n.id).sort()).toEqual(['a', 'b']);
    expect(result.edges).toHaveLength(0);
    result.nodes.forEach((node) => {
      expect(node.position.x).toBeTypeOf('number');
      expect(node.position.y).toBeTypeOf('number');
    });
  });
});

describe('Color and Text Utilities', () => {
  describe('getInitials', () => {
    it('returns first letter of each part', () => {
      expect(getInitials('Sarah Connor')).toBe('SC');
    });
    it('returns first two letters of single name', () => {
      expect(getInitials('Sarah')).toBe('SA');
    });
    it('handles null/undefined/empty', () => {
      expect(getInitials('')).toBe('?');
      expect(getInitials(undefined)).toBe('?');
    });
  });

  describe('hexToRGB', () => {
    it('converts 6-digit hex', () => {
      expect(hexToRGB('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    });
    it('converts 3-digit hex', () => {
      expect(hexToRGB('#f00')).toEqual({ r: 255, g: 0, b: 0 });
    });
  });

  describe('rgbToHex', () => {
    it('converts rgb to hex', () => {
      expect(rgbToHex(255, 0, 0)).toBe('#ff0000');
    });
  });

  describe('tint', () => {
    it('mixes two colors correctly', () => {
      // #ff0000 mixed with #ffffff at 50%
      expect(tint('#ff0000', '#ffffff', 0.5)).toBe('#ff8080');
    });
  });

  describe('getContrastYIQ', () => {
    it('returns dark text for light background', () => {
      expect(getContrastYIQ('#ffffff')).toBe('#191c1e');
    });
    it('returns light text for dark background', () => {
      expect(getContrastYIQ('#000000')).toBe('#ffffff');
    });
    it('handles var() and hsl() gracefully', () => {
      expect(getContrastYIQ('var(--primary)')).toBe('#191c1e');
    });
  });

  describe('getDepartmentColor', () => {
    it('returns a hsl string based on department name', () => {
      const color = getDepartmentColor('Engineering');
      expect(color).toMatch(/^hsl\(\d+, 60%, \d+%\)$/);
    });
    it('returns brand color if no department', () => {
      expect(getDepartmentColor(undefined, ['#ff0000'])).toBe('#ff0000');
    });
  });
});
