import React, { useState, useCallback, useEffect } from 'react';
import { findRestaurants } from './services/geminiService';
import { Restaurant, GroundingChunk, Coordinates, UserProfile } from './types';
import { RestaurantCard } from './components/RestaurantCard';
import { Loader } from './components/Loader';
import { MapPinIcon, SearchIcon, SparklesIcon } from './components/Icons';

const USER_PROFILE_KEY = 'gourmetScoutUserProfile';

const App: React.FC = () => {
  const [location, setLocation] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    cuisines: '',
    dietaryNeeds: '',
    priceRange: 'any'
  });
  const [profileSaveStatus, setProfileSaveStatus] = useState<'idle' | 'saved'>('idle');


  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem(USER_PROFILE_KEY);
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }
    } catch (e) {
      console.error("Failed to load profile from localStorage", e);
    }
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
    setProfileSaveStatus('idle');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
      setProfileSaveStatus('saved');
      setTimeout(() => setProfileSaveStatus('idle'), 2000);
    } catch (e) {
      console.error("Failed to save profile to localStorage", e);
      setError("Could not save your preferences.");
    }
  };


  const handleUseCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocation('My Current Location');
        },
        () => {
          setError('Could not get your location. Please enter it manually.');
        }
      );
    } else {
      setError('Geolocation is not supported by your browser.');
    }
  }, []);
  
  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setLocation(e.target.value);
      if (e.target.value !== 'My Current Location') {
          setUserCoords(null);
      }
  }

  const handleFindRestaurants = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location || !query) {
      setError('Please fill in both location and your food craving!');
      return;
    }

    setIsLoading(true);
    setError(null);
    setRestaurants([]);
    setSources([]);

    try {
      const { restaurants: newRestaurants, sources: newSources } = await findRestaurants(location, query, userCoords, profile);
      setRestaurants(newRestaurants);
      setSources(newSources);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const getSourceForRestaurant = (restaurantName: string): GroundingChunk | undefined => {
      return sources.find(source => source.maps.title.toLowerCase().includes(restaurantName.toLowerCase()));
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-600 mb-2">
            Gourmet Scout
          </h1>
          <p className="text-slate-600 dark:text-slate-400">Your AI guide to the perfect meal.</p>
        </header>

        <div className="sticky top-0 z-10 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm py-4 mb-8">
          
          <details className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 mb-4 overflow-hidden">
            <summary className="p-4 cursor-pointer font-semibold text-slate-800 dark:text-slate-200 list-none flex justify-between items-center">
              My Preferences
              <span className="text-xs text-slate-500">[expand]</span>
            </summary>
            <form onSubmit={handleSaveProfile} className="p-4 border-t border-slate-200 dark:border-slate-700 space-y-4">
              <div>
                 <label htmlFor="cuisines" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Favorite Cuisines</label>
                 <input type="text" id="cuisines" name="cuisines" value={profile.cuisines} onChange={handleProfileChange} placeholder="e.g., Italian, Thai, Mexican" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"/>
              </div>
               <div>
                 <label htmlFor="dietaryNeeds" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Dietary Needs</label>
                 <input type="text" id="dietaryNeeds" name="dietaryNeeds" value={profile.dietaryNeeds} onChange={handleProfileChange} placeholder="e.g., Vegetarian, Gluten-Free" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"/>
              </div>
              <div>
                <label htmlFor="priceRange" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Price Range</label>
                <select id="priceRange" name="priceRange" value={profile.priceRange} onChange={handleProfileChange} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition">
                  <option value="any">Any</option>
                  <option value="$ (Inexpensive)">$ (Inexpensive)</option>
                  <option value="$$ (Moderate)">$$ (Moderate)</option>
                  <option value="$$$ (Expensive)">$$$ (Expensive)</option>
                </select>
              </div>
              <button type="submit" className={`w-full text-white font-semibold py-2 px-4 rounded-md transition-colors ${profileSaveStatus === 'saved' ? 'bg-green-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                {profileSaveStatus === 'saved' ? 'Preferences Saved!' : 'Save Preferences'}
              </button>
            </form>
          </details>

          <form onSubmit={handleFindRestaurants} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700">
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="location" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Location</label>
                <div className="relative">
                  <input
                    type="text"
                    id="location"
                    value={location}
                    onChange={handleLocationChange}
                    placeholder="e.g., San Francisco, CA"
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                  />
                  <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                </div>
                <button type="button" onClick={handleUseCurrentLocation} className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline mt-2">
                    Use my current location
                </button>
              </div>
              <div>
                <label htmlFor="query" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Craving</label>
                 <div className="relative">
                    <input
                      type="text"
                      id="query"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="e.g., cozy Italian, spicy ramen"
                      className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                    />
                    <SparklesIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                 </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold py-3 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? <><Loader /> Searching...</> : <><SearchIcon className="w-5 h-5" /> Find Restaurants</>}
            </button>
          </form>
        </div>

        {error && <div className="bg-red-100 dark:bg-red-900/50 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded-md text-center mb-6" role="alert">{error}</div>}

        <div className="space-y-6">
          {isLoading && (
            <div className="text-center text-slate-500 dark:text-slate-400">
                <p>Scouting for the best spots based on your preferences...</p>
            </div>
          )}
          {!isLoading && restaurants.length > 0 && (
            <>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Top Recommendations</h2>
                {restaurants.map((resto, index) => (
                    <RestaurantCard key={index} restaurant={resto} source={getSourceForRestaurant(resto.name)} />
                ))}
            </>
          )}
          {!isLoading && !error && restaurants.length === 0 && (
             <div className="text-center py-16 px-6 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                <SparklesIcon className="mx-auto h-12 w-12 text-slate-400" />
                <h3 className="mt-2 text-lg font-medium text-slate-900 dark:text-white">Ready for a culinary adventure?</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tell us where you are and what you're craving to get started.</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">You can also set your dining preferences above for tailored results!</p>
            </div>
          )}
        </div>
      </main>
      <footer className="text-center py-4 text-xs text-slate-500 dark:text-slate-500">
        <p>Powered by Gemini and Google Maps</p>
      </footer>
    </div>
  );
};

export default App;
