import { useOrgStore } from '@/store/orgStore';
import { ThemeSettings, defaultTheme } from '@/store/themeConfig';

export function StyleStudioPanel({ onClose }: { onClose: () => void }) {
  const theme = useOrgStore((state) => state.theme);
  const updateTheme = useOrgStore((state) => state.updateTheme);
  const rawData = useOrgStore((state) => state.rawData);
  const departments = Array.from(new Set(rawData.map((e) => e.department).filter(Boolean))) as string[];

  return (
    <div className="absolute top-0 left-0 bottom-0 w-[400px] bg-surface z-40 border-r border-outline-variant/20 shadow-2xl flex flex-col transform transition-transform animate-in slide-in-from-left duration-300 pointer-events-auto">
      <div className="flex items-center justify-between p-6 border-b border-outline-variant/20 bg-surface-container-lowest">
        <div>
          <h2 className="font-headline text-lg font-bold text-on-surface">Style Studio</h2>
          <p className="text-xs text-on-surface-variant uppercase tracking-widest mt-1">Global Theme Editor</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-surface-container-high rounded-lg text-on-surface-variant transition-colors">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* Node Styling */}
        <section className="space-y-4">
          <h4 className="font-headline text-sm font-bold flex items-center gap-2 text-on-surface">
            <span className="material-symbols-outlined text-primary-container text-[18px]">rectangle</span>
            Node Styling
          </h4>
          <div className="bg-surface-container-low p-5 rounded-xl space-y-5 border border-outline-variant/10">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex gap-2 items-center">
                  Color By Department
                  <span className="material-symbols-outlined text-[14px] text-primary" title="Override background and border colors based on department">auto_awesome</span>
                </label>
                <button
                  onClick={() => updateTheme({ colorByDepartment: !theme.colorByDepartment })}
                  className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${theme.colorByDepartment ? 'bg-primary' : 'bg-surface-container-highest'}`}
                >
                  <div className={`w-4 h-4 rounded-full shadow-sm shadow-black/20 transition-transform ${theme.colorByDepartment ? 'translate-x-4 bg-on-primary' : 'translate-x-0 bg-white'}`} />
                </button>
              </div>
            </div>

            {!theme.colorByDepartment && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Background Color</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.nodeBgColor} onChange={(e) => updateTheme({ nodeBgColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.nodeBgColor} onChange={(e) => updateTheme({ nodeBgColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Border Color</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.nodeBorderColor} onChange={(e) => updateTheme({ nodeBorderColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.nodeBorderColor} onChange={(e) => updateTheme({ nodeBorderColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
              </div>
            )}
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Border Style</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => updateTheme({ nodeBorderStyle: 'solid' })}
                  className={`px-4 py-2 text-xs font-bold border-2 rounded-lg transition-colors ${theme.nodeBorderStyle === 'solid' ? 'bg-surface-container-lowest border-primary-container text-on-surface' : 'bg-transparent border-transparent hover:border-outline-variant/50 text-on-surface-variant'}`}
                >Solid</button>
                <button 
                  onClick={() => updateTheme({ nodeBorderStyle: 'dashed' })}
                  className={`px-4 py-2 text-xs font-bold border-2 rounded-lg transition-colors ${theme.nodeBorderStyle === 'dashed' ? 'bg-surface-container-lowest border-primary-container text-on-surface' : 'bg-transparent border-transparent hover:border-outline-variant/50 text-on-surface-variant'}`}
                >Dashed</button>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex justify-between">
                Corner Radius <span>{theme.nodeBorderRadius}px</span>
              </label>
              <input 
                type="range" min="0" max="24" 
                value={theme.nodeBorderRadius}
                onChange={(e) => updateTheme({ nodeBorderRadius: parseInt(e.target.value) })}
                className="w-full accent-primary-container"
              />
            </div>
          </div>
        </section>

        {/* Typography & Avatars */}
        <section className="space-y-4">
          <h4 className="font-headline text-sm font-bold flex items-center gap-2 text-on-surface">
            <span className="material-symbols-outlined text-primary-container text-[18px]">text_format</span>
            Typography & Avatars
          </h4>
          <div className="bg-surface-container-low p-5 rounded-xl space-y-5 border border-outline-variant/10">
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Avatar Shape</label>
              <div className="grid grid-cols-3 gap-2">
                {['circle', 'rounded', 'square'].map((shape) => (
                  <button 
                    key={shape}
                    onClick={() => updateTheme({ avatarShape: shape as any })}
                    className={`py-2 text-xs font-bold border-2 rounded-lg transition-colors capitalize ${theme.avatarShape === shape ? 'bg-surface-container-lowest border-primary-container text-on-surface shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest text-on-surface-variant'}`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Font Scale</label>
              <div className="grid grid-cols-3 gap-2">
                {['small', 'medium', 'large'].map((scale) => (
                  <button 
                    key={scale}
                    onClick={() => updateTheme({ fontSize: scale as any })}
                    className={`py-2 text-xs font-bold border-2 rounded-lg transition-colors capitalize ${theme.fontSize === scale ? 'bg-surface-container-lowest border-primary-container text-on-surface shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest text-on-surface-variant'}`}
                  >
                    {scale}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Department Colors Override */}
            {theme.colorByDepartment && departments.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-outline-variant/10">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">palette</span>
                    Department Colors
                  </label>
                  <button 
                    onClick={() => updateTheme({ departmentColors: {} })}
                    className="text-[9px] font-bold uppercase tracking-widest text-error hover:bg-error-container/50 px-2 py-1 rounded transition-colors"
                  >
                    Reset All
                  </button>
                </div>

                {/* Professional Presets */}
                <div className="flex gap-2 mb-2">
                  {[
                    { id: 'ocean', colors: ['#0ea5e9', '#38bdf8', '#0284c7', '#0369a1', '#7dd3fc', '#0c4a6e'], name: 'Ocean' },
                    { id: 'sunset', colors: ['#f43f5e', '#fb923c', '#fbbf24', '#f87171', '#fb7185', '#be123c'], name: 'Sunset' },
                    { id: 'forest', colors: ['#10b981', '#34d399', '#059669', '#047857', '#6ee7b7', '#022c22'], name: 'Forest' },
                    { id: 'corporate', colors: ['#3b82f6', '#4f46e5', '#6366f1', '#1d4ed8', '#4338ca', '#1e1b4b'], name: 'Corp' }
                  ].map(preset => (
                    <button
                      key={preset.id}
                      title={`Apply ${preset.name} palette`}
                      onClick={() => {
                        const newDeptColors: Record<string, string> = {};
                        departments.forEach((dept, i) => {
                          newDeptColors[dept] = preset.colors[i % preset.colors.length];
                        });
                        updateTheme({ departmentColors: newDeptColors });
                      }}
                      className="flex-1 h-6 rounded-lg overflow-hidden flex shadow-sm border border-outline-variant/20 hover:scale-105 transition-transform cursor-pointer"
                    >
                      {preset.colors.slice(0, 4).map((c, i) => (
                        <div key={i} className="flex-1 h-full" style={{ backgroundColor: c }} />
                      ))}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2">
                  {departments.map((dept) => {
                    const currentColor = theme.departmentColors?.[dept] || '';
                    return (
                      <div key={dept} className="flex items-center justify-between bg-surface-container border border-outline-variant/20 rounded-lg p-2 shadow-sm">
                        <span className="text-[11px] font-bold text-on-surface line-clamp-1 flex-1 pr-2 truncate">{dept}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <input 
                            type="color" 
                            value={currentColor || '#cccccc'} 
                            onChange={(e) => {
                              updateTheme({
                                departmentColors: {
                                  ...theme.departmentColors,
                                  [dept]: e.target.value
                                }
                              });
                            }} 
                            className={`w-6 h-6 rounded cursor-pointer ${!currentColor && 'opacity-30'}`} 
                            title={`Set color for ${dept}`}
                          />
                          {currentColor && (
                            <button 
                              onClick={() => {
                                const newColors = { ...theme.departmentColors };
                                delete newColors[dept];
                                updateTheme({ departmentColors: newColors });
                              }}
                              className="text-on-surface-variant hover:text-error transition-colors"
                              title="Remove Override"
                            >
                              <span className="material-symbols-outlined text-[14px]">close</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Custom Colors Group */}
            <div className="space-y-3 pt-3 border-t border-outline-variant/10">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Texts & Badges Colors</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-on-surface-variant">Name</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.nameColor} onChange={(e) => updateTheme({ nameColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.nameColor} onChange={(e) => updateTheme({ nameColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-on-surface-variant">Role Title</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.roleColor} onChange={(e) => updateTheme({ roleColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.roleColor} onChange={(e) => updateTheme({ roleColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-on-surface-variant">Badge BG</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.badgeColor} onChange={(e) => updateTheme({ badgeColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.badgeColor} onChange={(e) => updateTheme({ badgeColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-on-surface-variant">Badge Text</span>
                  <div className="flex items-center gap-2">
                    <input type="color" value={theme.badgeTextColor} onChange={(e) => updateTheme({ badgeTextColor: e.target.value })} className="w-8 h-8 rounded shrink-0 cursor-pointer" />
                    <input type="text" value={theme.badgeTextColor} onChange={(e) => updateTheme({ badgeTextColor: e.target.value })} className="w-full bg-surface-container border border-outline-variant/30 rounded text-[10px] px-2 py-1" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Node Layout and Depth */}
        <section className="space-y-4">
          <h4 className="font-headline text-sm font-bold flex items-center gap-2 text-on-surface">
            <span className="material-symbols-outlined text-primary-container text-[18px]">view_agenda</span>
            Layout & Preset
          </h4>
          <div className="bg-surface-container-low p-5 rounded-xl space-y-6 border border-outline-variant/10">
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Node Shape</label>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'standard', label: 'Standard', desc: 'Avatar left, text right' },
                  { id: 'photo-focus', label: 'Photo Focus', desc: 'Large avatar overlapping card' },
                  { id: 'compact-pill', label: 'Compact Pill', desc: 'Single-line inline pill' },
                  { id: 'name-card', label: 'Name Card', desc: 'Big typography, no avatar' },
                  { id: 'department-block', label: 'Department Block', desc: 'Colored header stripe' },
                ].map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => updateTheme({ nodeVariant: variant.id as any })}
                    className={`flex items-center justify-between px-3 py-2.5 border-2 rounded-lg transition-all text-left ${(theme.nodeVariant || 'standard') === variant.id ? 'bg-surface-container-lowest border-primary-container shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest'}`}
                  >
                    <span className={`font-bold text-sm ${(theme.nodeVariant || 'standard') === variant.id ? 'text-on-surface' : 'text-on-surface-variant'}`}>{variant.label}</span>
                    <span className="text-[10px] text-on-surface-variant">{variant.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-outline-variant/10" />

            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Card Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {['flat', 'elevated', 'brutalist'].map((preset) => (
                  <button 
                    key={preset}
                    onClick={() => updateTheme({ nodePreset: preset as any })}
                    className={`py-2 text-xs font-bold border-2 rounded-lg transition-colors capitalize ${theme.nodePreset === preset ? 'bg-surface-container-lowest border-primary-container text-on-surface shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest text-on-surface-variant'}`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Data Density</label>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'compact', label: 'Compact', desc: 'Minimal footprint' },
                  { id: 'standard', label: 'Standard', desc: 'Standard details' },
                  { id: 'detailed', label: 'Detailed', desc: 'With Departments' }
                ].map((layout) => (
                  <button 
                    key={layout.id}
                    onClick={() => updateTheme({ nodeLayout: layout.id as any })}
                    className={`flex items-center justify-between px-3 py-2.5 border-2 rounded-lg transition-all text-left ${theme.nodeLayout === layout.id ? 'bg-surface-container-lowest border-primary-container shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest'}`}
                  >
                    <span className={`font-bold capitalize text-sm ${theme.nodeLayout === layout.id ? 'text-on-surface' : 'text-on-surface-variant'}`}>{layout.label}</span>
                    <span className="text-[10px] text-on-surface-variant">{layout.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Connector Line Styling */}
        <section className="space-y-4">
          <h4 className="font-headline text-sm font-bold flex items-center gap-2 text-on-surface">
            <span className="material-symbols-outlined text-primary-container text-[18px]">line_curve</span>
            Connector Lines
          </h4>
          <div className="bg-surface-container-low p-5 rounded-xl space-y-5 border border-outline-variant/10">
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Corner Style</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'straight', label: 'Straight' },
                  { id: 'step', label: 'Stepped' },
                  { id: 'smoothstep', label: 'Curved' }
                ].map(style => (
                  <button 
                    key={style.id}
                    onClick={() => updateTheme({ edgeCornerStyle: style.id as any })}
                    className={`py-2 text-xs font-bold border-2 rounded-lg transition-colors
                      ${theme.edgeCornerStyle === style.id ? 'bg-surface-container-lowest border-primary-container text-primary-container shadow-sm' : 'bg-transparent border-transparent hover:bg-surface-container-highest text-on-surface-variant'}`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex justify-between">
                Thickness <span>{theme.edgeThickness}px</span>
              </label>
              <input 
                type="range" min="1" max="5" step="1" 
                value={theme.edgeThickness}
                onChange={(e) => updateTheme({ edgeThickness: parseInt(e.target.value) })}
                className="w-full accent-primary-container"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Line Color</label>
              <div className="flex items-center gap-3">
                <input 
                  type="color" 
                  value={theme.edgeColor}
                  onChange={(e) => updateTheme({ edgeColor: e.target.value })}
                  className="w-10 h-10 rounded border border-outline-variant/30 cursor-pointer"
                />
                <input 
                  type="text" 
                  value={theme.edgeColor}
                  onChange={(e) => updateTheme({ edgeColor: e.target.value })}
                  className="bg-surface border border-outline-variant/30 rounded-lg text-xs font-mono py-2 px-3 flex-1 font-bold text-on-surface focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            
            <div className="space-y-3 pt-3 border-t border-outline-variant/10">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Animated Flow</label>
                <button
                  onClick={() => updateTheme({ edgeAnimated: !theme.edgeAnimated })}
                  className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${theme.edgeAnimated ? 'bg-primary' : 'bg-surface-container-highest'}`}
                >
                  <div className={`w-4 h-4 rounded-full shadow-sm shadow-black/20 transition-transform ${theme.edgeAnimated ? 'translate-x-4 bg-on-primary' : 'translate-x-0 bg-white'}`} />
                </button>
              </div>
            </div>

          </div>
        </section>
      </div>

      <div className="p-6 border-t border-outline-variant/20 bg-surface-container-lowest">
        <button 
          onClick={() => updateTheme(defaultTheme)}
          className="w-full px-6 py-3 bg-surface-container-high text-on-surface font-headline font-bold text-sm rounded-lg hover:bg-surface-container-highest transition-all"
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}
