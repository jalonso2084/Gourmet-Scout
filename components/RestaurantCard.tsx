import React from 'react';
import { Restaurant, GroundingChunk } from '../types';
import { ExternalLinkIcon, StarIcon } from './Icons';

interface RestaurantCardProps {
  restaurant: Restaurant;
  source?: GroundingChunk;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant, source }) => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden border border-slate-200 dark:border-slate-700 transition hover:shadow-lg hover:border-indigo-500/50">
      <div className="p-6">
        <div className="flex justify-between items-start gap-4">
            <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{restaurant.name}</h3>
                {restaurant.rating && (
                    <div className="flex items-center gap-1.5 text-amber-500 mb-2">
                        <StarIcon className="w-5 h-5" />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{restaurant.rating.toFixed(1)}</span>
                    </div>
                )}
            </div>
            {source && (
            <a
                href={source.maps.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 flex items-center gap-1.5 text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                aria-label={`View ${restaurant.name} on Google Maps`}
            >
                View on Map
                <ExternalLinkIcon className="w-4 h-4" />
            </a>
            )}
        </div>
        <p className="text-slate-500 dark:text-slate-400 italic text-sm mb-4">"{restaurant.ambiance}"</p>
        <p className="text-slate-700 dark:text-slate-300">{restaurant.summary}</p>
      </div>
    </div>
  );
};
