import { supabase } from '@/lib/supabase';
import { Location } from '@/types/employee';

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
    let query = supabase.from('locations').select('*').order('name');

    if (activeOnly) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(l => ({
      id: l.id,
      name: l.name,
      parentId: l.parent_id, // Map snake_case to camelCase
      active: l.active
    }));
  }

  // Get location by ID
  async getLocationById(id: string): Promise<Location> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      parentId: data.parent_id,
      active: data.active
    };
  }

  // Get locations by parent ID
  async getLocationsByParent(parentId: string, activeOnly: boolean = false): Promise<Location[]> {
    let query = supabase.from('locations').select('*').eq('parent_id', parentId).order('name');

    if (activeOnly) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(l => ({
      id: l.id,
      name: l.name,
      parentId: l.parent_id,
      active: l.active
    }));
  }

  // Create new location
  async createLocation(locationData: Omit<Location, 'id'>): Promise<Location> {
    const { data, error } = await supabase
      .from('locations')
      .insert([{
        name: locationData.name,
        parent_id: locationData.parentId,
        active: locationData.active ?? true
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      parentId: data.parent_id,
      active: data.active
    };
  }

  // Update location
  async updateLocation(id: string, locationData: Partial<Omit<Location, 'id'>>): Promise<Location> {
    const updates: any = { updated_at: new Date().toISOString() };
    if (locationData.name) updates.name = locationData.name;
    if (locationData.parentId !== undefined) updates.parent_id = locationData.parentId;
    if (locationData.active !== undefined) updates.active = locationData.active;

    const { data, error } = await supabase
      .from('locations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      parentId: data.parent_id,
      active: data.active
    };
  }

  // Delete location
  async deleteLocation(id: string): Promise<void> {
    // Check key constraint (children)
    // Actually Supabase FKs might restrict this if children exist, or cascade.
    // Schema: references public.locations(id)
    // Usually defaults to NO ACTION / RESTRICT unless CASCADE specified.

    const { error } = await supabase
      .from('locations')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }
}

export const locationService = new LocationService();