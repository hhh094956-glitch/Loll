import React from 'react';
import type { PlatformSettings } from '../types';

interface FooterProps {
  settings: PlatformSettings;
}

export const Footer: React.FC<FooterProps> = ({ settings }) => {
  return (
    <footer className="border-t border-slate-200 bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-600">
        <div className="font-medium text-slate-800 text-center md:text-right">
          {settings.initiativeTitle} · {settings.platformName}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-slate-500">
          <span>{settings.principalLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.coordinatorLabel}</span>
        </div>
      </div>
    </footer>
  );
};
