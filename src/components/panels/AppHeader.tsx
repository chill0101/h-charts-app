import { useOrgStore } from '@/store/orgStore';
import { getContrastYIQ } from '@/components/nodes/utils';

interface AppHeaderProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filteredNodes: any[];
  handleSelectSearchResult: (node: any) => void;
  setShowAddModal: (s: boolean) => void;
  showStyleStudio: boolean;
  setShowStyleStudio: (s: boolean) => void;
  setShowTemplateGallery: (s: boolean) => void;
}

export function AppHeader({
  searchQuery,
  setSearchQuery,
  filteredNodes,
  handleSelectSearchResult,
  setShowAddModal,
  showStyleStudio,
  setShowStyleStudio,
  setShowTemplateGallery,
}: AppHeaderProps) {
  const theme = useOrgStore(state => state.theme);
  const updateTheme = useOrgStore(state => state.updateTheme);

  // Compute logo colors based on theme
  const bgColor = theme.brandColors?.[0] ?? '#4f46e5';
  const fgColor = getContrastYIQ(bgColor);

  // viewBox matches the card rect exactly (140×120) so the SVG paints edge-to-edge — no letterboxing vs a square box.
  // Coordinates are the original 160×140 design shifted by (-10,-10).
  const logoSvg = `
    <svg viewBox="0 0 140 120" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
      <rect x="0" y="0" width="140" height="120" rx="14" fill="${bgColor}" />
      <rect x="0" y="0" width="140" height="120" rx="14" fill="none" stroke="${fgColor}" stroke-width="3" />
      <g fill="${fgColor}">
        <rect x="35" y="25" width="12" height="70" />
        <rect x="73" y="25" width="12" height="70" />
        <rect x="35" y="55" width="50" height="12" />
      </g>
      <path
        d="M 110 85 a 12 12 0 1 1 0 -24"
        fill="none"
        stroke="${fgColor}"
        stroke-width="3"
        stroke-linecap="round"
      />
    </svg>
  `.trim();

  return (
    <header className="h-16 border-b border-outline-variant/20 bg-surface-container-lowest flex items-center justify-between px-4 lg:px-6 z-50 shrink-0 shadow-sm relative gap-4">
      {/* Logo */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="h-14 w-auto shrink-0 aspect-[140/120] overflow-hidden rounded-[calc(3.5rem*14/120)] bg-primary text-on-primary shadow-sm">
          <div
            className="h-full w-full min-h-0 min-w-0 [&>svg]:block [&>svg]:h-full [&>svg]:w-full [&>svg]:max-h-full [&>svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: logoSvg }}
          />
        </div>
        <span className="font-headline font-bold text-lg text-on-surface tracking-wide hidden sm:block">Design</span>
      </div>

      {/* Global Search */}
      <div className="relative flex-1 max-w-md w-full min-w-[150px] z-50">
        <div className="relative flex items-center bg-surface-container-low border border-outline-variant/30 rounded-xl px-3 lg:px-4 py-2 focus-within:ring-2 focus-within:ring-primary focus-within:border-primary transition-all shadow-sm">
          <span className="material-symbols-outlined text-on-surface-variant mr-2 text-[18px]">search</span>
          <input
            type="text"
            placeholder="Search employees..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none w-full text-sm font-body text-on-surface placeholder:text-on-surface-variant/50"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="ml-2 text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {searchQuery && filteredNodes.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest border border-outline-variant/20 rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto w-full min-w-[200px]">
            {filteredNodes.map(node => (
              <button
                key={node.id}
                onClick={() => handleSelectSearchResult(node)}
                className="w-full text-left px-4 py-3 hover:bg-surface-container-high border-b border-outline-variant/10 last:border-0 transition-colors flex flex-col"
              >
                <span className="font-headline font-bold text-sm text-on-surface">{node.data.personName || 'Unnamed'}</span>
                <span className="font-body text-xs text-on-surface-variant">{node.data.roleTitle}</span>
              </button>
            ))}
          </div>
        )}

        {searchQuery && filteredNodes.length === 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-lowest border border-outline-variant/20 rounded-xl shadow-xl p-4 text-center min-w-[200px]">
            <span className="material-symbols-outlined text-outline text-3xl mb-2">sentiment_dissatisfied</span>
            <p className="font-body text-sm text-on-surface-variant">No employees found.</p>
          </div>
        )}
      </div>

      {/* Actions & Theme Controls */}
      <div className="flex items-center gap-2 lg:gap-4 shrink-0">

        {/* Theme Controls Layer - Only showing on large screens or scaling down */}
        <div className="hidden md:flex items-center gap-2 lg:gap-3 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant/20 shadow-sm">

          {/* Brand Palette */}
          <div className="flex items-center gap-2 px-1">
            <div className="hidden xl:flex flex-col">
              <span className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant leading-tight">Brand Colors</span>
              <button
                onClick={() => updateTheme({ colorByDepartment: !theme.colorByDepartment })}
                className={`text-[10px] font-bold mt-0.5 flex items-center gap-1 transition-colors ${theme.colorByDepartment ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                {theme.colorByDepartment ? (
                  <><span className="material-symbols-outlined text-[12px]">check_circle</span> Por Depto</>
                ) : (
                  <><span className="material-symbols-outlined text-[12px]">radio_button_unchecked</span> Uniforme</>
                )}
              </button>
            </div>

            <div className="flex items-center">
              <div className="flex -space-x-2">
                {theme.brandColors?.map((c, i) => (
                  <div key={i} className="relative w-6 h-6 lg:w-7 lg:h-7 group z-10 hover:z-20 transition-transform hover:scale-110">
                    <div className="w-full h-full rounded-full overflow-hidden border-2 border-surface-container-low shadow-sm relative cursor-pointer" style={{ backgroundColor: c }}>
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => {
                          const newColors = [...theme.brandColors];
                          newColors[i] = e.target.value;
                          updateTheme({ brandColors: newColors });
                        }}
                        className="absolute -top-4 -left-4 w-16 h-16 cursor-pointer opacity-0"
                        title={`Change Color ${i + 1}`}
                      />
                    </div>

                    {theme.brandColors.length > 1 && (
                      <button
                        className="absolute -top-2 -right-2 w-4 h-4 bg-error text-on-error rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md pointer-events-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const newColors = theme.brandColors.filter((_, idx) => idx !== i);
                          updateTheme({ brandColors: newColors, colorByDepartment: true });
                        }}
                        title="Remove Color"
                      >
                        <span className="material-symbols-outlined text-[10px] font-bold">close</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {theme.brandColors && theme.brandColors.length < 8 && (
                <button
                  onClick={() => {
                    const randomHex = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
                    const newColors = [...theme.brandColors, randomHex];
                    updateTheme({ brandColors: newColors, colorByDepartment: true });
                  }}
                  className="w-6 h-6 lg:w-7 lg:h-7 ml-1 lg:ml-2 rounded-full border border-dashed border-outline-variant flex items-center justify-center hover:bg-surface-container-high hover:border-outline transition-colors text-on-surface-variant cursor-pointer group bg-surface-container-lowest shadow-sm z-0"
                  title="Add Brand Color"
                >
                  <span className="material-symbols-outlined text-[14px] group-hover:scale-110 transition-transform">add</span>
                </button>
              )}
            </div>
          </div>

          <div className="w-px h-6 bg-outline-variant/30 hidden lg:block" />

          <div className="hidden lg:flex">
            {(['light', 'dark', 'dynamic'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => updateTheme({ colorMode: mode })}
                className={`flex items-center gap-1 px-2 xl:px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all ${theme.colorMode === mode ? 'bg-surface-container-highest text-on-surface shadow-sm' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
                title={`${mode} view`}
              >
                {mode === 'light' && <span className="material-symbols-outlined text-[14px]">light_mode</span>}
                {mode === 'dark' && <span className="material-symbols-outlined text-[14px]">dark_mode</span>}
                {mode === 'dynamic' && <span className="material-symbols-outlined text-[14px]">auto_awesome</span>}
                <span className="hidden xl:inline">{mode}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="w-px h-8 bg-outline-variant/30 hidden md:block" />

        <button
          onClick={() => setShowTemplateGallery(true)}
          className="flex items-center justify-center w-10 h-10 rounded-xl transition-all shadow-sm shrink-0 bg-surface-container text-on-surface hover:bg-surface-container-highest hover:text-primary border border-outline-variant/20"
          title="Template Gallery"
        >
          <span className="material-symbols-outlined text-[20px]">style</span>
        </button>

        <button
          onClick={() => setShowStyleStudio(!showStyleStudio)}
          className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all shadow-sm shrink-0 ${showStyleStudio ? 'bg-primary text-on-primary ring-2 ring-primary/20' : 'bg-surface-container text-on-surface hover:bg-surface-container-highest hover:text-primary border border-outline-variant/20'}`}
          title="Style Studio"
        >
          <span className="material-symbols-outlined text-[20px]">palette</span>
        </button>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex font-headline font-bold text-sm items-center gap-2 px-3 lg:px-5 py-2.5 bg-primary text-on-primary rounded-xl shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span className="hidden lg:inline">Add Employee</span>
        </button>
      </div>
    </header>
  );
}
