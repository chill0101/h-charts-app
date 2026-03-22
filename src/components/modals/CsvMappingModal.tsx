import { useEffect, useState } from 'react';
import { EmployeeData } from '../nodes/utils';

// Helper for parsing clean strings
const MAX_STRING_LENGTH = 200;
const isHttpUrl = (url: string) => /^https?:\/\//i.test(url);
const sanitizeString = (val: unknown, maxLen = MAX_STRING_LENGTH): string | undefined => {
  if (!val || typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed || undefined;
};
const sanitizeAvatarUrl = (val: unknown): string | undefined => {
  if (!val || typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return isHttpUrl(trimmed) ? trimmed.slice(0, 500) : undefined;
};

// Normalization for fuzzy matching
const normalize = (s: string) => 
  s.toLowerCase()
   .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
   .replace(/[^a-z0-9]/g, ""); // remove spaces, characters

// Our master dictionary of expected aliases
const ALIASES: Record<keyof EmployeeData, string[]> = {
  id: ['id', 'identificador', 'cedula', 'dni', 'codigo', 'numero', 'empleadoid', 'legajo', 'employee_id'],
  parentId: ['parentid', 'manager', 'jefe', 'lider', 'supervisor', 'reporta', 'reportaa', 'reportsto', 'managerid', 'jefeid', 'liderid', 'lider_id', 'reporta_a', 'leader_id', 'lider_nombre', 'leader_name'],
  roleTitle: ['role', 'rol', 'title', 'titulo', 'posicion', 'puesto', 'cargo', 'seniority', 'jobtitle', 'job_title'],
  personName: ['name', 'nombre', 'nombrecompleto', 'empleado', 'persona', 'fullname', 'nombre_y_apellido', 'nombreapellido', 'full_name'],
  department: ['department', 'departamento', 'dept', 'area', 'sector', 'gerencia', 'equipo', 'team', 'seccion'],
  avatarUrl: ['avatar', 'image', 'imagen', 'picture', 'foto', 'photo', 'fotografia', 'urlfoto', 'url', 'foto_url', 'avatar_url', 'photo_url'],
  email: ['email', 'email', 'correo', 'mail', 'correoelectronico'],
  phone: ['phone', 'telefono', 'tel', 'celular', 'mobile', 'cel'],
  bio: ['bio', 'biography', 'biografia', 'descripcion', 'about', 'notas', 'acercade']
};

const REQUIRED_FIELDS: Array<keyof EmployeeData> = ['id', 'parentId', 'personName', 'roleTitle'];

const FIELD_LABELS: Record<keyof EmployeeData, string> = {
  id: 'ID (Obligatorio)',
  parentId: 'Reporta A (Obligatorio)',
  personName: 'Nombre del Empleado (Obligatorio)',
  roleTitle: 'Puesto / Cargo (Obligatorio)',
  department: 'Departamento / Área',
  email: 'Correo Electrónico',
  phone: 'Teléfono',
  avatarUrl: 'Foto (URL)',
  bio: 'Biografía / Notas'
};

interface CsvMappingModalProps {
  isOpen: boolean;
  onClose: () => void;
  headers: string[];
  rows: any[];
  onConfirm: (data: EmployeeData[]) => void;
}

export function CsvMappingModal({ isOpen, onClose, headers, rows, onConfirm }: CsvMappingModalProps) {
  const [mapping, setMapping] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && headers.length > 0) {
      const initialMapping: Record<string, string> = {};
      
      for (const [field, aliases] of Object.entries(ALIASES)) {
        const normalizedAliases = aliases.map(normalize);
        const match = headers.find(h => normalizedAliases.includes(normalize(h)));
        if (match) {
          initialMapping[field] = match;
        } else {
          initialMapping[field] = '';
        }
      }
      setMapping(initialMapping);
    }
  }, [isOpen, headers]);

  if (!isOpen) return null;

  const handleOverride = (field: string, header: string) => {
    setMapping(prev => ({ ...prev, [field]: header }));
  };

  const handleApply = () => {
    const missingRequired = REQUIRED_FIELDS.filter(field => !mapping[field]);
    if (missingRequired.length > 0) {
       alert('Completa los campos obligatorios: ID, Reporta A, Nombre y Puesto.');
       return;
    }

    const data: EmployeeData[] = rows
      .map((row: any): EmployeeData | null => {
        const getId = () => mapping.id && row[mapping.id] ? String(row[mapping.id]) : undefined;
        const idVal = getId();
        if (!idVal || !idVal.trim()) return null; // ID is universally required

        const parentVal = mapping.parentId && row[mapping.parentId] ? String(row[mapping.parentId]) : undefined;
        const personNameVal = sanitizeString(mapping.personName ? row[mapping.personName] : undefined);
        const roleTitleVal = sanitizeString(mapping.roleTitle ? row[mapping.roleTitle] : undefined);
        if (!personNameVal || !roleTitleVal) return null;

        return {
          id: idVal.trim().slice(0, 50),
          parentId: parentVal ? parentVal.trim().slice(0, 50) : null,
          roleTitle: roleTitleVal,
          personName: personNameVal,
          department: sanitizeString(mapping.department ? row[mapping.department] : undefined, 50),
          avatarUrl: sanitizeAvatarUrl(mapping.avatarUrl ? row[mapping.avatarUrl] : undefined),
          email: sanitizeString(mapping.email ? row[mapping.email] : undefined, 254),
          phone: sanitizeString(mapping.phone ? row[mapping.phone] : undefined, 20),
          bio: sanitizeString(mapping.bio ? row[mapping.bio] : undefined, 500),
        };
      })
      .filter((e): e is EmployeeData => e !== null);

    if (data.length === 0) {
      alert('No se encontraron filas validas. Revisa que cada fila tenga ID, Reporta A, Nombre y Puesto.');
      return;
    }

    onConfirm(data);
  };

  return (
    <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-[100] flex justify-center items-center p-4">
      <div className="bg-surface border border-outline-variant/30 rounded-3xl p-8 max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-12 h-12 bg-primary-container text-on-primary-container rounded-xl flex items-center justify-center shadow-inner">
            <span className="material-symbols-outlined text-[24px]">rule_settings</span>
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-headline font-extrabold text-on-surface">Revisar Importación CSV</h2>
            <p className="text-sm font-body text-on-surface-variant flex items-center gap-2">
              <span>El sistema valido automaticamente las columnas. Revisa y asocia si algo falta.</span>
            </p>
            <p className="text-xs font-body text-on-surface-variant/90 mt-1">
              Variantes comunes: id,nombre_y_apellido,puesto,departamento,lider_id,lider_nombre,foto_url
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-container-high rounded-full transition-colors text-on-surface-variant">
             <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="mt-6 flex-1 overflow-y-auto pr-2 space-y-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 sticky top-0 bg-surface z-10 py-2 border-b border-outline-variant/20">
            <span className="font-headline font-bold text-xs text-on-surface-variant uppercase tracking-wider">Campo en la App</span>
            <span className="font-headline font-bold text-xs text-primary uppercase tracking-wider">Columna en tu CSV</span>
          </div>

          {(Object.keys(ALIASES) as Array<keyof EmployeeData>).map(field => {
         const isRequired = REQUIRED_FIELDS.includes(field);
             return (
               <div key={field} className="flex items-center gap-6 p-3 rounded-xl hover:bg-surface-container-lowest border border-transparent hover:border-outline-variant/20 transition-all">
                 <div className="w-1/2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                      {field === 'id' ? 'badge' : 
                       field === 'parentId' ? 'account_tree' : 
                       field === 'roleTitle' ? 'work' : 
                       field === 'personName' ? 'person' : 
                       field === 'department' ? 'domain' : 
                       field === 'email' ? 'mail' : 
                       field === 'phone' ? 'call' : 
                       field === 'avatarUrl' ? 'image' : 'notes'}
                    </span>
                    <span className={`font-headline text-sm ${isRequired ? 'font-bold text-on-surface' : 'text-on-surface-variant font-medium'}`}>
                      {FIELD_LABELS[field]}
                    </span>
                 </div>
                 <div className="w-1/2">
                   <select 
                     value={mapping[field] || ''}
                     onChange={e => handleOverride(field, e.target.value)}
                     className={`w-full bg-surface-container-low border ${isRequired && !mapping[field] ? 'border-error ring-1 ring-error/50' : 'border-outline-variant/40 focus:border-primary focus:ring-1 focus:ring-primary'} rounded-lg px-3 py-2 outline-none text-sm font-body text-on-surface transition-all appearance-none cursor-pointer`}
                     style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' height='24' viewBox='0 -960 960 960' width='24'%3E%3Cpath fill='%2364748b' d='M480-360 280-560h400L480-360Z'/%3E%3C/svg%3E")`,
                        backgroundPosition: 'right 8px center',
                        backgroundRepeat: 'no-repeat',
                        paddingRight: '32px'
                     }}
                   >
                     <option value="">-- No Importar --</option>
                     {headers.map(h => (
                       <option key={h} value={h}>{h}</option>
                     ))}
                   </select>
                 </div>
               </div>
             );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-outline-variant/20 flex items-center justify-between shrink-0">
          <p className="text-xs font-body text-on-surface-variant">
            Se importarán <strong className="text-on-surface">{rows.length}</strong> empleados.
          </p>
          <div className="flex gap-3">
             <button
               onClick={onClose}
               className="px-5 py-2.5 rounded-xl font-headline font-bold text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all"
             >
               Cancelar
             </button>
             <button
               onClick={handleApply}
               disabled={REQUIRED_FIELDS.some(field => !mapping[field])}
               className="px-6 py-2.5 rounded-xl font-headline font-bold text-sm bg-primary text-on-primary shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
             >
               <span className="material-symbols-outlined text-[18px]">publish</span>
               Importar Datos
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
