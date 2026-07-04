import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Link } from 'react-router-dom';

interface PricingFeature {
  text: string;
  included: boolean;
}

interface PricingCardProps {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: PricingFeature[];
  highlighted?: boolean;
  badge?: string;
  ctaText: string;
  ctaHref: string;
}

export default function PricingCard({
  name,
  price,
  period,
  description,
  features,
  highlighted,
  badge,
  ctaText,
  ctaHref,
}: PricingCardProps) {
  return (
    <div
      className={`relative rounded-2xl p-8 transition-all duration-300 ${
        highlighted
          ? 'bg-safetrack-600 border-2 border-safetrack-500 shadow-xl shadow-safetrack-500/10 scale-[1.02]'
          : 'bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-500/30 hover:shadow-lg'
      }`}
    >
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="px-4 py-1 bg-emerald-500 text-white text-xs font-bold rounded-full">
            {badge}
          </span>
        </div>
      )}
      <div className="mb-6">
        <h3 className={`text-xl font-bold mb-1 ${highlighted ? 'text-white' : 'text-gray-900 dark:text-white'}`}>
          {name}
        </h3>
        <p className={`text-sm ${highlighted ? 'text-safetrack-200' : 'text-gray-500 dark:text-surface-400'}`}>
          {description}
        </p>
      </div>
      <div className="mb-6">
        <span className={`text-4xl font-bold ${highlighted ? 'text-white' : 'text-gray-900 dark:text-white'}`}>
          {price}
        </span>
        {period && (
          <span className={`text-sm ml-1 ${highlighted ? 'text-safetrack-200' : 'text-gray-500 dark:text-surface-400'}`}>
            /{period}
          </span>
        )}
      </div>
      <Link to={ctaHref}>
        <Button
          variant={highlighted ? 'primary' : 'secondary'}
          className={`w-full mb-6 ${
            highlighted
              ? '!bg-white !text-safetrack-700 hover:!bg-gray-100 !border-white'
              : ''
          }`}
        >
          {ctaText}
        </Button>
      </Link>
      <ul className="space-y-3">
        {features.map((feature) => (
          <li key={feature.text} className="flex items-start gap-3">
            <Check
              className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                feature.included
                  ? highlighted
                    ? 'text-emerald-300'
                    : 'text-emerald-500'
                  : 'text-gray-300 dark:text-surface-600'
              }`}
            />
            <span
              className={`text-sm ${
                feature.included
                  ? highlighted
                    ? 'text-safetrack-100'
                    : 'text-gray-700 dark:text-surface-300'
                  : 'text-gray-400 dark:text-surface-500 line-through'
              }`}
            >
              {feature.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
