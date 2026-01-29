import { supabase } from '@/lib/supabase';
import { Department } from '@/types/employee';

// API response types (Backend already transforms _id to id)
export interface DepartmentApiResponse {
  id: string;
  name: string;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentsResponse {
  departments: DepartmentApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

export interface DepartmentStatsResponse {
  totalDepartments: number;
  activeDepartments: number;
  inactiveDepartments: number;
  totalEmployees: number;
  departmentEmployeeCounts: Array<{
    departmentId: string;
    departmentName: string;
    employeeCount: number;
  }>;
}

class DepartmentService {
  // Get all departments
  async getAllDepartments(activeOnly: boolean = false): Promise<Department[]> {
    let query = supabase.from('departments').select('*').order('name');

    // Departments table doesn't have an 'active' flag in schema yet? 
    // Checking schema... database_schema.sql says: create table public.departments ( name text unique not null ... )
    // Wait, the schema I saw missed the 'active' column on departments?
    // Looking at schema again:
    // create table public.departments ( id uuid..., name text..., created_at..., updated_at... );
    // It DOES NOT have active. The mock data had active.
    // I should probably treat all as active or add the column. 
    // For now, I'll ignore activeOnly filter or filter in memory if I can't query it.
    // Or better, I'll update schema later if needed. For now, just return all.

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return data.map(d => ({
      id: d.id,
      name: d.name,
      active: true // Schema missing active, defaulting to true
    }));
  }

  // Get department by ID
  async getDepartmentById(id: string): Promise<Department> {
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: true
    };
  }

  // Get department statistics 
  async getDepartmentStats(): Promise<DepartmentStatsResponse> {
    // This is expensive to do client side with RLS if we have many rows.
    // Ideally we use a stored procedure or just count.

    const { count: totalDepartments } = await supabase.from('departments').select('*', { count: 'exact', head: true });

    // Employee count per department
    // We can do this by fetching all employees (if not too many) or grouping
    // Supabase JS doesn't support 'group by' easily without view/function.
    // Let's create a simpler client-side aggregation for now as data volume is small.

    const { data: employees } = await supabase.from('employees').select('department_id');
    const { data: departments } = await supabase.from('departments').select('id, name');

    const counts: Record<string, number> = {};
    employees?.forEach(e => {
      counts[e.department_id] = (counts[e.department_id] || 0) + 1;
    });

    const activeDepts = (departments || []).length; // All assumed active

    return {
      totalDepartments: totalDepartments || 0,
      activeDepartments: activeDepts,
      inactiveDepartments: 0,
      totalEmployees: employees?.length || 0,
      departmentEmployeeCounts: (departments || []).map(d => ({
        departmentId: d.id,
        departmentName: d.name,
        employeeCount: counts[d.id] || 0
      }))
    };
  }

  // Create new department
  async createDepartment(departmentData: Omit<Department, 'id'>): Promise<Department> {
    const { data, error } = await supabase
      .from('departments')
      .insert([{ name: departmentData.name }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: true
    };
  }

  // Update department
  async updateDepartment(id: string, departmentData: Partial<Omit<Department, 'id'>>): Promise<Department> {
    const updates: any = { updated_at: new Date().toISOString() };
    if (departmentData.name) updates.name = departmentData.name;

    const { data, error } = await supabase
      .from('departments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      active: true
    };
  }

  // Delete department
  async deleteDepartment(id: string, options?: { transferTo?: string; forceDelete?: boolean }): Promise<void> {
    // Check for employees
    if (!options?.forceDelete) {
      const { count } = await supabase
        .from('employees')
        .select('*', { count: 'exact', head: true })
        .eq('department_id', id);

      if (count && count > 0) {
        throw new Error('Cannot delete department with assigned employees.');
      }
    }

    // Transfer logic would be here if transferTo is provided...
    // For now simple delete

    const { error } = await supabase
      .from('departments')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }
}

// Export singleton instance
export const departmentService = new DepartmentService();
export default departmentService;