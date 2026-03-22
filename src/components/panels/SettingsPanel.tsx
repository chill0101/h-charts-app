import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { useOrgStore } from '@/store/orgStore';
import { LayoutDirection, EmployeeData } from '../nodes/utils';
import { UploadCloud, LayoutTemplate } from 'lucide-react';
import { Panel, useReactFlow, getViewportForBounds } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';

import pptxgen from 'pptxgenjs';
import { CsvMappingModal } from '../modals/CsvMappingModal';

export function SettingsPanel() {
  const setRawData = useOrgStore((state) => state.setRawData);
  const layoutDirection = useOrgStore((state) => state.layoutDirection);
  const setLayoutDirection = useOrgStore((state) => state.setLayoutDirection);
  const nodes = useOrgStore((state) => state.nodes);

  const [pendingCsv, setPendingCsv] = useState<{ headers: string[], rows: any[] } | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const { getNodes, getNodesBounds } = useReactFlow();

  const MAX_CSV_ROWS = 2000;

  // Helper function to preload remote images to data URLs using our proxy
  const preloadImagesToDataUrls = useCallback(async (reactFlowEl: HTMLElement): Promise<Array<{ img: HTMLImageElement; src: string }>> => {
    const imgs = reactFlowEl.querySelectorAll('img[src^="http"]') as NodeListOf<HTMLImageElement>;
    const orig: Array<{ img: HTMLImageElement; src: string }> = [];
    
    await Promise.allSettled(
      Array.from(imgs).map(async (img) => {
        try {
          // Use our proxy to bypass CORS
          const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(img.src)}`;
          const res = await fetch(proxyUrl);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          
          const blob = await res.blob();
          const url = await new Promise<string>((ok) => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth || 48;
            c.height = img.naturalHeight || 48;
            const ctx = c.getContext('2d')!;
            const b64 = document.createElement('img');
            b64.onload = () => { ctx.drawImage(b64, 0, 0); ok(c.toDataURL('image/png')); };
            b64.onerror = () => ok('');
            b64.src = URL.createObjectURL(blob);
          });
          
          if (url) { 
            orig.push({ img, src: img.src }); 
            img.src = url; 
          }
        } catch (error) {
          console.warn('Failed to preload image:', img.src, error);
          /* skip */
        }
      })
    );
    
    return orig;
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        preview: MAX_CSV_ROWS,
        complete: (results) => {
          if (!results.data || results.data.length === 0) return;
          const headers = results.meta.fields || Object.keys(results.data[0] as Record<string, unknown>);
          setPendingCsv({ headers, rows: results.data });
        },
      });
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1 
  });

  const downloadImage = async () => {
    const nodesBounds = getNodesBounds(getNodes());
    if (!nodesBounds || nodesBounds.width <= 0 || nodesBounds.height <= 0) return;

    const viewport = getViewportForBounds(nodesBounds, nodesBounds.width, nodesBounds.height, 0.5, 2, 0);
    const reactFlowEl = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!reactFlowEl) return;

    // Preload remote images to data URLs to bypass CORS using our proxy
    const orig = await preloadImagesToDataUrls(reactFlowEl);

    try {
      const dataUrl = await toPng(reactFlowEl, {
        backgroundColor: '#f8fafc',
        width: nodesBounds.width + 100,
        height: nodesBounds.height + 100,
        style: {
          width: `${nodesBounds.width}px`,
          height: `${nodesBounds.height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      });
      const a = document.createElement('a');
      a.setAttribute('download', 'h-chart-org.png');
      a.setAttribute('href', dataUrl);
      a.click();
    } finally {
      for (const { img, src } of orig) img.src = src;
    }
  };

  const downloadPdf = async () => {
    const allNodes = getNodes();
    if (allNodes.length === 0) {
      alert('No nodes to export.');
      return;
    }

    const nodesBounds = getNodesBounds(allNodes);
    if (!nodesBounds || nodesBounds.width <= 0 || nodesBounds.height <= 0) {
      alert('Could not determine chart bounds. Try zooming to fit first (Ctrl+Shift+H).');
      return;
    }

    const viewport = getViewportForBounds(nodesBounds, nodesBounds.width, nodesBounds.height, 0.5, 2, 0);
    const reactFlowEl = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!reactFlowEl) return;

    // Preload remote images to data URLs to bypass CORS using our proxy
    const orig = await preloadImagesToDataUrls(reactFlowEl);

    try {
      const dataUrl = await toPng(reactFlowEl, {
        backgroundColor: '#f8fafc',
        width: nodesBounds.width + 100,
        height: nodesBounds.height + 100,
        style: {
          width: `${nodesBounds.width}px`,
          height: `${nodesBounds.height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      });

      if (!dataUrl || dataUrl.length < 100) {
        throw new Error('Image capture failed');
      }

      const base64 = dataUrl.split(',')[1];
      const raw = atob(base64);
      const pngBytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) pngBytes[i] = raw.charCodeAt(i);

      const imgW = nodesBounds.width + 100;
      const imgH = nodesBounds.height + 100;
      const pdfDoc = await PDFDocument.create();
      const pngImage = await pdfDoc.embedPng(pngBytes);
      const page = pdfDoc.addPage([imgW, imgH]);
      page.drawImage(pngImage, { x: 0, y: 0, width: imgW, height: imgH });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes).buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'h-charts-org.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('PDF export failed:', err?.message || JSON.stringify(err), err?.stack);
      alert(`PDF export failed: ${err?.message || JSON.stringify(err)}`);
    } finally {
      for (const { img, src } of orig) img.src = src;
    }
  };

  const downloadPptx = () => {
    const nodes = getNodes();
    const orgState = useOrgStore.getState();
    const edges = orgState.edges;
    const theme = orgState.theme;
    const rawData = orgState.rawData;
    const bounds = getNodesBounds(nodes);
    const pres = new pptxgen();

    // --- Helpers ---
    const pxToInch = (px: number) => px / 96;
    const toHex = (colorString: string) => {
      if (!colorString) return 'FFFFFF';
      const c = colorString.replace('#', '').toUpperCase();
      return c.length === 6 ? c : 'FFFFFF';
    };
    const getInitials = (name?: string) => {
      if (!name) return '?';
      const parts = name.trim().split(' ');
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.slice(0, 2).toUpperCase();
    };
    const getContrastColor = (hex: string): string => {
      const c = hex.replace('#', '');
      const r = parseInt(c.slice(0, 2), 16);
      const g = parseInt(c.slice(2, 4), 16);
      const b = parseInt(c.slice(4, 6), 16);
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;
      return yiq >= 128 ? '191C1E' : 'FFFFFF';
    };

    const padding = 48;
    const totalWidthPx = bounds.width + padding * 2;
    const totalHeightPx = bounds.height + padding * 2;

    pres.defineLayout({
      name: 'CustomOrgChart',
      width: pxToInch(totalWidthPx),
      height: pxToInch(totalHeightPx),
    });
    pres.layout = 'CustomOrgChart';

    const slide = pres.addSlide();
    // No background color — transparent slide so the user's own PowerPoint theme shows through

    const getX = (px: number) => pxToInch(px - bounds.x + padding);
    const getY = (px: number) => pxToInch(px - bounds.y + padding);

    // --- Brand & department colors ---
    const brandColors = theme.brandColors || ['#4f46e5'];
    const bgColor = brandColors[0] || '#4f46e5';
    const borderColor = brandColors[2] || brandColors[0] || '#4f46e5';

    const getDepartmentColor = (dept?: string): string => {
      if (!dept) return bgColor;
      if (theme.departmentColors?.[dept]) return theme.departmentColors[dept];
      return bgColor;
    };

    // === 1. Draw Edges ===
    edges.forEach(edge => {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const targetNode = nodes.find(n => n.id === edge.target);
      if (!sourceNode || !targetNode) return;

      const sw = sourceNode.measured?.width || 240;
      const sh = sourceNode.measured?.height || 80;
      const tw = targetNode.measured?.width || 240;
      const th = targetNode.measured?.height || 80;

      const isTBDir = layoutDirection === 'TB' || layoutDirection === 'BT';

      const sx = getX(sourceNode.position.x + (isTBDir ? sw / 2 : sw));
      const sy = getY(sourceNode.position.y + (isTBDir ? sh : sh / 2));
      const tx = getX(targetNode.position.x + (isTBDir ? tw / 2 : 0));
      const ty = getY(targetNode.position.y + (isTBDir ? 0 : th / 2));

      const w = Math.max(Math.abs(tx - sx), 0.01);
      const h = Math.max(Math.abs(ty - sy), 0.01);
      const flipV = (sx < tx && sy > ty) || (sx > tx && sy < ty);

      slide.addShape(pres.ShapeType.line, {
        x: Math.min(sx, tx), y: Math.min(sy, ty), w, h,
        line: {
          color: toHex(theme.edgeColor),
          width: theme.edgeThickness * 0.75,
          dashType: theme.edgeCornerStyle === 'straight' ? 'solid' : 'dash'
        },
        flipV,
      });
    });

    // === 2. Draw Nodes ===
    nodes.forEach(node => {
      const wPx = node.measured?.width || 240;
      const hPx = node.measured?.height || 80;
      const x = getX(node.position.x);
      const y = getY(node.position.y);
      const w = pxToInch(wPx);
      const h = pxToInch(hPx);

      const employee = rawData.find(e => e.id === node.id);
      const dept = String(node.data.department || '');
      const cardBg = theme.colorByDepartment && dept ? getDepartmentColor(dept) : bgColor;
      const cardBgHex = toHex(cardBg);
      const textOnCard = getContrastColor(cardBg);
      const borderHex = theme.colorByDepartment && dept ? toHex(getDepartmentColor(dept)) : toHex(borderColor);

      // --- Card background ---
      const cornerRadius = Math.min(theme.nodeBorderRadius / (hPx * 2), 0.5);
      slide.addShape(pres.ShapeType.roundRect, {
        x, y, w, h,
        rectRadius: cornerRadius,
        fill: { color: cardBgHex },
        line: {
          color: borderHex,
          width: 1.5,
          dashType: theme.nodeBorderStyle === 'dashed' ? 'dash' : 'solid',
        },
        shadow: theme.nodePreset === 'elevated'
          ? { type: 'outer', color: '000000', opacity: 0.12, blur: 8, offset: 2, angle: 90 }
          : undefined,
      });

      // --- Avatar / Initials circle ---
      const avatarSize = pxToInch(36);
      const avatarX = x + pxToInch(12);
      const avatarY = y + (h - avatarSize) / 2;
      const avatarBg = toHex(String(brandColors[1] || brandColors[0] || '#38bdf8'));
      const avatarTextColor = getContrastColor(String(brandColors[1] || brandColors[0] || '#38bdf8'));
      const initials = getInitials(String(node.data.personName || node.data.roleTitle || ''));

       if (employee?.avatarUrl) {
         // Embed real photo if URL available (use our proxy to bypass CORS)
         try {
           const proxiedAvatarUrl = `/api/proxy-image?url=${encodeURIComponent(employee.avatarUrl)}`;
           slide.addImage({
             path: proxiedAvatarUrl,
             x: avatarX, y: avatarY, w: avatarSize, h: avatarSize,
             rounding: true,
           });
         } catch {
           // Fallback to initials circle if image fails
           slide.addShape(pres.ShapeType.ellipse, {
             x: avatarX, y: avatarY, w: avatarSize, h: avatarSize,
             fill: { color: avatarBg },
             line: { color: 'FFFFFF', width: 1.5 },
           });
           slide.addText(initials, {
             x: avatarX, y: avatarY, w: avatarSize, h: avatarSize,
             align: 'center', valign: 'middle',
             fontSize: 10, bold: true, color: avatarTextColor,
           } as any);
         }
       } else {
         slide.addShape(pres.ShapeType.ellipse, {
           x: avatarX, y: avatarY, w: avatarSize, h: avatarSize,
           fill: { color: avatarBg },
           line: { color: 'FFFFFF', width: 1.5 },
         });
         slide.addText(initials, {
           x: avatarX, y: avatarY, w: avatarSize, h: avatarSize,
           align: 'center', valign: 'middle',
           fontSize: 10, bold: true, color: avatarTextColor,
         } as any);
       }

      // --- Text area (name + role, stacked) ---
      const textX = avatarX + avatarSize + pxToInch(8);
      const textW = w - (textX - x) - pxToInch(10);
      const halfH = h / 2;

      // Name text
      if (node.data.personName) {
        slide.addText(String(node.data.personName), {
          x: textX, y, w: textW, h: halfH,
          align: 'left', valign: 'bottom',
          fontSize: 11, bold: true,
          color: textOnCard,
          wrap: false,
        } as any);
      }

      // Role text
      slide.addText(String(node.data.roleTitle || ''), {
        x: textX, y: y + halfH, w: textW, h: halfH,
        align: 'left', valign: 'top',
        fontSize: 9, bold: false,
        color: textOnCard,
        charSpacing: 0.5,
        wrap: false,
        transparency: 20,
      } as any);

      // --- Department badge (bottom-right pill) ---
      if (dept && String(dept) !== '' && (node.data as any).nodeLayout !== 'compact') {
        const badgeH = pxToInch(16);
        const badgeW = Math.min(pxToInch(100), w * 0.45);
        const badgeX = x + w - badgeW - pxToInch(8);
        const badgeY = y + h - badgeH - pxToInch(4);
        slide.addShape(pres.ShapeType.roundRect, {
          x: badgeX, y: badgeY, w: badgeW, h: badgeH,
          rectRadius: 0.08,
          fill: { color: 'FFFFFF', transparency: 70 },
          line: { color: 'FFFFFF', width: 0.5, transparency: 50 },
        });
        slide.addText(dept.toUpperCase(), {
          x: badgeX, y: badgeY, w: badgeW, h: badgeH,
          align: 'center', valign: 'middle',
          fontSize: 6, bold: true, color: textOnCard,
          charSpacing: 0.5,
          wrap: false,
          name: `node-${node.id}-dept-badge-text`,
        } as any);
      }
    });

    // Post-process the PPTX using JSZip to inject native OOXML grouping (p:grpSp)
    // This gives true native groups per node in the final file.
    pres.stream().then(async (rawBuffer) => {
      // pptxgenjs returns various types; make sure we have an ArrayBuffer for JSZip
      const buffer = (rawBuffer instanceof ArrayBuffer
        ? rawBuffer
        : rawBuffer instanceof Uint8Array
        ? rawBuffer.buffer
        : typeof rawBuffer === 'string'
        ? new TextEncoder().encode(rawBuffer).buffer
        : await (rawBuffer as Blob).arrayBuffer()) as ArrayBuffer;
      try {
        const JSZip = (await import('jszip')).default;
        const zip = await JSZip.loadAsync(buffer);

        const slideFile = zip.file('ppt/slides/slide1.xml');
        if (slideFile) {
          let xml = await slideFile.async('string');

          // Parse out all shape groups by their names (node-{id}-*)
          // Build a regex to find all <p:sp> or <p:pic> elements named node-{id}-*
          // and wrap them in a <p:grpSp>
          const nodeIds = nodes.map(n => n.id);

          for (const nodeId of nodeIds) {
            const escapedId = nodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Find all elements with names matching node-{nodeId}-*
            const shapeRegex = new RegExp(
              `(<p:(?:sp|pic)>(?:(?!<p:(?:sp|pic)>|<\/p:spTree>)[\\s\\S])*?<a:t>[^<]*node-${escapedId}[^<]*<\/a:t>[\\s\\S]*?<\/p:(?:sp|pic)>)`,
              'g'
            );

            const matches = xml.match(shapeRegex);
            if (matches && matches.length > 1) {
              // Compute group bounding box from shapes (approximate)
              const grpSp = `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${Math.floor(Math.random() * 99999)}" name="Node ${nodeId}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${matches.join('')}</p:grpSp>`;

              // Remove the individual shapes and insert the group
              for (const match of matches) {
                xml = xml.replace(match, '');
              }
              xml = xml.replace('</p:spTree>', `${grpSp}</p:spTree>`);
            }
          }

          zip.file('ppt/slides/slide1.xml', xml);
        }

        const outBuffer = await zip.generateAsync({ type: 'arraybuffer' });
        const blob = new Blob([outBuffer], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'h-charts-org-editable.pptx';
        a.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        console.warn('Grouping post-process failed, saving ungrouped PPTX:', err);
        // Fallback: standard download
        pres.writeFile({ fileName: 'h-charts-org-editable.pptx' });
      }
    });
  };

  const panelShell =
    'bg-surface-container-lowest shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col rounded-2xl text-sm border border-outline-variant/20 mt-14 mr-2 transition-[padding,min-width] duration-200 ease-out';

  const iconBtn =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-outline-variant/20 bg-surface-container-low text-on-surface hover:bg-surface-container-high hover:border-outline-variant/40 active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  const iconBtnActive = 'border-primary bg-primary-container text-on-primary-container';

  return (
    <Panel
      position="top-right"
      className={`${panelShell} ${panelCollapsed ? 'min-w-0 gap-0 p-2' : 'min-w-[300px] gap-5 p-5'}`}
    >
      {panelCollapsed ? (
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPanelCollapsed(false)}
            className={iconBtn}
            title="Expand editor panel"
            aria-expanded="false"
            aria-label="Expand editor panel"
          >
            <span className="material-symbols-outlined text-[22px]">dock_to_left</span>
          </button>

          <div className="my-0.5 h-px w-8 bg-outline-variant/30" aria-hidden />

          <button
            type="button"
            {...getRootProps()}
            className={`${iconBtn} ${isDragActive ? 'border-primary bg-secondary-container' : ''}`}
            title="Upload CSV"
            aria-label="Upload CSV"
          >
            <input {...getInputProps()} />
            <UploadCloud size={20} className={isDragActive ? 'text-primary' : 'text-on-surface-variant'} />
          </button>

          <button
            type="button"
            onClick={() => useOrgStore.getState()._recalculate(true)}
            className={iconBtn}
            title="Auto arrange layout"
            aria-label="Auto arrange layout"
          >
            <span className="material-symbols-outlined text-[22px]">auto_awesome_mosaic</span>
          </button>

          <button
            type="button"
            onClick={() => setLayoutDirection('TB')}
            className={`${iconBtn} ${layoutDirection === 'TB' ? iconBtnActive : ''}`}
            title="Vertical layout"
            aria-label="Vertical layout"
            aria-pressed={layoutDirection === 'TB'}
          >
            <LayoutTemplate size={20} />
          </button>

          <button
            type="button"
            onClick={() => setLayoutDirection('LR')}
            className={`${iconBtn} ${layoutDirection === 'LR' ? iconBtnActive : ''}`}
            title="Horizontal layout"
            aria-label="Horizontal layout"
            aria-pressed={layoutDirection === 'LR'}
          >
            <LayoutTemplate size={20} className="rotate-90" />
          </button>

          <div className="my-0.5 h-px w-8 bg-outline-variant/30" aria-hidden />

          <button type="button" onClick={downloadImage} className={iconBtn} title="Export PNG" aria-label="Export PNG">
            <span className="material-symbols-outlined text-[22px] text-on-tertiary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              image
            </span>
          </button>
          <button type="button" onClick={downloadPdf} className={iconBtn} title="Export PDF" aria-label="Export PDF">
            <span className="material-symbols-outlined text-[22px] text-error" style={{ fontVariationSettings: "'FILL' 1" }}>
              picture_as_pdf
            </span>
          </button>
          <button type="button" onClick={downloadPptx} className={iconBtn} title="Export PPTX" aria-label="Export PPTX">
            <span className="material-symbols-outlined text-[22px] text-tertiary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
              slideshow
            </span>
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-headline font-bold text-on-surface text-lg tracking-tight mb-1">Editor Controls</h3>
              <p className="font-body text-on-surface-variant text-xs text-balance opacity-80">Manage layout and export your chart.</p>
            </div>
            <button
              type="button"
              onClick={() => setPanelCollapsed(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant/20 bg-surface-container-low text-on-surface hover:bg-surface-container-high transition-colors"
              title="Collapse panel"
              aria-expanded="true"
              aria-label="Collapse editor panel"
            >
              <span className="material-symbols-outlined text-[20px]">dock_to_right</span>
            </button>
          </div>

          {/* CSV Uploader */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-200
          ${isDragActive ? 'border-primary bg-secondary-container' : 'border-outline-variant/50 hover:border-outline hover:bg-surface-container-low'}`}
          >
            <input {...getInputProps()} />
            <UploadCloud className={`mx-auto mb-3 ${isDragActive ? 'text-primary' : 'text-on-surface-variant/50'}`} size={28} />
            {isDragActive ? (
              <p className="text-on-secondary-container font-headline font-bold">Drop CSV here ...</p>
            ) : (
              <div className="text-on-surface-variant font-body">
                <span className="font-bold text-primary">Upload CSV</span> or drag and drop
              </div>
            )}
          </div>

          <div className="h-px bg-outline-variant/20" />

          {/* Layout Controls */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Layout Option</p>
              <button
                onClick={() => useOrgStore.getState()._recalculate(true)}
                className="text-[10px] font-bold text-primary hover:underline uppercase tracking-widest flex items-center gap-1 bg-transparent border-none cursor-pointer"
                title="Reset manually dragged nodes to structured layout"
              >
                <span className="material-symbols-outlined text-[14px]">auto_awesome_mosaic</span>
                Auto Arrange
              </button>
            </div>
            <div className="flex gap-2 p-1 bg-surface-container-low rounded-lg border border-outline-variant/10">
              <button
                onClick={() => setLayoutDirection('TB')}
                className={`flex-1 py-2 px-3 rounded-md flex items-center justify-center gap-2 transition-all font-headline font-bold text-xs
              ${layoutDirection === 'TB' ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                <LayoutTemplate size={16} /> Vertical
              </button>
              <button
                onClick={() => setLayoutDirection('LR')}
                className={`flex-1 py-2 px-3 rounded-md flex items-center justify-center gap-2 transition-all font-headline font-bold text-xs
              ${layoutDirection === 'LR' ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                <LayoutTemplate size={16} className="rotate-90" /> Horizontal
              </button>
            </div>
          </div>

          <div className="h-px bg-outline-variant/20" />

          {/* Export Controls */}
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">Export Chart</p>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={downloadImage}
                className="w-full py-2.5 px-3 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low hover:border-outline-variant active:scale-[0.98] flex items-center justify-center gap-2 transition-all font-headline font-bold"
              >
                <span className="material-symbols-outlined text-[18px] text-on-tertiary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                  image
                </span>
                Export image (PNG)
              </button>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  onClick={downloadPdf}
                  className="py-2.5 px-3 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low hover:border-outline-variant focus:ring-2 ring-primary flex items-center justify-center gap-2 transition-all font-headline font-bold text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-error" style={{ fontVariationSettings: "'FILL' 1" }}>
                    picture_as_pdf
                  </span>
                  PDF
                </button>
                <button
                  onClick={downloadPptx}
                  className="py-2.5 px-3 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low hover:border-outline-variant focus:ring-2 ring-primary flex items-center justify-center gap-2 transition-all font-headline font-bold text-xs"
                >
                  <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                    slideshow
                  </span>
                  PPTX
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      {pendingCsv && (
        <CsvMappingModal
          isOpen={true}
          onClose={() => setPendingCsv(null)}
          headers={pendingCsv.headers}
          rows={pendingCsv.rows}
          onConfirm={(data) => {
            setRawData(data);
            setPendingCsv(null);
          }}
        />
      )}
    </Panel>
  );
}
