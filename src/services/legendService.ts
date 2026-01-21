import { supabase } from '@/lib/supabase';
import { Legend } from '@/types/employee';

// API response types (MongoDB returns _id instead of id)
export interface LegendApiResponse {
  _id: string;
  name: string;
  color: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LegendsResponse {
  legends: LegendApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

class LegendService {
  // Get all legends
  async getAllLegends(activeOnly: boolean = false): Promise<Legend[]> {
    let query = supabase.from('legends').select('*').order('name');

    if (activeOnly) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(l => ({
      id: l.id,
      name: l.name,
      color: l.color,
      active: l.active
    }));
  }

  // Get legend by ID
  async getLegendById(id: string): Promise<Legend> {
    const { data, error } = await supabase
      .from('legends')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      color: data.color,
      active: data.active
    };
  }

  // Create new legend
  async createLegend(legendData: Omit<Legend, 'id'>): Promise<Legend> {
    const { data, error } = await supabase
      .from('legends')
      .insert([{
        name: legendData.name,
        color: legendData.color,
        active: legendData.active ?? true
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      color: data.color,
      active: data.active
    };
  }

  // Update legend
  async updateLegend(id: string, legendData: Partial<Omit<Legend, 'id'>>): Promise<Legend> {
    // Validate color if provided
    if (legendData.color && !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(legendData.color)) {
      throw new Error('Please enter a valid hex color (e.g., #ffffff or #fff)');
    }

    const updates: any = { updated_at: new Date().toISOString() };
    if (legendData.name) updates.name = legendData.name;
    if (legendData.color) updates.color = legendData.color;
    if (legendData.active !== undefined) updates.active = legendData.active;

    const { data, error } = await supabase
      .from('legends')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      color: data.color,
      active: data.active
    };
  }

  // Delete legend
  async deleteLegend(id: string): Promise<void> {
    const { error } = await supabase
      .from('legends')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }
}

export const legendService = new LegendService();