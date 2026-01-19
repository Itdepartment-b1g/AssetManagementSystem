import { mockConditions } from './mockData';
import { ConditionOption } from '@/types/employee';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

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
    await new Promise(resolve => setTimeout(resolve, 300));
    let conds = [...mockConditions];
    if (activeOnly) {
      conds = conds.filter(c => c.active);
    }
    return conds;
  }

  // Get conditions for dropdowns (excludes system conditions like "Disposed")
  async getDropdownConditions(activeOnly: boolean = false): Promise<ConditionOption[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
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
    await new Promise(resolve => setTimeout(resolve, 200));
    const cond = mockConditions.find(c => c.id === id);
    if (!cond) throw new Error('Condition not found');
    return cond;
  }

  // Create new condition
  async createCondition(conditionData: Omit<ConditionOption, 'id'>): Promise<ConditionOption> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newCond: ConditionOption = {
      id: `cond-${Date.now()}`,
      ...conditionData,
      active: true
    };
    mockConditions.push(newCond);
    return newCond;
  }

  // Update condition
  async updateCondition(id: string, conditionData: Partial<Omit<ConditionOption, 'id'>>): Promise<ConditionOption> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockConditions.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Condition not found');

    mockConditions[index] = { ...mockConditions[index], ...conditionData };
    return mockConditions[index];
  }

  // Delete condition
  async deleteCondition(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockConditions.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Condition not found');
    mockConditions.splice(index, 1);
  }
}

export const conditionService = new ConditionService();