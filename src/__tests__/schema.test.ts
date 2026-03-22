import { describe, it, expect } from 'vitest';
import * as z from 'zod';

// Replicate the security-hardened schema from AddEmployeeModal for testing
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

describe('employeeSchema', () => {
  describe('valid data', () => {
    it('accepts valid data with all fields', () => {
      const data = {
        roleTitle: 'Lead Designer',
        personName: 'Jane Doe',
        department: 'Design',
        avatarUrl: 'https://example.com/avatar.jpg',
        email: 'jane@example.com',
        phone: '+1 555 1234',
        bio: 'Experienced designer',
        parentId: '1',
      };
      const result = employeeSchema.parse(data);
      expect(result).toEqual(data);
    });

    it('accepts valid data with only required fields', () => {
      const data = { roleTitle: 'Developer' };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toBe('Developer');
      expect(result.personName).toBeUndefined();
    });

    it('accepts empty string for avatarUrl', () => {
      const data = { roleTitle: 'Manager', avatarUrl: '' };
      const result = employeeSchema.parse(data);
      expect(result.avatarUrl).toBe('');
    });

    it('accepts undefined for optional fields', () => {
      const data = { roleTitle: 'Engineer' };
      const result = employeeSchema.parse(data);
      expect(result).toBeDefined();
    });
  });

  describe('roleTitle validation', () => {
    it('rejects missing roleTitle', () => {
      const data = { personName: 'Jane' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects empty roleTitle', () => {
      const data = { roleTitle: '' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects roleTitle with less than 2 characters', () => {
      const data = { roleTitle: 'A' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects roleTitle over 100 characters', () => {
      const data = { roleTitle: 'A'.repeat(101) };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('accepts roleTitle with exactly 2 characters', () => {
      const data = { roleTitle: 'AB' };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toBe('AB');
    });

    it('accepts roleTitle with exactly 100 characters', () => {
      const data = { roleTitle: 'A'.repeat(100) };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toHaveLength(100);
    });

    it('returns correct error message for short roleTitle', () => {
      const data = { roleTitle: 'X' };
      try {
        employeeSchema.parse(data);
      } catch (e) {
        const error = e as z.ZodError;
        expect(error.issues[0].message).toBe('Role title is required');
      }
    });
  });

  describe('avatarUrl validation', () => {
    it('rejects invalid URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'not-a-url' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects URL without protocol', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'example.com/image.png' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects javascript: protocol', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'javascript:alert(1)' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects data: protocol', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'data:text/html,<script>alert(1)</script>' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('accepts valid HTTP URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'http://example.com/avatar.png' };
      const result = employeeSchema.parse(data);
      expect(result.avatarUrl).toBe('http://example.com/avatar.png');
    });

    it('accepts valid HTTPS URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'https://example.com/avatar.png' };
      const result = employeeSchema.parse(data);
      expect(result.avatarUrl).toBe('https://example.com/avatar.png');
    });

    it('rejects Google Drive preview URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'https://drive.google.com/file/d/FILE_ID/view?usp=sharing' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects OneDrive short preview URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'https://1drv.ms/u/s!example' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('accepts Google Drive direct download URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'https://drive.google.com/uc?export=download&id=FILE_ID' };
      const result = employeeSchema.parse(data);
      expect(result.avatarUrl).toBe('https://drive.google.com/uc?export=download&id=FILE_ID');
    });

    it('returns correct error for non-HTTP URL', () => {
      const data = { roleTitle: 'Dev', avatarUrl: 'javascript:alert(1)' };
      try {
        employeeSchema.parse(data);
      } catch (e) {
        const error = e as z.ZodError;
        const messages = error.issues.map(i => i.message);
        expect(messages).toContain('Only HTTP(S) URLs are allowed');
      }
    });
  });

  describe('phone validation', () => {
    it('accepts valid phone formats', () => {
      const valid = ['+1 555 1234', '+44 20 7946 0958', '555-1234', '(555) 123-4567', '+1234567890'];
      valid.forEach(phone => {
        const result = employeeSchema.safeParse({ roleTitle: 'Dev', phone });
        expect(result.success).toBe(true);
      });
    });

    it('rejects phone with invalid characters', () => {
      const data = { roleTitle: 'Dev', phone: 'abc<script>' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('rejects phone over 20 characters', () => {
      const data = { roleTitle: 'Dev', phone: '+123456789012345678901' };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });

    it('accepts empty phone', () => {
      const data = { roleTitle: 'Dev', phone: undefined };
      const result = employeeSchema.parse(data);
      expect(result.phone).toBeUndefined();
    });
  });

  describe('bio validation', () => {
    it('accepts bio under 500 characters', () => {
      const data = { roleTitle: 'Dev', bio: 'A short bio' };
      const result = employeeSchema.parse(data);
      expect(result.bio).toBe('A short bio');
    });

    it('rejects bio over 500 characters', () => {
      const data = { roleTitle: 'Dev', bio: 'A'.repeat(501) };
      expect(() => employeeSchema.parse(data)).toThrow(z.ZodError);
    });
  });

  describe('safeParse', () => {
    it('returns success:true for valid data', () => {
      const result = employeeSchema.safeParse({ roleTitle: 'Engineer' });
      expect(result.success).toBe(true);
    });

    it('returns success:false with errors for invalid data', () => {
      const result = employeeSchema.safeParse({ roleTitle: '' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toHaveLength(1);
        expect(result.error.issues[0].path).toEqual(['roleTitle']);
      }
    });

    it('returns multiple errors for multiple invalid fields', () => {
      const result = employeeSchema.safeParse({ roleTitle: 'A', avatarUrl: 'bad' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe('edge cases', () => {
    it('handles whitespace-only roleTitle', () => {
      const data = { roleTitle: '  ' };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toBe('  ');
    });

    it('handles special characters in roleTitle', () => {
      const data = { roleTitle: 'C++ Developer' };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toBe('C++ Developer');
    });

    it('handles unicode in fields', () => {
      const data = {
        roleTitle: 'Développeur',
        personName: 'José García',
      };
      const result = employeeSchema.parse(data);
      expect(result.roleTitle).toBe('Développeur');
      expect(result.personName).toBe('José García');
    });
  });
});
