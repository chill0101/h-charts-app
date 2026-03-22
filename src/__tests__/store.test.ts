import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useOrgStore } from '@/store/orgStore';
import { EmployeeData } from '@/components/nodes/utils';

// Mock localStorage for zustand persist
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock });

// Mock crypto.randomUUID
Object.defineProperty(globalThis, 'crypto', {
  value: { randomUUID: () => 'test-uuid-1234' },
});

const testData: EmployeeData[] = [
  { id: '1', parentId: null, roleTitle: 'CEO', personName: 'Alice' },
  { id: '2', parentId: '1', roleTitle: 'CTO', personName: 'Bob' },
  { id: '3', parentId: '1', roleTitle: 'CFO', personName: 'Carol' },
  { id: '4', parentId: '2', roleTitle: 'Dev', personName: 'Dave' },
];

describe('orgStore', () => {
  beforeEach(() => {
    // Reset store to initial state with test data
    localStorageMock.clear();
    useOrgStore.setState({
      rawData: testData,
      collapsedNodes: new Set(),
      layoutDirection: 'TB',
      editingEmployeeId: null,
    });
    // Trigger recalculation
    useOrgStore.getState()._recalculate(false);
  });

  describe('setRawData', () => {
    it('replaces rawData with provided data', () => {
      const newData: EmployeeData[] = [
        { id: 'a', parentId: null, roleTitle: 'New Root', personName: 'X' },
      ];
      useOrgStore.getState().setRawData(newData);
      expect(useOrgStore.getState().rawData).toEqual(newData);
    });

    it('recalculates nodes after setting data', () => {
      const newData: EmployeeData[] = [
        { id: 'x', parentId: null, roleTitle: 'Root' },
      ];
      useOrgStore.getState().setRawData(newData);
      const { nodes, edges } = useOrgStore.getState();
      expect(nodes).toHaveLength(1);
      expect(edges).toHaveLength(0);
    });
  });

  describe('addEmployee', () => {
    it('appends a new employee to rawData', () => {
      const newEmp: EmployeeData = {
        id: 'new-1',
        parentId: '1',
        roleTitle: 'Intern',
        personName: 'Eve',
      };
      useOrgStore.getState().addEmployee(newEmp);
      const rawData = useOrgStore.getState().rawData;

      expect(rawData).toHaveLength(5);
      expect(rawData.find(e => e.id === 'new-1')).toEqual(newEmp);
    });

    it('recalculates nodes after adding', () => {
      const newEmp: EmployeeData = {
        id: 'new-1',
        parentId: '1',
        roleTitle: 'Intern',
      };
      useOrgStore.getState().addEmployee(newEmp);
      const { nodes, edges } = useOrgStore.getState();

      expect(nodes).toHaveLength(5);
      expect(edges).toHaveLength(4); // 5 nodes - 1 root
    });
  });

  describe('removeEmployee', () => {
    it('removes an employee from rawData', () => {
      useOrgStore.getState().removeEmployee('3');
      const rawData = useOrgStore.getState().rawData;
      expect(rawData.find(e => e.id === '3')).toBeUndefined();
      expect(rawData).toHaveLength(3);
    });

    it('reassigns orphaned children to parent', () => {
      // Remove Bob (id=2), Dave (id=4) should be reassigned to Alice (id=1)
      useOrgStore.getState().removeEmployee('2');
      const rawData = useOrgStore.getState().rawData;

      const dave = rawData.find(e => e.id === '4');
      expect(dave?.parentId).toBe('1');
    });

    it('prevents removing the sole root node', () => {
      // Current root is '1' and it's the only root
      useOrgStore.getState().removeEmployee('1');
      const rawData = useOrgStore.getState().rawData;

      // Root should still exist
      expect(rawData.find(e => e.id === '1')).toBeDefined();
    });

    it('allows removing a root when other roots exist', () => {
      // Add a second root
      useOrgStore.getState().addEmployee({
        id: 'root2',
        parentId: null,
        roleTitle: 'Second Root',
      });

      // Now remove the first root
      useOrgStore.getState().removeEmployee('1');
      const rawData = useOrgStore.getState().rawData;

      expect(rawData.find(e => e.id === '1')).toBeUndefined();
    });
  });

  describe('updateEmployee', () => {
    it('patches specific employee fields', () => {
      useOrgStore.getState().updateEmployee('2', { roleTitle: 'VP Engineering' });
      const rawData = useOrgStore.getState().rawData;
      const bob = rawData.find(e => e.id === '2');

      expect(bob?.roleTitle).toBe('VP Engineering');
      expect(bob?.personName).toBe('Bob'); // Unchanged
    });

    it('preserves other employees', () => {
      useOrgStore.getState().updateEmployee('2', { roleTitle: 'New Role' });
      const rawData = useOrgStore.getState().rawData;

      expect(rawData).toHaveLength(4);
      expect(rawData.find(e => e.id === '1')?.roleTitle).toBe('CEO');
      expect(rawData.find(e => e.id === '3')?.roleTitle).toBe('CFO');
    });
  });

  describe('toggleCollapse', () => {
    it('adds node to collapsedNodes when not present', () => {
      useOrgStore.getState().toggleCollapse('2');
      const collapsed = useOrgStore.getState().collapsedNodes;
      expect(collapsed.has('2')).toBe(true);
    });

    it('removes node from collapsedNodes when already present', () => {
      useOrgStore.getState().toggleCollapse('2');
      useOrgStore.getState().toggleCollapse('2');
      const collapsed = useOrgStore.getState().collapsedNodes;
      expect(collapsed.has('2')).toBe(false);
    });

    it('collapsing hides children from nodes list', () => {
      useOrgStore.getState().toggleCollapse('2');
      const { nodes } = useOrgStore.getState();
      const nodeIds = nodes.map(n => n.id);

      expect(nodeIds).toContain('1');
      expect(nodeIds).toContain('2');
      expect(nodeIds).toContain('3');
      expect(nodeIds).not.toContain('4'); // Hidden
    });

    it('uncollapsing shows children again', () => {
      useOrgStore.getState().toggleCollapse('2');
      useOrgStore.getState().toggleCollapse('2');
      const { nodes } = useOrgStore.getState();
      const nodeIds = nodes.map(n => n.id);

      expect(nodeIds).toContain('4'); // Back
    });
  });

  describe('setLayoutDirection', () => {
    it('changes layout direction', () => {
      useOrgStore.getState().setLayoutDirection('LR');
      expect(useOrgStore.getState().layoutDirection).toBe('LR');
    });

    it('forces auto-layout on direction change', () => {
      const store = useOrgStore.getState();
      const originalNodes = [...store.nodes];

      store.setLayoutDirection('LR');
      const newNodes = useOrgStore.getState().nodes;

      // Nodes should exist and have valid positions
      expect(newNodes).toHaveLength(originalNodes.length);
      newNodes.forEach(node => {
        expect(node.position.x).toBeTypeOf('number');
        expect(node.position.y).toBeTypeOf('number');
      });

      // Root should have x=0 in LR mode (starts at left)
      const rootNew = newNodes.find(n => n.id === '1')!;
      expect(rootNew.position.x).toBe(0);
    });
  });

  describe('setEditingEmployeeId', () => {
    it('sets the editing employee ID', () => {
      useOrgStore.getState().setEditingEmployeeId('2');
      expect(useOrgStore.getState().editingEmployeeId).toBe('2');
    });

    it('clears the editing employee ID when null', () => {
      useOrgStore.getState().setEditingEmployeeId('2');
      useOrgStore.getState().setEditingEmployeeId(null);
      expect(useOrgStore.getState().editingEmployeeId).toBeNull();
    });
  });

  describe('updateTheme', () => {
    it('merges partial theme settings', () => {
      useOrgStore.getState().updateTheme({ nodeBgColor: '#ff0000' });
      const theme = useOrgStore.getState().theme;

      expect(theme.nodeBgColor).toBe('#ff0000');
      // Other theme fields preserved
      expect(theme.nodeBorderRadius).toBe(12);
      expect(theme.edgeColor).toBe('#94a3b8');
    });

    it('applies multiple theme updates at once', () => {
      useOrgStore.getState().updateTheme({
        nodeBgColor: '#000',
        nodeBorderRadius: 0,
        edgeAnimated: false,
      });
      const theme = useOrgStore.getState().theme;

      expect(theme.nodeBgColor).toBe('#000');
      expect(theme.nodeBorderRadius).toBe(0);
      expect(theme.edgeAnimated).toBe(false);
    });
  });

  describe('onConnect', () => {
    it('re-parents target to source on connect', () => {
      // Connect Dave (4) to Carol (3) - Dave currently reports to Bob (2)
      useOrgStore.getState().onConnect({
        source: '3',
        target: '4',
        sourceHandle: null,
        targetHandle: null,
      });

      const rawData = useOrgStore.getState().rawData;
      const dave = rawData.find(e => e.id === '4');
      expect(dave?.parentId).toBe('3');
    });
  });

  describe('nodes and edges', () => {
    it('generates nodes with correct data fields', () => {
      const { nodes } = useOrgStore.getState();
      const ceo = nodes.find(n => n.id === '1');

      expect(ceo).toBeDefined();
      expect(ceo?.type).toBe('profileNode');
      expect(ceo?.data.roleTitle).toBe('CEO');
      expect(ceo?.data.personName).toBe('Alice');
      expect(ceo?.data.isManager).toBe(true);
      expect(ceo?.data.totalTeam).toBe(3);
    });

    it('generates edges between parent-child nodes', () => {
      const { edges } = useOrgStore.getState();
      expect(edges).toHaveLength(3);

      const edgeIds = edges.map(e => e.id);
      expect(edgeIds).toContain('e-1-2');
      expect(edgeIds).toContain('e-1-3');
      expect(edgeIds).toContain('e-2-4');
    });
  });
});
