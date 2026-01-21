import { supabase } from '@/lib/supabase';
import { ConditionOption } from '@/types/employee';

// API response types (MongoDB returns _id instead of id)
export interface ConditionApiResponse {
  _id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConditionsResponse {
  conditions: ConditionApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

class ConditionService {
  // Get all conditions
  async getAllConditions(activeOnly: boolean = false): Promise<ConditionOption[]> {
    let query = supabase.from('conditions').select('*').order('name');

    if (activeOnly) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(c => ({
      id: c.id,
      name: c.name,
      active: c.active
    }));
  }

  // Get conditions for dropdowns (excludes system conditions like "Disposed")
  async getDropdownConditions(activeOnly: boolean = false): Promise<ConditionOption[]> {
    const allConditions = await this.getAllConditions(activeOnly);

    // Filter out system conditions that shouldn't appear in dropdowns
    const systemConditions = ['disposed', 'transferred', 'relocated', 'department transfer'];
    return allConditions.filter(condition => {
      const conditionName = condition.name.toLowerCase();
      return !systemConditions.some(systemCondition =>
        conditionName === systemCondition || conditionName.includes(systemCondition)
      );
    });
  }

  // Get condition by ID
  async getConditionById(id: string): Promise<ConditionOption> {
    const { data, error } = await supabase
      .from('conditions')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: data.active
    };
  }

  // Create new condition
  async createCondition(conditionData: Omit<ConditionOption, 'id'>): Promise<ConditionOption> {
    const { data, error } = await supabase
      .from('conditions')
      .insert([{
        name: conditionData.name,
        active: conditionData.active ?? true
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: data.active
    };
  }

  // Update condition
  async updateCondition(id: string, conditionData: Partial<Omit<ConditionOption, 'id'>>): Promise<ConditionOption> {
    const updates: any = { updated_at: new Date().toISOString() };
    if (conditionData.name) updates.name = conditionData.name;
    if (conditionData.active !== undefined) updates.active = conditionData.active;

    const { data, error } = await supabase
      .from('conditions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: data.active
    };
  }

  // Delete condition
  async deleteCondition(id: string): Promise<void> {
    const { error } = await supabase
      .from('conditions')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }
}

export const conditionService = new ConditionService();