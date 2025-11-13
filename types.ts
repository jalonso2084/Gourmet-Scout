export interface Restaurant {
  name: string;
  summary: string;
  ambiance: string;
  rating: number;
}

export interface GroundingChunk {
  maps: {
    uri: string;
    title: string;
  };
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface UserProfile {
  cuisines: string;
  dietaryNeeds: string;
  priceRange: string;
}
