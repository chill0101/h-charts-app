import { useOrgStore } from '@/store/orgStore';
import { ThemeSettings, defaultTheme } from '@/store/themeConfig';
import { LayoutDirection } from '../nodes/utils';

interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  direction: LayoutDirection;
  themeOverrides: Partial<ThemeSettings>;
  preview: React.ReactNode;
}

// SVG mini preview components
function PreviewTopDown() {
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <rect x="40" y="5" width="40" height="18" rx="4" fill="currentColor" opacity="0.8"/>
      <line x1="60" y1="23" x2="60" y2="34" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="25" y1="34" x2="95" y2="34" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="25" y1="34" x2="25" y2="42" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="60" y1="34" x2="60" y2="42" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="95" y1="34" x2="95" y2="42" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <rect x="8" y="42" width="34" height="15" rx="3" fill="currentColor" opacity="0.5"/>
      <rect x="43" y="42" width="34" height="15" rx="3" fill="currentColor" opacity="0.5"/>
      <rect x="78" y="42" width="34" height="15" rx="3" fill="currentColor" opacity="0.5"/>
      <line x1="25" y1="57" x2="25" y2="65" stroke="currentColor" opacity="0.3" strokeWidth="1.5"/>
      <line x1="15" y1="65" x2="35" y2="65" stroke="currentColor" opacity="0.3" strokeWidth="1.5"/>
      <rect x="8" y="65" width="14" height="11" rx="2" fill="currentColor" opacity="0.3"/>
      <rect x="25" y="65" width="14" height="11" rx="2" fill="currentColor" opacity="0.3"/>
    </svg>
  );
}

function PreviewHorizontal() {
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <rect x="5" y="33" width="32" height="24" rx="4" fill="currentColor" opacity="0.8"/>
      <line x1="37" y1="45" x2="48" y2="45" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="48" y1="20" x2="48" y2="70" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="48" y1="20" x2="58" y2="20" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="48" y1="45" x2="58" y2="45" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="48" y1="70" x2="58" y2="70" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <rect x="58" y="11" width="32" height="18" rx="3" fill="currentColor" opacity="0.5"/>
      <rect x="58" y="36" width="32" height="18" rx="3" fill="currentColor" opacity="0.5"/>
      <rect x="58" y="61" width="32" height="18" rx="3" fill="currentColor" opacity="0.5"/>
    </svg>
  );
}

function PreviewInverted() {
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <rect x="8" y="14" width="25" height="14" rx="3" fill="currentColor" opacity="0.3"/>
      <rect x="47" y="14" width="25" height="14" rx="3" fill="currentColor" opacity="0.3"/>
      <rect x="87" y="14" width="25" height="14" rx="3" fill="currentColor" opacity="0.3"/>
      <line x1="20" y1="28" x2="20" y2="38" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="60" y1="28" x2="60" y2="38" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="99" y1="28" x2="99" y2="38" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="20" y1="38" x2="99" y2="38" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="60" y1="38" x2="60" y2="48" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <rect x="40" y="48" width="40" height="20" rx="4" fill="currentColor" opacity="0.8"/>
    </svg>
  );
}

function PreviewCompany() {
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <rect x="45" y="5" width="30" height="12" rx="2" fill="#4f46e5" opacity="0.9"/>
      <line x1="60" y1="17" x2="60" y2="25" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <rect x="45" y="25" width="30" height="12" rx="2" fill="#4f46e5" opacity="0.6"/>
      <line x1="60" y1="37" x2="60" y2="45" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="20" y1="45" x2="100" y2="45" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      {[20,60,100].map((x, i) => (
        <g key={i}>
          <line x1={x} y1="45" x2={x} y2="55" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
          <rect x={x-14} y="55" width="28" height="11" rx="2" fill="#38bdf8" opacity="0.7"/>
          <line x1={x} y1="66" x2={x} y2="74" stroke="currentColor" opacity="0.3" strokeWidth="1.5"/>
          <rect x={x-14} y="74" width="13" height="9" rx="2" fill="#34d399" opacity="0.5"/>
          <rect x={x+2} y="74" width="13" height="9" rx="2" fill="#34d399" opacity="0.5"/>
        </g>
      ))}
    </svg>
  );
}

