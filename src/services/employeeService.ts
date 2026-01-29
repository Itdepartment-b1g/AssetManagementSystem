import { supabase } from '@/lib/supabase';
import { Employee } from '@/types/employee';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
}

export interface EmployeeApiResponse {
  id: string;
  name: string;
  email: string;
  department: {
    id: string;
    name: string;
  };
  contact: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeesResponse {
  employees: EmployeeApiResponse[];
  total: number;
  active: number;
  inactive: number;
}

class EmployeeService {
  // Get all employees
  async getAllEmployees(activeOnly: boolean = false): Promise<Employee[]> {
    // Join with departments table
    const { data, error } = await supabase
      .from('employees')
      .select(`
            id, 
            name, 
            email, 
            contact, 
            created_at, 
            updated_at,
            departments ( id, name )
        `);

    if (error) throw new Error(error.message);

    return data.map((e: any) => ({
      id: e.id,
      name: e.name,
      email: e.email,
      contact: e.contact,
      department: {
        id: e.departments?.id || '',
        name: e.departments?.name || 'Unknown'
      },
      createdAt: e.created_at,
      updatedAt: e.updated_at
    }));
  }

  // Get employee by ID
  async getEmployeeById(id: string): Promise<Employee> {
    const { data: e, error } = await supabase
      .from('employees')
      .select(`
            id, 
            name, 
            email, 
            contact, 
            created_at, 
            updated_at,
            departments ( id, name )
        `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: e.id,
      name: e.name,
      email: e.email,
      contact: e.contact,
      department: {
        id: (e.departments as any)?.id || '',
        name: (e.departments as any)?.name || 'Unknown'
      },
      createdAt: e.created_at,
      updatedAt: e.updated_at
    };
  }

  // Get employees by department
  async getEmployeesByDepartment(departmentId: string): Promise<Employee[]> {
    const { data, error } = await supabase
      .from('employees')
      .select(`
            id, 
            name, 
            email, 
            contact, 
            created_at, 
            updated_at,
            departments ( id, name )
        `)
      .eq('department_id', departmentId);

    if (error) throw new Error(error.message);

    return data.map((e: any) => ({
      id: e.id,
      name: e.name,
      email: e.email,
      contact: e.contact,
      department: {
        id: e.departments?.id || '',
        name: e.departments?.name || 'Unknown'
      },
      createdAt: e.created_at,
      updatedAt: e.updated_at
    }));
  }

  // Create new employee
  async createEmployee(employeeData: Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>): Promise<Employee> {
    const { data: e, error } = await supabase
      .from('employees')
      .insert([{
        name: employeeData.name,
        email: employeeData.email,
        contact: employeeData.contact,
        department_id: employeeData.department.id
      }])
      .select(`
            id, 
            name, 
            email, 
            contact, 
            created_at, 
            updated_at,
            departments ( id, name )
        `)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: e.id,
      name: e.name,
      email: e.email,
      contact: e.contact,
      department: {
        id: (e.departments as any)?.id || '',
        name: (e.departments as any)?.name || 'Unknown'
      },
      createdAt: e.created_at,
      updatedAt: e.updated_at
    };
  }

  // Update employee
  async updateEmployee(id: string, employeeData: Partial<Omit<Employee, 'id'>>): Promise<Employee> {
    const updates: any = { updated_at: new Date().toISOString() };
    if (employeeData.name) updates.name = employeeData.name;
    if (employeeData.email) updates.email = employeeData.email;
    if (employeeData.contact) updates.contact = employeeData.contact;
    if (employeeData.department) updates.department_id = employeeData.department.id;

    const { data: e, error } = await supabase
      .from('employees')
      .update(updates)
      .eq('id', id)
      .select(`
            id, 
            name, 
            email, 
            contact, 
            created_at, 
            updated_at,
            departments ( id, name )
        `)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: e.id,
      name: e.name,
      email: e.email,
      contact: e.contact,
      department: {
        id: (e.departments as any)?.id || '',
        name: (e.departments as any)?.name || 'Unknown'
      },
      createdAt: e.created_at,
      updatedAt: e.updated_at
    };
  }

  // Delete employee
  async deleteEmployee(id: string): Promise<void> {
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }
}

// Export singleton instance
export const employeeService = new EmployeeService();
export default employeeService; 