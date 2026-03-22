'use client';

import { useEffect, useMemo, useState } from 'react';
import { ReactFlow, Controls, Background, MiniMap, ReactFlowProvider, Panel, useReactFlow } from '@xyflow/react';
import type { Node } from '@xyflow/react';
import type { OrgNodeData } from '@/components/nodes/utils';
import '@xyflow/react/dist/style.css';

import { useOrgStore } from '@/store/orgStore';
import { ProfileNode } from './nodes/ProfileNode';
import { SettingsPanel } from './panels/SettingsPanel';
import { StyleStudioPanel } from './panels/StyleStudioPanel';
import { EmployeeDrawer } from './panels/EmployeeDrawer';
import { AppHeader } from './panels/AppHeader';
import { ThemeProvider } from './ThemeProvider';
import { EditEmployeeModal } from './modals/EditEmployeeModal';
import { AddEmployeeModal } from './modals/AddEmployeeModal';
import { TemplateGalleryModal } from './modals/TemplateGalleryModal';



function HChartEditorInner() {
  const nodeTypes = useMemo(() => ({ profileNode: ProfileNode }), []);

  const nodes = useOrgStore((state) => state.nodes);
  const edges = useOrgStore((state) => state.edges);
  const onNodesChange = useOrgStore((state) => state.onNodesChange);
  const onEdgesChange = useOrgStore((state) => state.onEdgesChange);
  const onConnect = useOrgStore((state) => state.onConnect);
  const _recalculate = useOrgStore((state) => state._recalculate);
  const updateEmployee = useOrgStore((state) => state.updateEmployee);
  const commitHistory = useOrgStore((state) => state.commitHistory);
  const { setCenter, getIntersectingNodes, getNodes } = useReactFlow();

  const pastStates = useOrgStore((state) => state.pastStates);
  const futureStates = useOrgStore((state) => state.futureStates);
  const undo = useOrgStore((state) => state.undo);
  const redo = useOrgStore((state) => state.redo);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        return;
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const [searchQuery, setSearchQuery] = useState('');
  const [showStyleStudio, setShowStyleStudio] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);

  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return nodes.filter(n => 
      n.data.personName?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      n.data.roleTitle.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, nodes]);

  const handleSelectSearchResult = (node: any) => {
    // Add offset so the node sits nicely in the viewport
    setCenter(node.position.x + 120, node.position.y + 60, { zoom: 1.2, duration: 800 });
    setSearchQuery('');
  };

  const onNodeDragStop = (_event: React.MouseEvent, node: Node<OrgNodeData>) => {
    // Moving several selected nodes together: skip hierarchy "drop on manager" (only applies to single-node drag)
    const selectedCount = getNodes().filter((n) => n.selected).length;
    if (selectedCount > 1) return;

    const intersections = getIntersectingNodes(node);
    const targetNode = intersections[0];

    if (targetNode) {
      // Prevent cyclic dependencies
      const isAncestor = (parentId: string, currentId: string): boolean => {
        const rawData = useOrgStore.getState().rawData;
        const parent = rawData.find(e => e.id === parentId);
        if (!parent) return false;
        if (parent.parentId === currentId) return true;
        if (parent.parentId) return isAncestor(parent.parentId, currentId);
        return false;
      };

      if (targetNode.id !== node.id && !isAncestor(targetNode.id, node.id)) {
        if (window.confirm(`Move ${node.data.personName || node.data.roleTitle} to report to ${targetNode.data.personName || targetNode.data.roleTitle}?`)) {
          commitHistory();
          updateEmployee(node.id, { parentId: targetNode.id });
        }
      } else {
        alert("Cannot move an employee to report to their own direct or indirect report.");
      }
    }
  };

  useEffect(() => {
    _recalculate();
  }, [_recalculate]);

  return (
    <div className="flex flex-col h-full w-full bg-surface relative">
      <ThemeProvider />
      <AppHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredNodes={filteredNodes}
        handleSelectSearchResult={handleSelectSearchResult}
        setShowAddModal={setShowAddModal}
        showStyleStudio={showStyleStudio}
        setShowStyleStudio={setShowStyleStudio}
        setShowTemplateGallery={setShowTemplateGallery}
      />
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={onNodeDragStop}
          nodeTypes={nodeTypes}
          fitView
          panOnScroll={true}
          zoomOnPinch={true}
          selectionOnDrag={false}
          panOnDrag={true}
          elementsSelectable
          multiSelectionKeyCode={['Control', 'Meta']}
          className="bg-surface"
        >
          <Background gap={12} size={1} />
        <Controls />
        <MiniMap 
          zoomable pannable 
          nodeColor={(n: any) => n.data.isManager ? '#131b2e' : '#e0e3e5'}
          nodeBorderRadius={8}
          className="bg-surface-container-lowest border border-outline-variant/20 shadow-sm rounded-xl overflow-hidden" 
        />
        
        {/* Undo/Redo floating buttons */}
        <Panel position="bottom-center" className="mb-4 z-10 pointer-events-auto">
          <div className="flex bg-surface-container-lowest border border-outline-variant/30 rounded-xl shadow-md p-1.5 gap-1 backdrop-blur-md">
            <button
              onClick={undo}
              disabled={pastStates.length === 0}
              className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-colors flex items-center justify-center"
              title="Undo (Ctrl+Z)"
            >
              <span className="material-symbols-outlined text-[20px]">undo</span>
            </button>
            <button
              onClick={redo}
              disabled={futureStates.length === 0}
              className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-colors flex items-center justify-center"
              title="Redo (Ctrl+Y)"
            >
              <span className="material-symbols-outlined text-[20px]">redo</span>
            </button>
          </div>
        </Panel>

        <SettingsPanel />
      </ReactFlow>
      {showStyleStudio && <StyleStudioPanel onClose={() => setShowStyleStudio(false)} />}
      <EmployeeDrawer />
      </div>
      
      {/* Floating Dialogs */}
      {showAddModal && <AddEmployeeModal onClose={() => setShowAddModal(false)} />}
      <EditEmployeeModal />
      {showTemplateGallery && <TemplateGalleryModal onClose={() => setShowTemplateGallery(false)} />}
    </div>
  );
}

export function HChartEditor() {
  return (
    <ReactFlowProvider>
      <HChartEditorInner />
    </ReactFlowProvider>
  );
}
