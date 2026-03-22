export type ThemeSettings = {
  brandColors: string[];
  colorMode: 'light' | 'dark' | 'dynamic';
  nodeBgColor: string;
  nodeBorderStyle: 'solid' | 'dashed';
  nodeBorderRadius: number;
  edgeCornerStyle: 'step' | 'smoothstep' | 'straight';
  edgeThickness: number;
  edgeColor: string;
  nodeLayout: 'compact' | 'standard' | 'detailed';
  nodePreset: 'flat' | 'elevated' | 'brutalist';
  nodeVariant: 'standard' | 'photo-focus' | 'compact-pill' | 'name-card' | 'department-block';
  avatarShape: 'circle' | 'square' | 'rounded';
  fontSize: 'small' | 'medium' | 'large';
  nameColor: string;
  roleColor: string;
  badgeColor: string;
  badgeTextColor: string;
  edgeAnimated: boolean;
  nodeBorderColor: string;
  colorByDepartment: boolean;
  departmentColors: Record<string, string>;
};

export const defaultTheme: ThemeSettings = {
  brandColors: ['#244256', '#ebf6ff', '#d8eefd', '#448db3', '#b4dbfd'],
  colorMode: 'dynamic',
  departmentColors: {},
  nodeBgColor: '#ffffff',
  nodeBorderStyle: 'solid',
  nodeBorderRadius: 12,
  edgeCornerStyle: 'smoothstep',
  edgeThickness: 2,
  edgeColor: '#94a3b8',
  nodeLayout: 'standard',
  nodePreset: 'elevated',
  nodeVariant: 'standard',
  avatarShape: 'circle',
  fontSize: 'medium',
  nameColor: '#191c1e',
  roleColor: '#45464d',
  badgeColor: '#d5e3fd',
  badgeTextColor: '#0d1c2f',
  edgeAnimated: true,
  nodeBorderColor: '#c6c6cd',
  colorByDepartment: false,
};
