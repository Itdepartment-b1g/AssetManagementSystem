import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { PendingRequest, RequestType } from '@/services/pendingRequestService';
import { Asset } from '@/types/asset';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { assetService } from '@/services/assetService';
import { employeeService } from '@/services/employeeService';
import { departmentService } from '@/services/departmentService';
import { conditionService } from '@/services/conditionService';
import { locationService } from '@/services/locationService';
import { legendService } from '@/services/legendService';

interface AssetComparisonDialogProps {
  isOpen: boolean;
  onClose: () => void;
  request: PendingRequest | null;
}

const AssetComparisonDialog: React.FC<AssetComparisonDialogProps> = ({
  isOpen,
  onClose,
  request,
}) => {
  const [loading, setLoading] = useState(false);
  const [completeAssetData, setCompleteAssetData] = useState<Asset | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Lookup data for resolving IDs to names
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [conditions, setConditions] = useState<ConditionOption[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [legends, setLegends] = useState<Legend[]>([]);
  const [lookupDataLoaded, setLookupDataLoaded] = useState(false);

  useEffect(() => {
    const fetchAssetDetails = async () => {
      if (!request || request.requestType === RequestType.CREATE_ASSET) {
        setCompleteAssetData(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const assetData = await assetService.getAssetById(request.assetId || '');
        setCompleteAssetData(assetData);
      } catch (err) {
        console.error('Error fetching asset details:', err);
        setError('Failed to load complete asset details');
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchAssetDetails();
    }
  }, [isOpen, request]);

  // Load lookup data when dialog opens
  useEffect(() => {
    const loadLookupData = async () => {
      if (!isOpen || lookupDataLoaded) return;

      try {
        const [
          employeesData,
          departmentsData,
          conditionsData,
          locationsData,
          legendsData
        ] = await Promise.all([
          employeeService.getAllEmployees(),
          departmentService.getAllDepartments(),
          conditionService.getDropdownConditions(),
          locationService.getAllLocations(),
          legendService.getAllLegends()
        ]);

        setEmployees(employeesData);
        setDepartments(departmentsData);
        setConditions(conditionsData);
        setLocations(locationsData);
        setLegends(legendsData);
        setLookupDataLoaded(true);
      } catch (err) {
        console.error('Error loading lookup data:', err);
        // Continue without lookup data - will fall back to showing IDs
      }
    };

    loadLookupData();
  }, [isOpen, lookupDataLoaded]);

  if (!request) return null;

  const getTitle = () => {
    switch (request.requestType) {
      case RequestType.CREATE_ASSET:
        return 'New Asset Details';
      case RequestType.UPDATE_ASSET:
        return 'Asset Update Comparison';
      case RequestType.DELETE_ASSET:
        return 'Asset to be Deleted';
      case RequestType.CREATE_DROPDOWN:
        return `Create ${request.dropdownType?.charAt(0).toUpperCase()}${request.dropdownType?.slice(1)}`;
      case RequestType.UPDATE_DROPDOWN:
        return `Update ${request.dropdownType?.charAt(0).toUpperCase()}${request.dropdownType?.slice(1)}`;
      case RequestType.DELETE_DROPDOWN:
        return `Delete ${request.dropdownType?.charAt(0).toUpperCase()}${request.dropdownType?.slice(1)}`;
      default:
        return 'Request Details';
    }
  };

  // Function to extract the display value from a reference field
  const getRefFieldValue = (value: any): string => {
    if (!value) return '-';

    // If it's an object with name property, use that
    if (typeof value === 'object' && value !== null) {
      // Handle objects with name property (from backend formatAssetResponse)
      if (value.name) {
        return value.name;
      }
      // Handle objects with just id (fallback)
      if (value.id || value._id) {
        return value.id || value._id;
      }
      // If it's an object but no recognizable properties, try to stringify
      return JSON.stringify(value);
    }

    // For string values (could be name or id), return as is
    return String(value);
  };

  // Function to get a consistent ID for comparison from a reference field
  const getRefFieldId = (value: any): string => {
    if (!value) return '';

    // If it's an object with id property, use that
    if (typeof value === 'object' && value !== null) {
      return (value.id || value._id || '').toString();
    }

    // For string values, return as is (could be ID or name)
    return String(value);
  };

  // Function to resolve IDs to names using lookup data
  const resolveIdToName = (key: string, value: any): string => {
    if (!value || !lookupDataLoaded) return value;

    // If it's already an object with a name, return the name
    if (typeof value === 'object' && value !== null && value.name) {
      return value.name;
    }

    // If it's a string that looks like an ID, try to resolve it
    const idString = String(value);
    
    try {
      switch (key) {
        case 'currentlyIssuedTo':
        case 'originallyIssuedTo':
          const employee = employees.find(emp => emp.id === idString);
          return employee ? employee.name : idString;
        
        case 'department':
          const department = departments.find(dept => dept.id === idString);
          return department ? department.name : idString;
        
        case 'location':
          const location = locations.find(loc => loc.id === idString);
          return location ? location.name : idString;
        
        case 'currentCondition':
        case 'conditionAtAssignment':
          const condition = conditions.find(cond => cond.id === idString);
          return condition ? condition.name : idString;
        
        case 'legend':
          const legend = legends.find(leg => leg.id === idString);
          return legend ? legend.name : idString;
        
        default:
          return idString;
      }
    } catch (err) {
      console.error('Error resolving ID to name:', err);
      return idString;
    }
  };

  // Function to resolve reference field values more intelligently
  const resolveRefFieldValue = (key: string, value: any): string => {
    if (!value) return '-';

    // First try to resolve using lookup data
    const resolvedName = resolveIdToName(key, value);
    if (resolvedName !== value) {
      return resolvedName; // Successfully resolved ID to name
    }

    // Fall back to the original logic
    const displayValue = getRefFieldValue(value);
    
    // If the display value looks like an ID (24 character hex string), 
    // it might be a MongoDB ObjectId that wasn't properly resolved
    if (displayValue && /^[0-9a-fA-F]{24}$/.test(displayValue)) {
      // If we have lookup data but couldn't resolve it, show a cleaner format
      if (lookupDataLoaded) {
        return `Unknown (${displayValue.substring(0, 8)}...)`;
      }
      // If we don't have lookup data yet, show the ID indicator
      return `ID: ${displayValue.substring(0, 8)}...`;
    }

    return displayValue;
  };

  // Function to format field values for display
  const formatFieldValue = (key: string, value: any, isNewValue: boolean = false): string => {
    if (value === undefined || value === null || value === '') return '-';

    // Handle special field formatting
    switch (key) {
      case 'costValue':
        return typeof value === 'number' 
          ? value.toLocaleString('en-US', { style: 'currency', currency: 'PHP' })
          : '-';
      
      case 'purchaseDate':
      case 'warrantyEndDate':
      case 'usefulLifeEndDate':
      case 'dateOfIssue':
      case 'disposalDate':
        return value ? new Date(value).toLocaleDateString() : '-';
      
      case 'status':
        return value.charAt(0).toUpperCase() + value.slice(1);
      
      case 'isDisposed':
        return value ? 'Yes' : 'No';
      
      case 'warrantyStatus':
        return value || 'Not Applicable';
      
      // Reference fields that should show name
      case 'currentCondition':
      case 'conditionAtAssignment':
      case 'department':
      case 'location':
      case 'legend':
      case 'originallyIssuedTo':
      case 'currentlyIssuedTo':
        // For new values in update requests, only show if changed
        if (isNewValue && request.requestType === RequestType.UPDATE_ASSET) {
          return isFieldChanged(key) ? resolveRefFieldValue(key, value) : '-';
        }
        return resolveRefFieldValue(key, value);
      
      default:
        if (isNewValue && request.requestType === RequestType.UPDATE_ASSET) {
          return isFieldChanged(key) ? String(value) : '-';
        }
        return String(value);
    }
  };

  // Function to normalize values for comparison
  const normalizeValue = (key: string, value: any): string => {
    if (value === undefined || value === null) return '';
    
    // Special handling for reference fields
    switch (key) {
      case 'currentCondition':
      case 'conditionAtAssignment':
      case 'department':
      case 'location':
      case 'legend':
      case 'originallyIssuedTo':
      case 'currentlyIssuedTo':
        // For reference fields, use the ID for comparison
        // If it's already an ID, use it directly
        // If it's a name, try to find the corresponding ID
        const idValue = getRefFieldId(value);
        
        // If lookup data is available, try to normalize by finding the ID from name
        if (lookupDataLoaded && idValue && !(/^[0-9a-fA-F]{24}$/.test(idValue))) {
          // Value might be a name, try to find the corresponding ID
          try {
            switch (key) {
              case 'currentlyIssuedTo':
              case 'originallyIssuedTo':
                const employee = employees.find(emp => emp.name === idValue);
                return (employee ? employee.id : idValue).toLowerCase();
              
              case 'department':
                const department = departments.find(dept => dept.name === idValue);
                return (department ? department.id : idValue).toLowerCase();
              
              case 'location':
                const location = locations.find(loc => loc.name === idValue);
                return (location ? location.id : idValue).toLowerCase();
              
              case 'currentCondition':
              case 'conditionAtAssignment':
                const condition = conditions.find(cond => cond.name === idValue);
                return (condition ? condition.id : idValue).toLowerCase();
              
              case 'legend':
                const legend = legends.find(leg => leg.name === idValue);
                return (legend ? legend.id : idValue).toLowerCase();
              
              default:
                return idValue.toLowerCase();
            }
          } catch (err) {
            console.error('Error normalizing value:', err);
            return idValue.toLowerCase();
          }
        }
        
        return idValue.toLowerCase();
      
      default:
        if (typeof value === 'object' && value !== null) {
          return (value.id || value.name || '').toLowerCase();
        }
        return String(value).trim().toLowerCase();
    }
  };

  // Function to get all fields to display
  const getAllFields = () => {
    const excludedFields = [
      '_id', '__v', 'id', 'createdAt', 'updatedAt',
      'maintenanceHistory', 'employeeAgreementForms'
    ];

    if (request.requestType === RequestType.CREATE_ASSET) {
      return Object.keys(request.assetData || {}).filter(key => 
        !excludedFields.includes(key)
      );
    }

    if ([RequestType.CREATE_DROPDOWN, RequestType.UPDATE_DROPDOWN, RequestType.DELETE_DROPDOWN].includes(request.requestType)) {
      if (request.requestType === RequestType.CREATE_DROPDOWN) {
        return Object.keys(request.dropdownData || {}).filter(key => 
          !excludedFields.includes(key)
        );
      }
      
      // For update/delete, show both original and new data
      const originalKeys = request.originalData ? Object.keys(request.originalData) : [];
      const newKeys = request.dropdownData ? Object.keys(request.dropdownData) : [];
      return Array.from(new Set([...originalKeys, ...newKeys])).filter(key => 
        !excludedFields.includes(key)
      );
    }

    // For updates and deletes, use the complete asset data
    if (!completeAssetData) return [];
    
    return Object.keys(completeAssetData).filter(key => 
      !excludedFields.includes(key)
    );
  };

  // Function to check if a field's value has actually changed
  const isFieldChanged = (key: string) => {
    if (request.requestType === RequestType.UPDATE_ASSET) {
      if (!completeAssetData || !request.assetData) return false;
      if (!(key in request.assetData)) return false;

      // Get the values for comparison
      const currentValue = completeAssetData[key];
      const newValue = request.assetData[key];

      // If both values are exactly the same, no change
      if (currentValue === newValue) return false;

      // For reference fields, compare normalized values
      const normalizedCurrent = normalizeValue(key, currentValue);
      const normalizedNew = normalizeValue(key, newValue);

      return normalizedCurrent !== normalizedNew;
    }

    if (request.requestType === RequestType.UPDATE_DROPDOWN) {
      if (!request.originalData || !request.dropdownData) return false;
      if (!(key in request.dropdownData)) return false;

      const originalValue = request.originalData[key];
      const newValue = request.dropdownData[key];

      return originalValue !== newValue;
    }

    return false;
  };

  // Get data source for current values based on request type
  const getCurrentData = () => {
    if ([RequestType.CREATE_DROPDOWN, RequestType.UPDATE_DROPDOWN, RequestType.DELETE_DROPDOWN].includes(request.requestType)) {
      return request.originalData;
    }
    return completeAssetData;
  };

  // Get data source for new values based on request type
  const getNewData = () => {
    if ([RequestType.CREATE_DROPDOWN, RequestType.UPDATE_DROPDOWN, RequestType.DELETE_DROPDOWN].includes(request.requestType)) {
      return request.dropdownData;
    }
    return request.assetData;
  };

  // Get the count of actually changed fields
  const getChangedFieldsCount = () => {
    return getAllFields().filter(key => isFieldChanged(key)).length;
  };

  if (loading || !lookupDataLoaded) {
    return (
      <Dialog open={isOpen} onOpenChange={() => onClose()}>
        <DialogContent>
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Loading asset details...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (error) {
    return (
      <Dialog open={isOpen} onOpenChange={() => onClose()}>
        <DialogContent>
          <div className="p-4 bg-red-50 text-red-700 rounded-md">
            <p>{error}</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          {(request.requestType === RequestType.DELETE_ASSET || request.requestType === RequestType.DELETE_DROPDOWN) ? (
            <div className="space-y-4">
              <div className="bg-red-50 p-4 rounded-md">
                <p className="text-red-700 font-medium">
                  Warning: This {request.requestType === RequestType.DELETE_ASSET ? 'asset' : request.dropdownType} will be deleted
                </p>
                <p className="text-red-600 mt-2">Reason: {request.reason || 'No reason provided'}</p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    <TableHead>Current Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getAllFields().map((key) => (
                    <TableRow key={key}>
                      <TableCell className="font-medium capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </TableCell>
                      <TableCell>{formatFieldValue(key, getCurrentData()?.[key])}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div>
              {(request.requestType === RequestType.UPDATE_ASSET || request.requestType === RequestType.UPDATE_DROPDOWN) && (
                <div className="mb-4 p-4 bg-blue-50 rounded-md">
                  <p className="text-blue-700">
                    <strong>Summary:</strong> {getChangedFieldsCount()} field(s) will be modified
                  </p>
                  <p className="text-blue-600 mt-1">
                    Reason for changes: {request.reason || 'No reason provided'}
                  </p>
                </div>
              )}
              
              {(request.requestType === RequestType.CREATE_ASSET || request.requestType === RequestType.CREATE_DROPDOWN) && (
                <div className="mb-4 p-4 bg-green-50 rounded-md">
                  <p className="text-green-700">
                    <strong>New {request.requestType === RequestType.CREATE_ASSET ? 'Asset' : request.dropdownType?.charAt(0).toUpperCase() + request.dropdownType?.slice(1)} Request</strong>
                  </p>
                  <p className="text-green-600 mt-1">
                    Reason: {request.reason || 'No reason provided'}
                  </p>
                </div>
              )}
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field</TableHead>
                    {(request.requestType === RequestType.UPDATE_ASSET || request.requestType === RequestType.UPDATE_DROPDOWN) && (
                      <TableHead>Current Value</TableHead>
                    )}
                    <TableHead>
                      {(request.requestType === RequestType.UPDATE_ASSET || request.requestType === RequestType.UPDATE_DROPDOWN) ? 'New Value' : 'Value'}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getAllFields().map((key) => (
                    <TableRow key={key} className={isFieldChanged(key) ? 'bg-yellow-50' : ''}>
                      <TableCell className="font-medium capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                        {isFieldChanged(key) && (
                          <Badge variant="outline" className="ml-2 bg-yellow-100">
                            Changed
                          </Badge>
                        )}
                      </TableCell>
                      {(request.requestType === RequestType.UPDATE_ASSET || request.requestType === RequestType.UPDATE_DROPDOWN) && (
                        <TableCell>{formatFieldValue(key, getCurrentData()?.[key], false)}</TableCell>
                      )}
                      <TableCell>
                        {formatFieldValue(key, getNewData()?.[key], true)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssetComparisonDialog; 