function PreviewDepartments() {
  const deptColors = ['#0ea5e9','#10b981','#f59e0b','#f43f5e'];
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <rect x="45" y="5" width="30" height="14" rx="3" fill="currentColor" opacity="0.8"/>
      <line x1="60" y1="19" x2="60" y2="28" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="15" y1="28" x2="105" y2="28" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      {[15,50,75,105].map((x, i) => (
        <g key={i}>
          <line x1={x} y1="28" x2={x} y2="36" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
          <rect x={x-14} y="36" width="28" height="13" rx="3" fill={deptColors[i]} opacity="0.8"/>
          <line x1={x} y1="49" x2={x} y2="57" stroke={deptColors[i]} opacity="0.5" strokeWidth="1.5"/>
          <rect x={x-12} y="57" width="11" height="10" rx="2" fill={deptColors[i]} opacity="0.5"/>
          <rect x={x+1} y="57" width="11" height="10" rx="2" fill={deptColors[i]} opacity="0.5"/>
        </g>
      ))}
    </svg>
  );
}

function PreviewPhoto() {
  return (
    <svg viewBox="0 0 120 90" className="w-full h-full" fill="none">
      <circle cx="60" cy="16" r="12" fill="currentColor" opacity="0.7"/>
      <rect x="40" y="29" width="40" height="12" rx="3" fill="currentColor" opacity="0.5"/>
      <line x1="60" y1="41" x2="60" y2="50" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      <line x1="25" y1="50" x2="95" y2="50" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
      {[25, 60, 95].map((x, i) => (
        <g key={i}>
          <line x1={x} y1="50" x2={x} y2="57" stroke="currentColor" opacity="0.4" strokeWidth="1.5"/>
          <circle cx={x} cy="65" r="9" fill="currentColor" opacity="0.4"/>
          <rect x={x-12} y="75" width="24" height="8" rx="2" fill="currentColor" opacity="0.3"/>
        </g>
      ))}
    </svg>
  );
}

const TEMPLATES: TemplateConfig[] = [
  {
    id: 'classic',
    name: 'Classic Vertical',
    description: 'Standard top-down hierarchy',
    icon: 'account_tree',
    direction: 'TB' as const,
    themeOverrides: {
      nodeVariant: 'standard', nodeLayout: 'standard', nodePreset: 'elevated', avatarShape: 'circle',
      edgeCornerStyle: 'smoothstep', edgeAnimated: true, colorByDepartment: false,
      nodeBorderRadius: 12, fontSize: 'medium', colorMode: 'light',
    },
    preview: <PreviewTopDown />,
  },
  {
    id: 'horizontal',
    name: 'Horizontal Flow',
    description: 'Left-to-right organizational flow',
    icon: 'swap_horiz',
    direction: 'LR' as const,
    themeOverrides: {
      nodeVariant: 'compact-pill', nodeLayout: 'compact', nodePreset: 'flat', avatarShape: 'rounded',
      edgeCornerStyle: 'step', edgeAnimated: false, colorByDepartment: false,
      nodeBorderRadius: 8, fontSize: 'small', colorMode: 'light',
    },
    preview: <PreviewHorizontal />,
  },
  {
    id: 'inverted',
    name: 'Inverted / Bottom-Up',
    description: 'Tree grows upward from base to leadership',
    icon: 'move_up',
    direction: 'BT' as const,
    themeOverrides: {
      nodeVariant: 'name-card', nodeLayout: 'standard', nodePreset: 'elevated', avatarShape: 'circle',
      edgeCornerStyle: 'straight', edgeAnimated: false, colorByDepartment: false,
      nodeBorderRadius: 12, fontSize: 'medium', colorMode: 'dark',
    },
    preview: <PreviewInverted />,
  },
  {
    id: 'photo',
    name: 'Photo Focus',
    description: 'Avatar-centric with profile photo floating over card',
    icon: 'person_pin',
    direction: 'TB' as const,
    themeOverrides: {
      nodeVariant: 'photo-focus', nodeLayout: 'detailed', nodePreset: 'elevated', avatarShape: 'circle',
      edgeCornerStyle: 'smoothstep', edgeAnimated: true, colorByDepartment: false,
      nodeBorderRadius: 20, fontSize: 'medium', colorMode: 'light',
    },
    preview: <PreviewPhoto />,
  },
  {
    id: 'corporate',
    name: 'Corporate Hierarchy',
    description: 'Multi-level with department color coding',
    icon: 'domain',
    direction: 'TB' as const,
    themeOverrides: {
      nodeVariant: 'department-block', nodeLayout: 'standard', nodePreset: 'flat', avatarShape: 'square',
      edgeCornerStyle: 'step', edgeAnimated: false, colorByDepartment: true,
      nodeBorderRadius: 4, fontSize: 'small', colorMode: 'light',
      brandColors: ['#3b82f6', '#4f46e5', '#6366f1', '#1d4ed8'],
    },
    preview: <PreviewCompany />,
  },
  {
    id: 'departments',
    name: 'By Department',
    description: 'Color-coded roles by team or area',
    icon: 'hub',
    direction: 'TB' as const,
    themeOverrides: {
      nodeVariant: 'department-block', nodeLayout: 'detailed', nodePreset: 'elevated', avatarShape: 'circle',
      edgeCornerStyle: 'smoothstep', edgeAnimated: true, colorByDepartment: true,
      nodeBorderRadius: 12, fontSize: 'medium', colorMode: 'dynamic',
    },
    preview: <PreviewDepartments />,
  },
  {
    id: 'minimal',
    name: 'Minimal Dark',
    description: 'Clean, dark mode without distractions',
    icon: 'dark_mode',
    direction: 'TB' as const,
    themeOverrides: {
      nodeVariant: 'compact-pill', nodeLayout: 'compact', nodePreset: 'flat', avatarShape: 'circle',
      edgeCornerStyle: 'straight', edgeAnimated: false, colorByDepartment: false,
      nodeBorderRadius: 6, fontSize: 'small', colorMode: 'dark',
      brandColors: ['#6366f1'],
    },
    preview: <PreviewTopDown />,
  },
  {
    id: 'brutalist',
    name: 'Brutalist Bold',
    description: 'High contrast, editorial style',
    icon: 'format_bold',
    direction: 'LR' as const,
    themeOverrides: {
      nodeVariant: 'name-card', nodeLayout: 'standard', nodePreset: 'brutalist', avatarShape: 'square',
      edgeCornerStyle: 'step', edgeAnimated: false, colorByDepartment: false,
      nodeBorderRadius: 0, fontSize: 'large', colorMode: 'light',
      brandColors: ['#0f172a'],
    },
    preview: <PreviewHorizontal />,
  },
];

