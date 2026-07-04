import type { ReactNode } from 'react';

interface SectionHeaderProps {
  label?: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
  children?: ReactNode;
}

export default function SectionHeader({ label, title, description, align = 'center', children }: SectionHeaderProps) {
  return (
    <div className={`mb-16 ${align === 'center' ? 'text-center' : ''}`}>
      {label && (
        <span className="inline-block px-4 py-1.5 bg-safetrack-500/10 border border-safetrack-500/20 rounded-full text-safetrack-400 text-sm font-medium mb-4">
          {label}
        </span>
      )}
      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight mb-4">
        {title}
      </h2>
      {description && (
        <p className="text-surface-400 text-lg max-w-2xl mx-auto leading-relaxed">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}
