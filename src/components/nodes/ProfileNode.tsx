import type { MouseEvent } from 'react';
import { Handle, Position, NodeToolbar } from '@xyflow/react';
import { OrgNodeData, getInitials, getContrastYIQ, getDepartmentColor } from './utils';
import { useOrgStore } from '@/store/orgStore';

export function ProfileNode({ id, data, selected }: { id: string, data: OrgNodeData, selected?: boolean }) {
  const layoutDirection = useOrgStore((state) => state.layoutDirection);
  const setEditingEmployeeId = useOrgStore((state) => state.setEditingEmployeeId);
  const removeEmployee = useOrgStore((state) => state.removeEmployee);
  const addEmployee = useOrgStore((state) => state.addEmployee);
  const toggleCollapse = useOrgStore((state) => state.toggleCollapse);
  const setViewingEmployeeId = useOrgStore((state) => state.setViewingEmployeeId);
  const isVertical = layoutDirection === 'TB' || layoutDirection === 'BT';

  const openEmployeeDrawer = (e: MouseEvent) => {
    if (e.ctrlKey || e.metaKey) return;
    setViewingEmployeeId(id);
  };

  const sourcePos = isVertical ? Position.Bottom : Position.Right;
  const targetPos = isVertical ? Position.Top : Position.Left;

  const theme = useOrgStore((state) => state.theme);
  const nodeVariant = theme.nodeVariant || 'standard';

  let dynamicBgColor = theme.brandColors?.[0] || '#4f46e5';
  if (theme.colorByDepartment && data.department) {
    if (theme.departmentColors?.[data.department]) {
      dynamicBgColor = theme.departmentColors[data.department];
    } else {
      dynamicBgColor = getDepartmentColor(data.department, theme.brandColors, theme.colorMode);
    }
  }

  const baseTextColor = getContrastYIQ(dynamicBgColor);
  // Solid fallback for secondary color — used especially in photo-focus where avatar needs a solid background
  const solidAvatarBgColor = theme.brandColors?.[1] || '#38bdf8';
  const avatarBgColor = theme.brandColors?.[1] || (baseTextColor === '#ffffff' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)');
  const dynamicBorderColor = theme.brandColors?.[2] || 'rgba(0,0,0,0.1)';
  const nameColor = theme.brandColors?.[3] || baseTextColor;
  const roleColor = theme.brandColors?.[4] || (baseTextColor === '#ffffff' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)');

  let avatarRadius = '50%';
  if (theme.avatarShape === 'square') avatarRadius = '0px';
  else if (theme.avatarShape === 'rounded') avatarRadius = `${Math.max(4, theme.nodeBorderRadius - 4)}px`;

  const textScale = theme.fontSize === 'small' ? 0.9 : theme.fontSize === 'large' ? 1.15 : 1;

  const getPresetClasses = () => {
    switch(theme.nodePreset) {
      case 'flat': return `shadow-none border ${selected ? 'ring-4 ring-primary-container/30 border-primary' : 'border-outline-variant/30 hover:border-outline-variant'}`;
      case 'brutalist': return `shadow-[4px_4px_0px_#131b2e] border-2 border-[#131b2e] ${selected ? 'translate-x-[-2px] translate-y-[-2px] shadow-[6px_6px_0px_#131b2e]' : 'hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#131b2e]'}`;
      case 'elevated':
      default: return `shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-outline-variant/10 ${selected ? 'ring-4 ring-primary/20 border-primary shadow-[0_12px_40px_rgb(0,0,0,0.12)] scale-[1.02]' : 'hover:shadow-[0_12px_40px_rgb(0,0,0,0.12)] hover:border-outline-variant/30'}`;
    }
  };

  const toolbar = (
    <NodeToolbar
      isVisible={selected}
      position={isVertical ? Position.Right : Position.Top}
      className="flex items-center gap-1 bg-surface-container-lowest border border-outline-variant/20 shadow-lg rounded-xl p-1 animate-in fade-in slide-in-from-bottom-2 duration-200"
    >
      <button
        onClick={() => {
          const newId = `emp-${Date.now()}`;
          addEmployee({ id: newId, parentId: id, roleTitle: 'New Position' });
          setTimeout(() => setEditingEmployeeId(newId), 50);
        }}
        className="p-2 hover:bg-secondary-container text-on-secondary-container rounded-lg transition-colors"
        title="Add Direct Report"
      >
        <span className="material-symbols-outlined text-[18px]">person_add</span>
      </button>
      <div className="w-px h-5 bg-outline-variant/30 mx-0.5" />
      <button onClick={() => setEditingEmployeeId(id)} className="p-2 hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface rounded-lg transition-colors" title="Edit Employee">
        <span className="material-symbols-outlined text-[18px]">edit</span>
      </button>
      <button onClick={() => removeEmployee(id)} className="p-2 hover:bg-error-container text-error rounded-lg transition-colors" title="Remove Employee">
        <span className="material-symbols-outlined text-[18px]">delete</span>
      </button>
    </NodeToolbar>
  );

  const collapseBtn = data.hasChildren && (
    <button
      onClick={(e) => { e.stopPropagation(); toggleCollapse(id); }}
      className={`absolute z-10 flex h-6 w-6 items-center justify-center bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:border-primary/50 hover:bg-primary-container transition-all
        ${isVertical ? '-bottom-3 left-1/2 -translate-x-1/2' : '-right-3 top-1/2 -translate-y-1/2'}
        ${theme.nodePreset === 'brutalist' ? 'border-2 border-[#131b2e] rounded-none shadow-[2px_2px_0px_#131b2e]' : 'border border-outline-variant/30 rounded-full shadow-sm'}`}
    >
      <span className="material-symbols-outlined text-[14px]">
        {isVertical ? (data.isCollapsed ? 'expand_more' : 'expand_less') : (data.isCollapsed ? 'chevron_right' : 'chevron_left')}
      </span>
    </button>
  );

  // ============================================================
  // VARIANT: PHOTO FOCUS
  // Large centered avatar overlapping the card from above
  // ============================================================
  if (nodeVariant === 'photo-focus') {
    const avatarSize = 56;
    return (
      <>
        {toolbar}
        <Handle type="target" position={targetPos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
        <div
          style={{ borderColor: dynamicBorderColor, borderWidth: '1px', borderStyle: theme.nodeBorderStyle, borderRadius: `${theme.nodeBorderRadius}px`, backgroundColor: dynamicBgColor }}
          className={`relative flex flex-col items-center cursor-pointer transition-all duration-200 pt-8 pb-4 px-6 min-w-[180px] max-w-[220px] text-center ${getPresetClasses()}`}
          onClick={openEmployeeDrawer}
        >
          {/* Avatar — floats above top edge */}
          <div
            style={{ borderRadius: avatarRadius, backgroundColor: solidAvatarBgColor, width: avatarSize, height: avatarSize, border: `3px solid ${dynamicBgColor}`, boxShadow: `0 0 0 2px ${dynamicBorderColor}` }}
            className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center justify-center overflow-hidden shrink-0"
          >
            {data.avatarUrl ? (
              <img src={data.avatarUrl} alt={data.personName || ''} className="w-full h-full object-cover" />
            ) : (
              <span className="font-headline font-bold" style={{ color: nameColor, fontSize: `${15 * textScale}px` }}>
                {getInitials(data.personName || data.roleTitle)}
              </span>
            )}
          </div>

          {/* Name */}
          {data.personName && (
            <span className="font-headline font-bold line-clamp-1 leading-tight" style={{ color: nameColor, fontSize: `${14 * textScale}px` }}>
              {data.personName}
            </span>
          )}
          {/* Role */}
          <span className="font-body line-clamp-1 mt-0.5 opacity-80" style={{ color: roleColor, fontSize: `${11 * textScale}px` }}>
            {data.roleTitle}
          </span>
          {/* Department badge */}
          {data.department && (
            <span className="mt-2 inline-flex items-center rounded-full px-2 py-0.5 font-bold uppercase tracking-widest" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${9 * textScale}px` }}>
              {data.department}
            </span>
          )}

          {/* Team badge */}
          {data.totalTeam > 0 && (
            <div className="absolute -top-2 -right-2 font-bold px-2 py-0.5 shadow-sm border border-surface-container-lowest rounded-full" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${10 * textScale}px` }}>
              +{data.totalTeam}
            </div>
          )}
          {collapseBtn}
        </div>
        <Handle type="source" position={sourcePos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
      </>
    );
  }

  // ============================================================
  // VARIANT: COMPACT PILL
  // Single-line rounded pill — name + dot + role
  // ============================================================
  if (nodeVariant === 'compact-pill') {
    return (
      <>
        {toolbar}
        <Handle type="target" position={targetPos} className="w-2 h-2 border-2 border-surface-container-lowest bg-outline" />
        <div
          style={{ borderColor: dynamicBorderColor, borderWidth: '1px', borderStyle: theme.nodeBorderStyle, borderRadius: '999px', backgroundColor: dynamicBgColor }}
          className={`relative flex items-center gap-2 cursor-pointer transition-all duration-200 pl-1.5 pr-4 py-1.5 ${getPresetClasses()}`}
          onClick={openEmployeeDrawer}
        >
          {/* Mini avatar */}
          <div style={{ borderRadius: '50%', backgroundColor: avatarBgColor, width: 28, height: 28 }} className="flex items-center justify-center overflow-hidden shrink-0">
            {data.avatarUrl ? (
              <img src={data.avatarUrl} alt={data.personName || ''} className="w-full h-full object-cover" />
            ) : (
              <span className="font-headline font-bold" style={{ color: nameColor, fontSize: '10px' }}>
                {getInitials(data.personName || data.roleTitle)}
              </span>
            )}
          </div>
          {/* Inline text */}
          <span className="font-headline font-bold whitespace-nowrap" style={{ color: nameColor, fontSize: `${12 * textScale}px` }}>
            {data.personName || data.roleTitle}
          </span>
          {data.personName && (
            <>
              <span style={{ color: roleColor, opacity: 0.4 }}>·</span>
              <span className="font-body whitespace-nowrap" style={{ color: roleColor, fontSize: `${11 * textScale}px`, opacity: 0.8 }}>
                {data.roleTitle}
              </span>
            </>
          )}
          {collapseBtn}
        </div>
        <Handle type="source" position={sourcePos} className="w-2 h-2 border-2 border-surface-container-lowest bg-outline" />
      </>
    );
  }

  // ============================================================
  // VARIANT: NAME CARD
  // Large text name at center, role in small caps below, no avatar
  // ============================================================
  if (nodeVariant === 'name-card') {
    return (
      <>
        {toolbar}
        <Handle type="target" position={targetPos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
        <div
          style={{ borderColor: dynamicBorderColor, borderWidth: '1px', borderStyle: theme.nodeBorderStyle, borderRadius: `${theme.nodeBorderRadius}px`, backgroundColor: dynamicBgColor }}
          className={`relative flex flex-col items-start cursor-pointer transition-all duration-200 px-5 py-4 min-w-[200px] max-w-[260px] gap-1 ${getPresetClasses()}`}
          onClick={openEmployeeDrawer}
        >
          <span className="font-headline font-extrabold line-clamp-1 leading-tight" style={{ color: nameColor, fontSize: `${16 * textScale}px` }}>
            {data.personName || data.roleTitle}
          </span>
          <span className="font-body uppercase tracking-widest line-clamp-1 opacity-70" style={{ color: roleColor, fontSize: `${9 * textScale}px` }}>
            {data.roleTitle}
          </span>
          {data.department && (
            <span className="mt-1 inline-flex items-center rounded px-1.5 py-0.5 font-bold uppercase tracking-widest" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${8 * textScale}px` }}>
              {data.department}
            </span>
          )}
          {data.totalTeam > 0 && (
            <div className="absolute -top-2 -right-2 font-bold px-2 py-0.5 shadow-sm border border-surface-container-lowest rounded-full" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${10 * textScale}px` }}>
              +{data.totalTeam}
            </div>
          )}
          {collapseBtn}
        </div>
        <Handle type="source" position={sourcePos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
      </>
    );
  }

  // ============================================================
  // VARIANT: DEPARTMENT BLOCK
  // Wide flat card, bold left-side color stripe, dept as header
  // ============================================================
  if (nodeVariant === 'department-block') {
    const stripeColor = dynamicBorderColor;
    return (
      <>
        {toolbar}
        <Handle type="target" position={targetPos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
        <div
          style={{
            borderColor: dynamicBorderColor,
            borderWidth: '1px',
            borderStyle: theme.nodeBorderStyle,
            borderRadius: `${theme.nodeBorderRadius}px`,
            backgroundColor: dynamicBgColor,
          }}
          className={`relative flex flex-col cursor-pointer transition-all duration-200 min-w-[220px] max-w-[280px] overflow-visible ${getPresetClasses()}`}
          onClick={openEmployeeDrawer}
        >
          {/* Inner clip: keeps rounded corners without clipping the team badge (sibling below) */}
          <div className="overflow-hidden" style={{ borderRadius: `${theme.nodeBorderRadius}px` }}>
            {/* Dept header stripe */}
            {data.department && (
              <div style={{ backgroundColor: stripeColor }} className="px-3 py-1">
                <span className="font-headline font-bold uppercase tracking-widest text-white" style={{ fontSize: `${9 * textScale}px` }}>
                  {data.department}
                </span>
              </div>
            )}
            {/* Main body */}
            <div className="flex items-center gap-2 px-3 py-2">
              <div style={{ borderRadius: avatarRadius, backgroundColor: avatarBgColor, width: 32, height: 32 }} className="flex items-center justify-center overflow-hidden shrink-0">
                {data.avatarUrl ? (
                  <img src={data.avatarUrl} alt={data.personName || ''} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-headline font-bold" style={{ color: nameColor, fontSize: '11px' }}>
                    {getInitials(data.personName || data.roleTitle)}
                  </span>
                )}
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                {data.personName && (
                  <span className="font-headline font-bold line-clamp-1" style={{ color: nameColor, fontSize: `${13 * textScale}px` }}>{data.personName}</span>
                )}
                <span className="font-body line-clamp-1 opacity-80" style={{ color: roleColor, fontSize: `${11 * textScale}px` }}>{data.roleTitle}</span>
              </div>
            </div>
          </div>
          {data.totalTeam > 0 && (
            <div className="absolute -top-2 -right-2 z-[1] font-bold px-2 py-0.5 shadow-sm border border-surface-container-lowest rounded-full" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${10 * textScale}px` }}>
              +{data.totalTeam}
            </div>
          )}
          {collapseBtn}
        </div>
        <Handle type="source" position={sourcePos} className="w-3 h-3 border-2 border-surface-container-lowest bg-outline" />
      </>
    );
  }

  // ============================================================
  // VARIANT: STANDARD (original)
  // ============================================================
  const dynamicStyle = {
    backgroundColor: dynamicBgColor,
    borderColor: dynamicBorderColor,
    color: nameColor,
    borderWidth: theme.nodePreset === 'brutalist' ? '2px' : '1px',
    borderStyle: theme.nodeBorderStyle,
    borderRadius: `${theme.nodeBorderRadius}px`
  };

  return (
    <>
      {toolbar}
      <div
        style={dynamicStyle}
        onClick={openEmployeeDrawer}
        className={`relative flex items-center cursor-pointer transition-all duration-200 ${getPresetClasses()} ${theme.nodeLayout === 'compact' ? 'px-3 py-2 min-w-[180px] gap-2' : 'px-4 py-3 min-w-[240px] max-w-[280px] gap-3'}`}
      >
        <Handle type="target" position={targetPos} className={`w-3 h-3 border-2 border-surface-container-lowest ${theme.nodePreset === 'brutalist' ? 'bg-[#131b2e] rounded-none' : 'bg-outline'}`} />

        {/* Avatar */}
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden ${theme.nodeLayout === 'compact' ? 'h-8 w-8' : 'h-10 w-10'}`}
          style={{ borderRadius: avatarRadius, backgroundColor: avatarBgColor, color: nameColor, boxShadow: data.isManager ? `0 0 0 2px ${dynamicBorderColor}` : 'none' }}
        >
          {data.avatarUrl ? (
            <img src={data.avatarUrl} alt={data.personName || ''} className="w-full h-full object-cover" />
          ) : (
            <span className="font-headline font-bold text-sm tracking-wider" style={{ fontSize: `${14 * textScale}px` }}>
              {getInitials(data.personName || data.roleTitle)}
            </span>
          )}
        </div>

        {/* Text */}
        <div className="flex flex-col flex-1 pr-2">
          {theme.nodeLayout !== 'compact' && (
            <span className="font-headline font-bold leading-tight line-clamp-1" style={{ color: roleColor, fontSize: `${15 * textScale}px` }}>
              {data.roleTitle}
            </span>
          )}
          {data.personName && (
            <span className={`font-body font-semibold line-clamp-1 mt-0.5 ${theme.nodeLayout === 'compact' ? 'opacity-100' : 'opacity-80'}`} style={{ color: nameColor, fontSize: `${(theme.nodeLayout === 'compact' ? 14 : 12) * textScale}px` }}>
              {data.personName}
            </span>
          )}
          {theme.nodeLayout === 'detailed' && data.department && (
            <span className="mt-2 inline-flex w-fit items-center rounded-md px-2 py-0.5 font-bold uppercase tracking-widest" style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${10 * textScale}px` }}>
              {data.department}
            </span>
          )}
        </div>

        {/* Team size badge */}
        {data.totalTeam > 0 && theme.nodeLayout !== 'compact' && (
          <div className={`absolute -top-2 -right-2 font-bold px-2 py-0.5 shadow-sm border border-surface-container-lowest ${theme.nodePreset === 'brutalist' ? 'rounded-none border-[#131b2e]' : 'rounded-full'}`} style={{ backgroundColor: theme.badgeColor, color: theme.badgeTextColor, fontSize: `${10 * textScale}px` }}>
            +{data.totalTeam}
          </div>
        )}

        <Handle type="source" position={sourcePos} className={`w-3 h-3 border-2 border-surface-container-lowest ${theme.nodePreset === 'brutalist' ? 'bg-[#131b2e] rounded-none' : 'bg-outline'}`} />
        {collapseBtn}
      </div>
    </>
  );
}
