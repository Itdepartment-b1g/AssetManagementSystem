export interface Employee {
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

export interface Department {
  id: string;
  name: string;
  active?: boolean;
  employeeCount?: number;
}

export interface ConditionOption {
  id: string;
  name: string;
  active: boolean;
}

export interface Location {
  id: string;
  name: string;
  parentId?: string; // For grouping locations under a parent (e.g., 1404, 1401)
  active: boolean;
}

export interface Legend {
  id: string;
  name: string;
  color: string; // HEX or Tailwind color class
  active: boolean;
}
