import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useOrgStore } from '@/store/orgStore';

const isHttpUrl = (url: string) => /^https?:\/\//i.test(url);

const isLikelyCloudPreviewUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (host === 'drive.google.com') {
      const isDirectDownload = path.includes('/uc') && parsed.searchParams.get('export') === 'download';
      return !isDirectDownload;
    }

    if (host === '1drv.ms') {
      return true;
    }

    if (host.endsWith('onedrive.live.com')) {
      return parsed.searchParams.get('download') !== '1';
    }

    return false;
  } catch {
    return false;
  }
};

const employeeSchema = z.object({
  roleTitle: z.string().min(2, 'Role title is required').max(100, 'Max 100 characters'),
  personName: z.string().max(100, 'Max 100 characters').optional(),
  department: z.string().max(50, 'Max 50 characters').optional(),
  avatarUrl: z.string()
    .url('Must be a valid URL')
    .refine(isHttpUrl, 'Only HTTP(S) URLs are allowed')
    .refine((url) => !isLikelyCloudPreviewUrl(url), 'Google Drive/OneDrive: use a direct image URL (not preview link)')
    .optional()
    .or(z.literal('')),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().regex(/^\+?[\d\s\-()]{0,20}$/, 'Invalid phone format').optional(),
  bio: z.string().max(500, 'Max 500 characters').optional(),
  parentId: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

export function EditEmployeeModal() {
  const editingEmployeeId = useOrgStore((state) => state.editingEmployeeId);
  const setEditingEmployeeId = useOrgStore((state) => state.setEditingEmployeeId);
  const rawData = useOrgStore((state) => state.rawData);
  const updateEmployee = useOrgStore((state) => state.updateEmployee);

  const employee = editingEmployeeId ? rawData.find(e => e.id === editingEmployeeId) : null;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      roleTitle: '',
      personName: '',
    }
  });

  useEffect(() => {
    if (employee) {
      reset({
        roleTitle: employee.roleTitle,
        personName: employee.personName || '',
        department: employee.department || '',
        avatarUrl: employee.avatarUrl || '',
        email: employee.email || '',
        phone: employee.phone || '',
        bio: employee.bio || '',
        parentId: employee.parentId || 'none',
      });
    }
  }, [employee, reset]);

  if (!editingEmployeeId || !employee) return null;

  const onSubmit = (data: EmployeeFormValues) => {
    updateEmployee(editingEmployeeId, {
      roleTitle: data.roleTitle,
      personName: data.personName || undefined,
      department: data.department || undefined,
      avatarUrl: data.avatarUrl || undefined,
      email: data.email || undefined,
      phone: data.phone || undefined,
      bio: data.bio || undefined,
      parentId: data.parentId === 'none' ? null : (data.parentId || null),
    });
    setEditingEmployeeId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm">
      <div className="bg-surface-container-lowest rounded-2xl shadow-xl w-full max-w-md border border-outline-variant/20 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50">
          <h2 className="text-lg font-headline font-bold text-on-surface">Edit Node</h2>
          <button 
            onClick={() => setEditingEmployeeId(null)}
            className="text-on-surface-variant hover:text-on-surface transition-colors p-1 rounded-md hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Role Title</label>
              <input
                {...register('roleTitle')}
                maxLength={100}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-headline font-bold"
                placeholder="e.g. Lead Designer"
              />
              {errors.roleTitle && <p className="text-error font-body text-xs mt-1">{errors.roleTitle.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Person Name (Optional)</label>
              <input
                {...register('personName')}
                maxLength={100}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body"
                placeholder="e.g. Jane Doe"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Department</label>
              <input
                {...register('department')}
                maxLength={50}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body"
                placeholder="e.g. Engineering"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Avatar URL</label>
              <input 
                {...register('avatarUrl')}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body"
                placeholder="https://..."
              />
              {errors.avatarUrl && <p className="text-error font-body text-xs mt-1">{errors.avatarUrl.message}</p>}
              <p className="text-[11px] font-body text-on-surface-variant mt-2 leading-relaxed">
                Tip: Use a direct image URL. Drive/OneDrive preview links usually fail.
                <br />
                Drive direct: https://drive.google.com/uc?export=download&id=FILE_ID
                <br />
                OneDrive direct: use a link that serves the image file directly.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Email</label>
                <input 
                  {...register('email')}
                  className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body"
                  placeholder="e.g. user@company.com"
                />
                {errors.email && <p className="text-error font-body text-xs mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Phone</label>
                <input
                  {...register('phone')}
                  maxLength={20}
                  className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body"
                  placeholder="e.g. +1 555 1234"
                />
                {errors.phone && <p className="text-error font-body text-xs mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Bio</label>
              <textarea
                {...register('bio')}
                maxLength={500}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-body min-h-[60px]"
                placeholder="Brief overview..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">Reports To (Manager)</label>
              <select 
                {...register('parentId')}
                className="w-full px-4 py-3 border border-outline-variant/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface-container-lowest text-on-surface font-headline font-bold"
              >
                <option value="none">-- No Manager (Root) --</option>
                {rawData.filter(e => e.id !== editingEmployeeId).map(e => (
                  <option key={e.id} value={e.id}>{e.personName || e.roleTitle} ({e.roleTitle})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3 border-t border-outline-variant/10 pt-6">
            <button 
              type="button"
              onClick={() => setEditingEmployeeId(null)}
              className="px-5 py-2.5 rounded-lg text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface transition-colors font-headline font-bold text-sm"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-6 py-2.5 bg-primary text-on-primary rounded-lg shadow-sm hover:shadow-md active:scale-[0.98] transition-all font-headline font-bold text-sm"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