interface TemplateGalleryModalProps {
  onClose: () => void;
}

export function TemplateGalleryModal({ onClose }: TemplateGalleryModalProps) {
  const updateTheme = useOrgStore((state) => state.updateTheme);
  const setLayoutDirection = useOrgStore((state) => state.setLayoutDirection);

  const applyTemplate = (template: TemplateConfig) => {
    setLayoutDirection(template.direction);
    updateTheme(template.themeOverrides as Partial<ThemeSettings>);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-[100] flex flex-col p-6 overflow-hidden">
      <div className="max-w-5xl w-full mx-auto flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-on-primary shadow-lg">
              <span className="material-symbols-outlined text-[24px]">style</span>
            </div>
            <div>
              <h2 className="text-2xl font-headline font-extrabold text-on-surface">Template Gallery</h2>
              <p className="text-sm font-body text-on-surface-variant mt-0.5">Choose a preset to quickly restyle your organigram</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-surface-container-high text-on-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pr-1">
          {TEMPLATES.map((template) => (
            <button
              key={template.id}
              onClick={() => applyTemplate(template)}
              className="group flex flex-col bg-surface border border-outline-variant/20 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:scale-[1.02] hover:border-primary/40 transition-all text-left cursor-pointer active:scale-[0.98]"
            >
              {/* Preview Pane */}
              <div className="flex-1 aspect-square bg-surface-container-lowest p-4 text-on-surface-variant group-hover:text-primary transition-colors flex items-center justify-center">
                {template.preview}
              </div>

              {/* Label Pane */}
              <div className="px-3 py-3 bg-surface-container-low border-t border-outline-variant/20 group-hover:bg-primary/5 transition-colors">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="material-symbols-outlined text-[14px] text-on-surface-variant group-hover:text-primary transition-colors">{template.icon}</span>
                  <p className="font-headline font-bold text-sm text-on-surface group-hover:text-primary transition-colors">{template.name}</p>
                </div>
                <p className="text-[10px] font-body text-on-surface-variant leading-snug">{template.description}</p>
              </div>
            </button>
          ))}
        </div>

        <p className="text-xs text-center font-body text-on-surface-variant mt-4 shrink-0 opacity-60">
          Templates apply visual settings only and don't affect your employee data.
        </p>
      </div>
    </div>
  );
}
