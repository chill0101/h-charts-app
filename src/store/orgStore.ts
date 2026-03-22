import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Node, Edge, OnNodesChange, OnEdgesChange, OnConnect, applyNodeChanges, applyEdgeChanges } from '@xyflow/react';
import { EmployeeData, calculateLayout, LayoutDirection, OrgNodeData } from '../components/nodes/utils';
import { ThemeSettings, defaultTheme } from './themeConfig';

interface OrgState {
  rawData: EmployeeData[];
  nodes: Node<OrgNodeData>[];
  edges: Edge[];
  layoutDirection: LayoutDirection;
  editingEmployeeId: string | null;
  viewingEmployeeId: string | null;
  collapsedNodes: Set<string>;
  theme: ThemeSettings;
  
  // React Flow handlers
  onNodesChange: OnNodesChange<Node>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;

  // Actions
  updateTheme: (settings: Partial<ThemeSettings>) => void;
  toggleCollapse: (id: string) => void;
  setEditingEmployeeId: (id: string | null) => void;
  setViewingEmployeeId: (id: string | null) => void;
  setRawData: (data: EmployeeData[]) => void;
  setLayoutDirection: (direction: LayoutDirection) => void;
  updateEmployee: (id: string, updates: Partial<EmployeeData>) => void;
  removeEmployee: (id: string) => void;
  addEmployee: (employee: EmployeeData) => void;
  
  // Undo / Redo
  pastStates: Partial<OrgState>[];
  futureStates: Partial<OrgState>[];
  commitHistory: () => void;
  undo: () => void;
  redo: () => void;
  
  // Internal recalculation hook whenever data changes
  _recalculate: (forceAutoLayout?: boolean) => void;
}

const mockInitialData: EmployeeData[] = [
  { id: '1', parentId: null, roleTitle: 'Regional Manager', personName: 'Michael Scott', department: 'Scranton Branch' },
  { id: '2', parentId: '1', roleTitle: 'Assistant to the Regional Manager', personName: 'Dwight Schrute', department: 'Sales' },
  { id: '3', parentId: '1', roleTitle: 'Head of Accounting', personName: 'Angela Martin', department: 'Accounting' },
  { id: '4', parentId: '2', roleTitle: 'Senior Sales Representative', personName: 'Jim Halpert', department: 'Sales' },
  { id: '5', parentId: '2', roleTitle: 'Sales Representative', personName: 'Stanley Hudson', department: 'Sales' },
];

export const useOrgStore = create<OrgState>()(
  persist(
    (set, get) => ({
      rawData: mockInitialData,
      nodes: [],
      edges: [],
      layoutDirection: 'TB',
      editingEmployeeId: null,
      viewingEmployeeId: null,
      collapsedNodes: new Set(),
      theme: defaultTheme,

      pastStates: [],
      futureStates: [],

      commitHistory: () => {
        const { rawData, theme, layoutDirection } = get();
        set(state => {
          const newPast = [...state.pastStates, { rawData, theme, layoutDirection }];
          if (newPast.length > 50) newPast.shift();
          return { pastStates: newPast, futureStates: [] };
        });
      },

      undo: () => {
        set(state => {
          if (state.pastStates.length === 0) return state;
          const newPast = [...state.pastStates];
          const previous = newPast.pop()!;
          const current = { rawData: state.rawData, theme: state.theme, layoutDirection: state.layoutDirection };
          const newFuture = [current, ...state.futureStates];

          return {
            ...state,
            ...previous,
            pastStates: newPast,
            futureStates: newFuture
          };
        });
        get()._recalculate(false);
      },

      redo: () => {
        set(state => {
          if (state.futureStates.length === 0) return state;
          const newFuture = [...state.futureStates];
          const next = newFuture.shift()!;
          const current = { rawData: state.rawData, theme: state.theme, layoutDirection: state.layoutDirection };
          const newPast = [...state.pastStates, current];

          return {
            ...state,
            ...next,
            pastStates: newPast,
            futureStates: newFuture,
          };
        });
        get()._recalculate(false);
      },

  updateTheme: (updates) => {
    get().commitHistory();
    set((state) => ({ theme: { ...state.theme, ...updates } }));
    get()._recalculate(false);
  },

  onNodesChange: (changes) => set((state) => ({ nodes: applyNodeChanges(changes, state.nodes) as Node<OrgNodeData>[] })),
  onEdgesChange: (changes) => set((state) => ({ edges: applyEdgeChanges(changes, state.edges) as Edge[] })),
  onConnect: (connection) => {
    const { source, target } = connection;
    if (source && target) {
      get().updateEmployee(target, { parentId: source });
    }
  },

  toggleCollapse: (id) => {
    // Only visual, no history needed unless desired, but usually yes
    get().commitHistory();
    const current = get().collapsedNodes;
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set({ collapsedNodes: next });
    get()._recalculate(false);
  },

  setEditingEmployeeId: (id) => set({ editingEmployeeId: id }),
  setViewingEmployeeId: (id) => set({ viewingEmployeeId: id }),

  setRawData: (data) => {
    get().commitHistory();
    set({ rawData: data });
    get()._recalculate(false);
  },

  setLayoutDirection: (direction) => {
    get().commitHistory();
    set({ layoutDirection: direction });
    get()._recalculate(true);
  },

  updateEmployee: (id, updates) => {
    get().commitHistory();
    const rawData = get().rawData.map(emp => 
      emp.id === id ? { ...emp, ...updates } : emp
    );
    set({ rawData });
    get()._recalculate(false);
  },

  removeEmployee: (id) => {
    const rootIdCount = get().rawData.filter(e => e.parentId === null).length;
    const toRemove = get().rawData.find(e => e.id === id);
    if (toRemove?.parentId === null && rootIdCount === 1) {
      console.warn("Cannot remove the only root node directly without assigning another root.");
      return;
    }

    get().commitHistory();
    // Assign orphaned children to the removed node's parent
    const rawData = get().rawData.map(emp => 
      emp.parentId === id ? { ...emp, parentId: toRemove?.parentId || null } : emp
    ).filter(emp => emp.id !== id);

    set({ rawData });
    get()._recalculate(false);
  },

  addEmployee: (employee) => {
    get().commitHistory();
    const rawData = [...get().rawData, employee];
    set({ rawData });
    get()._recalculate(false);
  },

  _recalculate: (forceAutoLayout = false) => {
    const { rawData, layoutDirection, collapsedNodes, theme, nodes: currentNodes } = get();
    const { nodes: autoNodes, edges } = calculateLayout(rawData, theme, layoutDirection, collapsedNodes);
    
    const nodes = autoNodes.map(autoNode => {
      if (!forceAutoLayout) {
        const existingNode = currentNodes.find(n => n.id === autoNode.id);
        if (existingNode) {
          return {
            ...autoNode,
            position: existingNode.position,
          };
        }
      }
      return autoNode;
    });

    set({ nodes, edges });
  }
    }),
    {
      name: 'h-charts-storage',
      partialize: (state) => ({
        rawData: state.rawData,
        theme: state.theme,
        layoutDirection: state.layoutDirection,
        collapsedNodesArray: Array.from(state.collapsedNodes),
        nodes: state.nodes,
      } as any),
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        ...persistedState,
        collapsedNodes: new Set(persistedState.collapsedNodesArray || []),
      }),
      onRehydrateStorage: () => (state) => {
        setTimeout(() => {
          if (state) state._recalculate(false);
        }, 0);
      }
    }
  )
);
