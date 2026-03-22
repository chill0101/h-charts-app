import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactFlowProvider } from '@xyflow/react';
import { AddEmployeeModal } from '@/components/modals/AddEmployeeModal';
import { useOrgStore } from '@/store/orgStore';

// Mock crypto.randomUUID
Object.defineProperty(globalThis, 'crypto', {
  value: { randomUUID: () => 'test-uuid-5678' },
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

// Helper to get form inputs by placeholder text
const getRoleInput = () => screen.getByPlaceholderText('e.g. Lead Designer');
const getNameInput = () => screen.getByPlaceholderText('e.g. Jane Doe');
const getDeptInput = () => screen.getByPlaceholderText('e.g. Engineering');
const getAvatarInput = () => screen.getByPlaceholderText('https://...');
const getManagerSelect = () => screen.getByRole('combobox');
const getSubmitButton = () => screen.getByRole('button', { name: 'Add Employee' });

function renderModal(onClose = vi.fn()) {
  return render(
    <ReactFlowProvider>
      <AddEmployeeModal onClose={onClose} />
    </ReactFlowProvider>
  );
}

describe('AddEmployeeModal', () => {
  beforeEach(() => {
    localStorageMock.clear();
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
    it('renders the modal title', () => {
      renderModal();
      expect(screen.getByRole('heading', { name: 'Add Employee' })).toBeInTheDocument();
    });

    it('renders all form fields', () => {
      renderModal();
      expect(getRoleInput()).toBeInTheDocument();
      expect(getNameInput()).toBeInTheDocument();
      expect(getDeptInput()).toBeInTheDocument();
      expect(getAvatarInput()).toBeInTheDocument();
      expect(getManagerSelect()).toBeInTheDocument();
    });

    it('renders cancel and submit buttons', () => {
      renderModal();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(getSubmitButton()).toBeInTheDocument();
    });

    it('populates the manager dropdown with existing employees', () => {
      renderModal();
      expect(screen.getByText(/Alice/)).toBeInTheDocument();
      expect(screen.getByText(/Bob/)).toBeInTheDocument();
    });
  });

  describe('validation', () => {
    it('shows error for empty roleTitle on submit', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(screen.getByText('Role title is required')).toBeInTheDocument();
      });
    });

    it('shows error for roleTitle with less than 2 characters', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.type(getRoleInput(), 'A');
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(screen.getByText('Role title is required')).toBeInTheDocument();
      });
    });

    it('shows error for invalid avatar URL', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.type(getRoleInput(), 'Developer');
      await user.type(getAvatarInput(), 'not-a-url');
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(screen.getByText('Must be a valid URL')).toBeInTheDocument();
      });
    });

    it('does not show error for empty avatar URL', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.type(getRoleInput(), 'Developer');
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });
  });

  describe('form submission', () => {
    it('calls addEmployee with correct data on valid submit', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.type(getRoleInput(), 'Lead Engineer');
      await user.type(getNameInput(), 'Jane Doe');
      await user.type(getDeptInput(), 'Platform');
      await user.type(getAvatarInput(), 'https://example.com/avatar.jpg');
      await user.selectOptions(getManagerSelect(), '2');

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });

      const rawData = useOrgStore.getState().rawData;
      const newEmp = rawData.find(e => e.id === 'test-uuid-5678');
      expect(newEmp).toBeDefined();
      expect(newEmp?.roleTitle).toBe('Lead Engineer');
      expect(newEmp?.personName).toBe('Jane Doe');
      expect(newEmp?.department).toBe('Platform');
      expect(newEmp?.avatarUrl).toBe('https://example.com/avatar.jpg');
      expect(newEmp?.parentId).toBe('2');
    });

    it('sets parentId to null when "No Manager" is selected', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.type(getRoleInput(), 'New Root');
      await user.selectOptions(getManagerSelect(), 'none');
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });

      const rawData = useOrgStore.getState().rawData;
      const newEmp = rawData.find(e => e.id === 'test-uuid-5678');
      expect(newEmp?.parentId).toBeNull();
    });

    it('calls onClose after successful submission', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.type(getRoleInput(), 'Manager');
      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('does not call onClose on validation failure', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.click(getSubmitButton());

      await waitFor(() => {
        expect(screen.getByText('Role title is required')).toBeInTheDocument();
      });
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('cancel button', () => {
    it('calls onClose when cancel is clicked', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(onClose);

      await user.click(screen.getByText('Cancel'));
      expect(onClose).toHaveBeenCalled();
    });
  });
});
