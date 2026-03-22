"use client";

import { HChartEditor } from '@/components/HChartEditor';

export default function Home() {
  return (
    <main className="h-screen w-screen flex flex-col bg-surface overflow-hidden">
      <div className="flex-1 w-full relative">
        <HChartEditor />
      </div>
    </main>
  );
}
