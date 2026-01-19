import { mockLegends } from './mockData';
import { Legend } from '@/types/employee';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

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
    await new Promise(resolve => setTimeout(resolve, 300));
    let legs = [...mockLegends];
    if (activeOnly) {
      legs = legs.filter(l => l.active);
    }
    return legs;
  }

  // Get legend by ID
  async getLegendById(id: string): Promise<Legend> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const legend = mockLegends.find(l => l.id === id);
    if (!legend) throw new Error('Legend not found');
    return legend;
  }

  // Create new legend
  async createLegend(legendData: Omit<Legend, 'id'>): Promise<Legend> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newLegend: Legend = {
      id: `leg-${Date.now()}`,
      ...legendData,
      active: true
    };
    mockLegends.push(newLegend);
    return newLegend;
  }

  // Update legend
  async updateLegend(id: string, legendData: Partial<Omit<Legend, 'id'>>): Promise<Legend> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockLegends.findIndex(l => l.id === id);
    if (index === -1) throw new Error('Legend not found');

    // Validate color if provided
    if (legendData.color && !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(legendData.color)) {
      throw new Error('Please enter a valid hex color (e.g., #ffffff or #fff)');
    }

    mockLegends[index] = { ...mockLegends[index], ...legendData };
    return mockLegends[index];
  }

  // Delete legend
  async deleteLegend(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockLegends.findIndex(l => l.id === id);
    if (index === -1) throw new Error('Legend not found');
    mockLegends.splice(index, 1);
  }
}

export const legendService = new LegendService();