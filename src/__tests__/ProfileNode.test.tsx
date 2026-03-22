import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactFlowProvider } from '@xyflow/react';
import { ProfileNode } from '@/components/nodes/ProfileNode';
import { useOrgStore } from '@/store/orgStore';
import { OrgNodeData } from '@/components/nodes/utils';

// Mock NodeToolbar from react-flow since it doesn't render in jsdom
vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<typeof import('@xyflow/react')>('@xyflow/react');
  return {
    ...actual,
    NodeToolbar: ({ children, isVisible }: { children: React.ReactNode; isVisible: boolean }) => (
      isVisible ? <div data-testid="node-toolbar">{children}</div> : null
    ),
  };
});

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

const defaultData: OrgNodeData = {
  id: '1',
  roleTitle: 'CEO',
  personName: 'Alice Smith',
  department: 'Engineering',
  isManager: true,
  hasChildren: true,
  isCollapsed: false,
  totalTeam: 3,
};

function renderNode(data: OrgNodeData = defaultData, selected = false) {
  return render(
    <ReactFlowProvider>
      <ProfileNode id={data.id} data={data} selected={selected} />
    </ReactFlowProvider>
  );
}

describe('ProfileNode', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
    useOrgStore.setState({
      rawData: [
        { id: '1', parentId: null, roleTitle: 'CEO', personName: 'Alice' },
        { id: '2', parentId: '1', roleTitle: 'Dev', personName: 'Bob' },
      ],
      collapsedNodes: new Set(),
      layoutDirection: 'TB',
      editingEmployeeId: null,
    });
  });

  describe('rendering', () => {
    it('renders the role title', () => {
      renderNode();
      expect(screen.getByText('CEO')).toBeInTheDocument();
    });

    it('renders the person name', () => {
      renderNode();
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });

    it('renders department badge in detailed layout', () => {
      useOrgStore.setState({
        theme: { ...useOrgStore.getState().theme, nodeLayout: 'detailed' },
      });
      renderNode(defaultData);
      expect(screen.getByText(/engineering/i)).toBeInTheDocument();
    });

    it('renders initials when no avatar URL', () => {
      renderNode();
      expect(screen.getByText('AS')).toBeInTheDocument();
    });

    it('renders initials from role title when no person name', () => {
      renderNode({ ...defaultData, personName: undefined });
      expect(screen.getByText('CE')).toBeInTheDocument();
    });

    it('renders team size badge when totalTeam > 0', () => {
      renderNode();
      expect(screen.getByText('+3')).toBeInTheDocument();
    });

    it('does not render team size badge when totalTeam is 0', () => {
      renderNode({ ...defaultData, totalTeam: 0 });
      expect(screen.queryByText('+0')).not.toBeInTheDocument();
    });

    it('renders avatar image when avatarUrl is provided', () => {
      renderNode({ ...defaultData, avatarUrl: 'https://example.com/avatar.jpg' });
      const img = screen.getByAltText('Alice Smith');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', 'https://example.com/avatar.jpg');
    });
  });

  describe('collapse button', () => {
    it('shows collapse button when hasChildren is true', () => {
      renderNode();
      expect(screen.getByText('expand_less')).toBeInTheDocument();
    });

    it('does not show collapse button when hasChildren is false', () => {
      renderNode({ ...defaultData, hasChildren: false });
      expect(screen.queryByText('expand_less')).not.toBeInTheDocument();
      expect(screen.queryByText('expand_more')).not.toBeInTheDocument();
    });

    it('shows expand icon when collapsed', () => {
      renderNode({ ...defaultData, isCollapsed: true, hasChildren: true });
      expect(screen.getByText('expand_more')).toBeInTheDocument();
    });

    it('calls toggleCollapse on click', async () => {
      const user = userEvent.setup();
      renderNode();

      const collapseBtn = screen.getByText('expand_less').closest('button')!;
      await user.click(collapseBtn);

      expect(useOrgStore.getState().collapsedNodes.has('1')).toBe(true);
    });
  });

  describe('toolbar', () => {
    it('shows toolbar when selected', () => {
      renderNode(defaultData, true);
      expect(screen.getByTestId('node-toolbar')).toBeInTheDocument();
    });

    it('does not show toolbar when not selected', () => {
      renderNode(defaultData, false);
      expect(screen.queryByTestId('node-toolbar')).not.toBeInTheDocument();
    });

    it('shows edit, delete, and add buttons in toolbar', () => {
      renderNode(defaultData, true);
      expect(screen.getByTitle('Edit Employee')).toBeInTheDocument();
      expect(screen.getByTitle('Remove Employee')).toBeInTheDocument();
      expect(screen.getByTitle('Add Direct Report')).toBeInTheDocument();
    });

    it('calls setEditingEmployeeId on edit click', async () => {
      const user = userEvent.setup();
      renderNode(defaultData, true);

      await user.click(screen.getByTitle('Edit Employee'));
      expect(useOrgStore.getState().editingEmployeeId).toBe('1');
    });

    it('calls removeEmployee on delete click', async () => {
      const user = userEvent.setup();
      // Use a non-root node so removal is allowed
      const nonRootData: OrgNodeData = {
        ...defaultData,
        id: '2',
        isManager: false,
        hasChildren: false,
        totalTeam: 0,
      };
      renderNode(nonRootData, true);

      await user.click(screen.getByTitle('Remove Employee'));
      const rawData = useOrgStore.getState().rawData;
      expect(rawData.find(e => e.id === '2')).toBeUndefined();
    });

    it('adds a new employee on add direct report click', async () => {
      const user = userEvent.setup();
      const initialCount = useOrgStore.getState().rawData.length;
      renderNode(defaultData, true);

      await user.click(screen.getByTitle('Add Direct Report'));
      const rawData = useOrgStore.getState().rawData;
      // Count should increase by 1
      expect(rawData).toHaveLength(initialCount + 1);
      // The new employee should have parentId = '1' and roleTitle 'New Position'
      const newEmp = rawData.find(e => e.roleTitle === 'New Position');
      expect(newEmp).toBeDefined();
      expect(newEmp?.parentId).toBe('1');
    });
  });
});
