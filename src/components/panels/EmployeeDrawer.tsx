import { useOrgStore } from '@/store/orgStore';
import { useReactFlow } from '@xyflow/react';

export function EmployeeDrawer() {
  const viewingEmployeeId = useOrgStore((state) => state.viewingEmployeeId);
  const setViewingEmployeeId = useOrgStore((state) => state.setViewingEmployeeId);
  const setEditingEmployeeId = useOrgStore((state) => state.setEditingEmployeeId);
  const rawData = useOrgStore((state) => state.rawData);
  const nodes = useOrgStore((state) => state.nodes);
  const { setCenter } = useReactFlow();

  if (!viewingEmployeeId) return null;

  const employee = rawData.find(e => e.id === viewingEmployeeId);
  if (!employee) return null;

  const directReports = rawData.filter(e => e.parentId === employee.id);

  const getInitials = (name?: string) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleNavigateToReport = (id: string) => {
    const targetNode = nodes.find(n => n.id === id);
    if (targetNode) {
      setCenter(targetNode.position.x + 120, targetNode.position.y + 60, { zoom: 1.2, duration: 800 });
      setViewingEmployeeId(id);
    }
  };

  return (
    <div className="absolute top-0 right-0 bottom-0 w-[400px] bg-surface z-40 border-l border-outline-variant/20 shadow-2xl flex flex-col transform transition-transform animate-in slide-in-from-right duration-300 pointer-events-auto">
      {/* Header / Close Button */}
      <div className="flex justify-end p-4 pb-0">
        <button 
          onClick={() => setViewingEmployeeId(null)}
          className="w-8 h-8 flex items-center justify-center bg-surface-container-low hover:bg-surface-container-high rounded-full text-on-surface-variant transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Profile Content */}
      <div className="px-6 pb-6 pt-2 flex-1 overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <div className="w-24 h-24 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
            {employee.avatarUrl ? (
              <img src={employee.avatarUrl} alt={employee.personName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-primary-container text-on-primary-container flex flex-col items-center justify-center">
                <span className="font-headline font-bold text-2xl">{getInitials(employee.personName || employee.roleTitle)}</span>
              </div>
            )}
          </div>
          <button 
            onClick={() => setEditingEmployeeId(employee.id)}
            className="flex items-center gap-2 px-4 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-lg font-headline font-bold text-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">edit</span>
            Edit
          </button>
        </div>

        <div className="space-y-1 mb-6">
          <h2 className="font-headline font-bold text-2xl text-on-surface">{employee.personName || 'Unnamed'}</h2>
          <p className="font-headline font-bold text-primary">{employee.roleTitle}</p>
          {employee.department && (
            <span className="inline-block px-2.5 py-1 mt-2 bg-secondary-container text-on-secondary-container rounded-md text-[10px] uppercase tracking-widest font-bold">
              {employee.department}
            </span>
          )}
        </div>

        <div className="space-y-6">
          {/* Contact Details */}
          <div className="space-y-4 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/20">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">contact_mail</span>
              Contact Info
            </h4>
            
            <div className="flex items-center gap-3 text-sm font-body text-on-surface">
              <span className="material-symbols-outlined text-on-surface-variant/50 text-[18px]">mail</span>
              <a href={`mailto:${employee.email || ''}`} className="hover:text-primary transition-colors cursor-pointer break-all">
                {employee.email || <span className="text-on-surface-variant/40 italic">No email provided</span>}
              </a>
            </div>
            
            <div className="flex items-center gap-3 text-sm font-body text-on-surface">
              <span className="material-symbols-outlined text-on-surface-variant/50 text-[18px]">call</span>
              <a href={`tel:${employee.phone || ''}`} className="hover:text-primary transition-colors cursor-pointer">
                {employee.phone || <span className="text-on-surface-variant/40 italic">No phone provided</span>}
              </a>
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">person_book</span>
              About
            </h4>
            <p className="font-body text-sm text-on-surface-variant leading-relaxed">
              {employee.bio || <span className="italic opacity-60">No additional details have been added for this employee.</span>}
            </p>
          </div>

          {/* Direct Reports */}
          <div className="space-y-3 pt-4 border-t border-outline-variant/10">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">groups</span>
                Direct Reports
              </span>
              <span className="bg-surface-container-high px-2 py-0.5 rounded-full text-on-surface">{directReports.length}</span>
            </h4>

            {directReports.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {directReports.map(report => (
                  <button
                    key={report.id}
                    onClick={() => handleNavigateToReport(report.id)}
                    className="flex items-center gap-3 p-3 bg-surface-container-lowest border border-outline-variant/20 rounded-xl hover:bg-surface-container-low hover:border-primary/30 transition-all text-left group active:scale-[0.98]"
                  >
                    <div className="w-10 h-10 rounded-full bg-surface-container-high overflow-hidden shrink-0 flex items-center justify-center">
                      {report.avatarUrl ? (
                        <img src={report.avatarUrl} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <span className="font-headline font-bold text-xs">{getInitials(report.personName || report.roleTitle)}</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="font-headline font-bold text-sm text-on-surface truncate group-hover:text-primary transition-colors">{report.personName || 'Unnamed'}</p>
                      <p className="font-body text-xs text-on-surface-variant truncate">{report.roleTitle}</p>
                    </div>
                    <span className="material-symbols-outlined text-on-surface-variant/30 group-hover:text-primary/70 transition-colors">chevron_right</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/10 text-center flex flex-col items-center justify-center gap-2">
                <span className="material-symbols-outlined text-on-surface-variant/30 text-3xl">nature_people</span>
                <p className="text-xs font-body text-on-surface-variant">No direct reports assigned.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
