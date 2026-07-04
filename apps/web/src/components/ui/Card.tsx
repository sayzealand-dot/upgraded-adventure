import type { ReactNode, HTMLAttributes } from 'react';
import clsx from 'clsx';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  premium?: boolean;
}

export function Card({ children, hover, padding = 'md', premium = true, className, ...props }: CardProps) {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={clsx(
        premium
          ? 'bg-gradient-to-br from-surface-850/80 to-surface-900/90 border border-white/5 rounded-[18px]'
          : 'bg-surface-900 border border-surface-700 rounded-xl',
        hover && 'hover:border-safetrack-500/20 hover:shadow-lg hover:shadow-safetrack-500/5 hover:-translate-y-0.5 transition-all duration-300',
        paddings[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('flex items-center justify-between mb-4', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={clsx('text-base font-semibold text-white', className)} {...props}>
      {children}
    </h3>
  );
}
