import { mockLocations } from './mockData';
import { Location } from '@/types/employee';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

// API response types (MongoDB returns _id instead of id)
export interface LocationApiResponse {
  _id: string;
  name: string;
  parentId?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocationsResponse {
  locations: LocationApiResponse[];
  total: number;
  active: number;
  inactive: number;
  grouped: {
    root: number;
    withParent: number;
  };
}

class LocationService {
  // Get all locations
  async getAllLocations(activeOnly: boolean = false): Promise<Location[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let locs = [...mockLocations];
    if (activeOnly) {
      locs = locs.filter(l => l.active);
    }
    return locs;
  }

  // Get location by ID
  async getLocationById(id: string): Promise<Location> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const loc = mockLocations.find(l => l.id === id);
    if (!loc) throw new Error('Location not found');
    return loc;
  }

  // Get locations by parent ID
  async getLocationsByParent(parentId: string, activeOnly: boolean = false): Promise<Location[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let locs = mockLocations.filter(l => l.parentId === parentId);
    if (activeOnly) {
      locs = locs.filter(l => l.active);
    }
    return locs;
  }

  // Create new location
  async createLocation(locationData: Omit<Location, 'id'>): Promise<Location> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newLoc: Location = {
      id: `loc-${Date.now()}`,
      ...locationData,
      active: true
    };
    mockLocations.push(newLoc);
    return newLoc;
  }

  // Update location
  async updateLocation(id: string, locationData: Partial<Omit<Location, 'id'>>): Promise<Location> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockLocations.findIndex(l => l.id === id);
    if (index === -1) throw new Error('Location not found');

    mockLocations[index] = { ...mockLocations[index], ...locationData };
    return mockLocations[index];
  }

  // Delete location
  async deleteLocation(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockLocations.findIndex(l => l.id === id);
    if (index === -1) throw new Error('Location not found');
    mockLocations.splice(index, 1);
  }
}

export const locationService = new LocationService();