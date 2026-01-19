import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Asset, MaintenanceFormData } from '@/types/asset';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { assetService } from '@/services/assetService';
import { useEffect } from 'react';
import { getCurrentUser, hasRole } from './LoginForm';

interface AssetFormProps {
  asset?: Asset | null;
  employees: Employee[];
  departments: Department[];
  conditions: ConditionOption[];
  locations: Location[];
  legends: Legend[];
  onSave: (asset: Asset, warrantyPictureFile?: File, employeeAgreementFile?: File) => void;
  onCancel: () => void;
}

const AssetForm = ({ asset, employees, departments, conditions, locations, legends, onSave, onCancel }: AssetFormProps) => {
  // Check user role
  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasAccess = isAdmin || isManager;
  const currentUser = getCurrentUser();

  // If user doesn't have access, show access denied
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Access Denied</CardTitle>
            <CardDescription className="text-center">
              You don't have permission to {asset ? 'edit' : 'add'} assets. Only administrators and managers can modify asset data.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={onCancel} variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  {isManager && (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
      <p className="text-yellow-800 text-sm">
        Note: As a manager, your changes will require admin approval before taking effect.
      </p>
    </div>
  )}

  // Get today's date in YYYY-MM-DD format for default values
  const today = new Date().toISOString().split('T')[0];
  
  const [formData, setFormData] = useState<Omit<Asset, 'id'> & { legend?: string }>({
    assetName: asset?.assetName || '',
    assetType: asset?.assetType || 'IT Equipment',
    newCode: asset?.newCode || '',
    assetCodeName: asset?.assetCodeName || '',
    assetCodeBrand: asset?.assetCodeBrand || '',
    deviceId: asset?.deviceId || '',
    purchaseDate: asset?.purchaseDate || today,
    currentCondition: asset?.currentCondition || '',
    status: asset?.status || 'Active',
    remarks: asset?.remarks || '',
    vendorName: asset?.vendorName || '',
    costValue: asset?.costValue || 0,
    salvageValue: asset?.salvageValue || 0,
    warrantyDurationMonths: asset?.warrantyDurationMonths || undefined,
    warrantyEndDate: asset?.warrantyEndDate || undefined,
    warrantyStatus: asset?.warrantyStatus || undefined,
    warrantyPicture: asset?.warrantyPicture || undefined,
    usefulLifeEndDate: asset?.usefulLifeEndDate || undefined,
    employeeAgreementForms: asset?.employeeAgreementForms || [],
    originallyIssuedTo: asset?.originallyIssuedTo || '',
    currentlyIssuedTo: asset?.currentlyIssuedTo || '',
    department: asset?.department || '',
    location: asset?.location || '',
    conditionAtAssignment: asset?.conditionAtAssignment || '',
    dateOfIssue: asset?.dateOfIssue || today,
    maintenanceHistory: asset?.maintenanceHistory || [],
    legend: asset?.legend || '',
  });

  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [showUpdateConfirmation, setShowUpdateConfirmation] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<any>(null);
  const [warrantyPictureFile, setWarrantyPictureFile] = useState<File | null>(null);
  const [employeeAgreementFile, setEmployeeAgreementFile] = useState<File | null>(null);
  const [fileValidationErrors, setFileValidationErrors] = useState<{warranty?: string, agreement?: string}>({});
  const [fieldValidationErrors, setFieldValidationErrors] = useState<{[key: string]: string}>({});
  
  // Maintenance form data for when repair is needed
  const [maintenanceData, setMaintenanceData] = useState<MaintenanceFormData>({
    dateOfRepair: today,
    typeOfRepair: '',
    remarks: '',
    repairPersonnel: ''
  });

  // Helper: is asset stored (for edit mode, use asset.status, for create use formData.status)
  const isStored = formData.status === 'Stored';
  const isStoredEdit = asset && asset.status === 'Stored';
  // Helper: is asset active (for edit mode, use asset.status, for create use formData.status)
  const isActive = (asset && asset.status === 'Active') || (!asset && formData.status === 'Active');

  // In Add Asset form (no asset), if status is 'Stored', make assignment/location fields read-only
  const isAddFormStored = !asset && formData.status === 'Stored';
  // In Edit Asset form, if asset is stored, allow editing assignment/location fields
  const isEditFormStored = asset && asset.status === 'Stored';

  // Parse existing asset code when editing to populate name and brand fields
  useEffect(() => {
    if (asset?.newCode && !formData.assetCodeName && !formData.assetCodeBrand) {
      const parseAssetCode = (code: string) => {
        // Handle both old format (NAME-BRAND-NUMBER) and new format (B1G-NAME-BRAND-NUMBER)
        const parts = code.split('-');
        
        if (parts.length >= 3) {
          if (parts[0] === 'B1G' && parts.length >= 4) {
            // New format: B1G-NAME-BRAND-NUMBER
            return {
              name: parts[1],
              brand: parts[2]
            };
          } else {
            // Old format: NAME-BRAND-NUMBER
            return {
              name: parts[0],
              brand: parts[1]
            };
          }
        }
        
        return { name: '', brand: '' };
      };

      const { name, brand } = parseAssetCode(asset.newCode);
      if (name && brand) {
        setFormData(prev => ({
          ...prev,
          assetCodeName: name,
          assetCodeBrand: brand
        }));
      }
    }
  }, [asset?.newCode, formData.assetCodeName, formData.assetCodeBrand]);

  // Auto-generate code when both name and brand are filled for new assets
  useEffect(() => {
    if (!asset && formData.assetCodeName && formData.assetCodeBrand && !formData.newCode) {
      generateAssetCode(formData.assetCodeName, formData.assetCodeBrand);
    }
  }, [formData.assetCodeName, formData.assetCodeBrand, formData.newCode, asset]);

  // Calculate depreciation information
  const calculateDepreciation = () => {
    const cost = formData.costValue || 0;
    const salvage = formData.salvageValue || 0;
    const purchaseDate = new Date(formData.purchaseDate);
    const usefulLifeEnd = formData.usefulLifeEndDate ? new Date(formData.usefulLifeEndDate) : null;
    
    if (!usefulLifeEnd || cost <= 0) {
      return {
        annualDepreciation: 0,
        usefulLifeYears: 0,
        depreciableAmount: 0,
        currentAge: 0,
        currentBookValue: cost
      };
    }

    const usefulLifeYears = (usefulLifeEnd.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
    const depreciableAmount = cost - salvage;
    const annualDepreciation = usefulLifeYears > 0 ? depreciableAmount / usefulLifeYears : 0;
    
    // Calculate current age and book value
    const currentDate = new Date();
    const currentAge = (currentDate.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
    const totalDepreciation = Math.min(annualDepreciation * currentAge, depreciableAmount);
    const currentBookValue = Math.max(cost - totalDepreciation, salvage);

    return {
      annualDepreciation,
      usefulLifeYears,
      depreciableAmount,
      currentAge,
      currentBookValue
    };
  };

  // Generate asset code when name or brand changes
  const generateAssetCode = async (name: string, brand: string) => {
    if (!name.trim() || !brand.trim()) {
      setFormData(prev => ({ ...prev, newCode: '' }));
      return;
    }

    try {
      setIsGeneratingCode(true);
      
      if (asset && asset.newCode) {
        // When editing, preserve the existing number
        const existingNumber = extractNumberFromAssetCode(asset.newCode);
        if (existingNumber) {
          const preservedCode = `B1G-${name.trim().toUpperCase()}-${brand.trim().toUpperCase()}-${existingNumber}`;
          setFormData(prev => ({ ...prev, newCode: preservedCode }));
        } else {
          // Fallback if we can't extract the number
          const generatedCode = await assetService.getNextAssetNumber(name.trim(), brand.trim());
          setFormData(prev => ({ ...prev, newCode: generatedCode }));
        }
      } else {
        // When creating new asset, get next available number
        const generatedCode = await assetService.getNextAssetNumber(name.trim(), brand.trim());
        setFormData(prev => ({ ...prev, newCode: generatedCode }));
      }
    } catch (error) {
      console.error('Error generating asset code:', error);
      // Fallback to manual generation
      if (asset && asset.newCode) {
        const existingNumber = extractNumberFromAssetCode(asset.newCode);
        const fallbackCode = existingNumber 
          ? `B1G-${name.toUpperCase()}-${brand.toUpperCase()}-${existingNumber}`
          : `B1G-${name.toUpperCase()}-${brand.toUpperCase()}-001`;
        setFormData(prev => ({ ...prev, newCode: fallbackCode }));
      } else {
        const fallbackCode = `B1G-${name.toUpperCase()}-${brand.toUpperCase()}-001`;
        setFormData(prev => ({ ...prev, newCode: fallbackCode }));
      }
    } finally {
      setIsGeneratingCode(false);
    }
  };

  // Helper function to extract number from existing asset code
  const extractNumberFromAssetCode = (assetCode: string): string | null => {
    const match = assetCode.match(/B1G-.+-.+-(\d{3})$/);
    return match ? match[1] : null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset field validation errors
    setFieldValidationErrors({});
    
    // Check for file validation errors
    if (fileValidationErrors.warranty || fileValidationErrors.agreement) {
      alert('Please fix file validation errors before submitting.');
      return;
    }
    
    // Only validate assignment/location fields if not stored
    const baseRequiredFields = [
      { field: 'assetName', label: 'Asset Name' },
      { field: 'legend', label: 'Asset Category' },
      { field: 'assetCodeName', label: 'Asset Code Name' },
      { field: 'assetCodeBrand', label: 'Asset Code Brand' },
      { field: 'newCode', label: 'Generated Asset Code' },
      { field: 'deviceId', label: 'Device ID/Serial No.' },
      { field: 'purchaseDate', label: 'Purchase Date' },
      { field: 'currentCondition', label: 'Current Condition' }
    ];
    let requiredFields = baseRequiredFields;
    if (!isAddFormStored) {
      requiredFields = [
        ...baseRequiredFields,
        { field: 'department', label: 'Department' },
        { field: 'location', label: 'Location' },
        { field: 'conditionAtAssignment', label: 'Condition at Assignment' },
        { field: 'dateOfIssue', label: 'Date of Issue' },
        { field: 'currentlyIssuedTo', label: 'Currently Issued To' },
        { field: 'originallyIssuedTo', label: 'Originally Issued To' }
      ];
    }

    // Add 'Originally Issued To' to required fields only when creating new asset
    const missingFields = requiredFields.filter(({ field }) => {
      const value = formData[field as keyof typeof formData];
      return !value || value === '' || (typeof value === 'number' && value <= 0);
    });

    // Validate maintenance fields if repair is needed
    const missingMaintenanceFields: any[] = [];
    if (needsRepair) {
      const maintenanceRequiredFields = [
        { field: 'dateOfRepair', label: 'Date of Repair' },
        { field: 'repairPersonnel', label: 'Who Repaired It' }
      ];

      maintenanceRequiredFields.forEach(({ field, label }) => {
        const value = maintenanceData[field as keyof MaintenanceFormData];
        if (!value || value === '') {
          missingMaintenanceFields.push({ field: `maintenance_${field}`, label });
        }
      });
    }

    // Additional validation for asset code generation
    if (!formData.newCode || formData.newCode === '') {
      missingFields.push({ field: 'newCode', label: 'Generated Asset Code' });
    }

    // Combine all missing fields
    const allMissingFields = [...missingFields, ...missingMaintenanceFields];

    if (allMissingFields.length > 0) {
      // Set field validation errors for visual highlighting
      const errors: {[key: string]: string} = {};
      allMissingFields.forEach(({ field, label }) => {
        errors[field] = `${label} is required`;
      });
      setFieldValidationErrors(errors);

      // Show alert with missing fields
      const missingFieldsText = allMissingFields.map(({ label }) => label).join(', ');
      alert(`Please fill in all required fields:\n\n${missingFieldsText}`);
      
      // Scroll to first error field
      const firstErrorField = allMissingFields[0].field;
      const element = document.getElementById(firstErrorField.replace('maintenance_', ''));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.focus();
      }
      
      return;
    }

    const assetToSave = {
      ...formData,
      id: asset?.id || '',
      _id: asset?._id, // Preserve the original MongoDB ObjectId
      // Include maintenance data if repair is needed
      ...(needsRepair && { maintenanceData })
    };
    
    // Show confirmation dialog for both create and update operations
    setPendingFormData(assetToSave);
    setShowUpdateConfirmation(true);
  };

  const handleStoreAsset = () => {
    if (!asset) {
      alert('Store Asset is only available when editing an existing asset.');
      return;
    }

    // Create asset data with status changed to "Stored"
    const assetToStore = {
      ...formData,
      id: asset.id,
      _id: asset._id,
      status: 'Stored' as const,
      // Include maintenance data if repair is needed
      ...(needsRepair && { maintenanceData })
    };

    // Show confirmation dialog for storing
    setPendingFormData(assetToStore);
    setShowUpdateConfirmation(true);
  };

  const handleInputChange = async (field: keyof typeof formData, value: any) => {
    // Clear field validation error when user starts typing
    if (fieldValidationErrors[field]) {
      setFieldValidationErrors(prev => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }

    if (field === 'legend') {
      const selectedLegend = legends.find(l => l.id === value);
      if (selectedLegend) {
        setFormData(prev => ({
          ...prev,
          [field]: value,
          assetType: selectedLegend.name
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }

    // Handle maintenance data when condition changes
    if (field === 'currentCondition') {
      const newCondition = activeConditions.find(cond => cond.id === value);
      const newNeedsRepair = newCondition && newCondition.name.toLowerCase().includes('needs repair');
      
      if (newNeedsRepair) {
        // Auto-set the type of repair to "needs repair" when condition is "needs repair"
        const needsRepairCondition = activeConditions.find(cond => 
          cond.name.toLowerCase().includes('needs repair')
        );
        
        setMaintenanceData(prev => ({
          ...prev,
          typeOfRepair: needsRepairCondition?.id || ''
        }));
      } else {
        // Reset maintenance data when condition changes from repair-needed to non-repair
        setMaintenanceData({
          dateOfRepair: today,
          typeOfRepair: '',
          remarks: '',
          repairPersonnel: ''
        });
      }
    }

    // Auto-generate code when name or brand changes (preserve number when editing)
    if (field === 'assetCodeName' || field === 'assetCodeBrand') {
      const updatedFormData = { ...formData, [field]: value };
      if (updatedFormData.assetCodeName && updatedFormData.assetCodeBrand) {
        await generateAssetCode(updatedFormData.assetCodeName, updatedFormData.assetCodeBrand);
      }
    }

    // Calculate warranty duration when warranty end date or purchase date changes
    if (field === 'warrantyEndDate' || field === 'purchaseDate') {
      setFormData(prev => {
        const updatedData = { ...prev, [field]: value };
        
        // Calculate warranty duration if both purchase date and warranty end date are available
        if (updatedData.purchaseDate && updatedData.warrantyEndDate) {
          const purchaseDate = new Date(updatedData.purchaseDate);
          const warrantyEndDate = new Date(updatedData.warrantyEndDate);
          
          // Ensure warranty end date is after purchase date
          if (warrantyEndDate > purchaseDate) {
            // Calculate the difference in months
            let months = 0;
            const tempDate = new Date(purchaseDate);
            
            while (tempDate < warrantyEndDate) {
              tempDate.setMonth(tempDate.getMonth() + 1);
              if (tempDate <= warrantyEndDate) {
                months++;
              } else {
                // If the next month goes beyond the warranty end date,
                // check if we're at least halfway through the month
                tempDate.setMonth(tempDate.getMonth() - 1);
                const remainingDays = Math.floor((warrantyEndDate.getTime() - tempDate.getTime()) / (1000 * 60 * 60 * 24));
                const daysInMonth = new Date(tempDate.getFullYear(), tempDate.getMonth() + 1, 0).getDate();
                
                if (remainingDays >= daysInMonth / 2) {
                  months++;
                }
                break;
              }
            }
            
            updatedData.warrantyDurationMonths = months;
          } else {
            // Reset warranty duration if end date is not after purchase date
            updatedData.warrantyDurationMonths = undefined;
          }
        } else {
          // Clear warranty duration if either date is missing
          updatedData.warrantyDurationMonths = undefined;
        }
        
        return updatedData;
      });
      return; // Early return to avoid the normal setFormData call
    }

    // Note: We preserve assignment fields even when status is set to 'Stored'
    // This allows assets to be stored while keeping their assignment information

    // If editing a stored asset and 'currentlyIssuedTo' is set, auto-activate
    if (asset && asset.status === 'Stored' && field === 'currentlyIssuedTo' && value) {
      setFormData(prev => ({
        ...prev,
        [field]: value,
        status: 'Active'
      }));
      return;
    }
  };

  const activeEmployees = employees; // All employees are considered active since Employee type doesn't have active field
  const activeDepartments = departments; // All departments are considered active since backend doesn't return active field
  const activeConditions = conditions.filter(cond => {
    const conditionName = cond.name.toLowerCase();
    const systemConditions = ['disposed', 'transferred', 'relocated', 'department transfer'];
    return cond.active && !systemConditions.some(systemCondition => 
      conditionName === systemCondition || conditionName.includes(systemCondition)
    );
  });
  const activeLocations = locations.filter(loc => loc.active);
  const activeLegends = legends.filter(l => l.active);

  // File validation function
  const validateFileType = (file: File, fieldName: string): string | null => {
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf'];
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    
    const fileName = file.name.toLowerCase();
    const fileExtension = '.' + fileName.split('.').pop();
    const fileMimeType = file.type.toLowerCase();
    
    // Check file extension
    if (!allowedExtensions.includes(fileExtension)) {
      return `Invalid file type. Only JPG, PNG, and PDF files are allowed for ${fieldName}.`;
    }
    
    // Check MIME type for additional security
    if (!allowedMimeTypes.includes(fileMimeType)) {
      return `Invalid file format. Only JPG, PNG, and PDF files are allowed for ${fieldName}.`;
    }
    
    // Check file size (max 10MB)
    const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSizeInBytes) {
      return `File too large. Maximum file size is 10MB for ${fieldName}.`;
    }
    
    return null; // Valid file
  };

  // Check if the selected condition requires repair/maintenance
  const selectedCondition = activeConditions.find(cond => cond.id === formData.currentCondition);
  const needsRepair = selectedCondition && selectedCondition.name.toLowerCase().includes('needs repair');

  // Handle maintenance data changes
  const handleMaintenanceChange = (field: keyof MaintenanceFormData, value: string) => {
    // Clear maintenance field validation error when user starts typing
    const maintenanceFieldKey = `maintenance_${field}`;
    if (fieldValidationErrors[maintenanceFieldKey]) {
      setFieldValidationErrors(prev => {
        const updated = { ...prev };
        delete updated[maintenanceFieldKey];
        return updated;
      });
    }

    setMaintenanceData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Helper function to check if a field has validation error
  const hasFieldError = (fieldName: string) => {
    return !!fieldValidationErrors[fieldName];
  };

  // Helper function to get field error message
  const getFieldError = (fieldName: string) => {
    return fieldValidationErrors[fieldName];
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={onCancel}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <CardTitle>{asset ? 'Edit Asset' : 'Add New Asset'}</CardTitle>
              <CardDescription>Fill in the asset information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Note:</strong> Fields marked with an asterisk (*) are required and must be filled before saving.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Asset Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Asset Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="assetName">Asset Name *</Label>
                  <Input
                    id="assetName"
                    value={formData.assetName}
                    onChange={(e) => handleInputChange('assetName', e.target.value)}
                    required
                    className={hasFieldError('assetName') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                  />
                  {hasFieldError('assetName') && (
                    <p className="text-sm text-red-600">{getFieldError('assetName')}</p>
                  )}
                </div>
               
                <div className="space-y-2">
                  <Label htmlFor="legend">Asset Category *</Label>
                  <Select
                    value={formData.legend}
                    onValueChange={(value) => handleInputChange('legend', value)}
                    required
                  >
                    <SelectTrigger className={hasFieldError('legend') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                      <SelectValue placeholder="Select asset category" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeLegends.map((legend) => (
                        <SelectItem key={legend.id} value={legend.id}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: legend.color }}
                            />
                            {legend.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {hasFieldError('legend') && (
                    <p className="text-sm text-red-600">{getFieldError('legend')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assetCodeName">Asset Code Name *</Label>
                  <Input
                    id="assetCodeName"
                    value={formData.assetCodeName}
                    onChange={(e) => handleInputChange('assetCodeName', e.target.value)}
                    placeholder="e.g., LAPTOP, DESK, PRINTER"
                    required
                    className={hasFieldError('assetCodeName') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                  />
                  {hasFieldError('assetCodeName') && (
                    <p className="text-sm text-red-600">{getFieldError('assetCodeName')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assetCodeBrand">Asset Code Brand *</Label>
                  <Input
                    id="assetCodeBrand"
                    value={formData.assetCodeBrand}
                    onChange={(e) => handleInputChange('assetCodeBrand', e.target.value)}
                    placeholder="e.g., DELL, HP, ACER"
                    required
                    className={hasFieldError('assetCodeBrand') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                  />
                  {hasFieldError('assetCodeBrand') && (
                    <p className="text-sm text-red-600">{getFieldError('assetCodeBrand')}</p>
                  )}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="newCode">Generated Asset Code *</Label>
                  <div className="flex gap-2">
                    <Input
                      id="newCode"
                      value={formData.newCode}
                      placeholder="B1G-{NAME}-{BRAND}-{NUMBER}"
                      disabled
                      className={`bg-gray-50 text-gray-700 font-mono ${hasFieldError('newCode') ? 'border-red-500' : ''}`}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (formData.assetCodeName && formData.assetCodeBrand) {
                          generateAssetCode(formData.assetCodeName, formData.assetCodeBrand);
                        }
                      }}
                      disabled={!formData.assetCodeName || !formData.assetCodeBrand || isGeneratingCode}
                      className="px-3"
                    >
                      {isGeneratingCode ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500">
                    {asset 
                      ? "Asset code updates with name/brand changes, but the number portion (e.g., 001) remains stable"
                      : "Asset code is automatically generated based on the name and brand above"
                    }
                  </p>
                  {hasFieldError('newCode') && (
                    <p className="text-sm text-red-600">{getFieldError('newCode')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deviceId">Device ID/Serial No. *</Label>
                  <Input
                    id="deviceId"
                    value={formData.deviceId}
                    onChange={(e) => handleInputChange('deviceId', e.target.value)}
                    required
                    className={hasFieldError('deviceId') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                  />
                  {hasFieldError('deviceId') && (
                    <p className="text-sm text-red-600">{getFieldError('deviceId')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="purchaseDate">Purchase Date *</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={formData.purchaseDate}
                    max={today}
                    onChange={(e) => handleInputChange('purchaseDate', e.target.value)}
                    required
                    className={hasFieldError('purchaseDate') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                  />
                  {hasFieldError('purchaseDate') && (
                    <p className="text-sm text-red-600">{getFieldError('purchaseDate')}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Asset Condition and Status */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Asset Condition and Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentCondition">Current Condition *</Label>
                  <Select 
                    value={formData.currentCondition} 
                    onValueChange={(value) => handleInputChange('currentCondition', value)}
                    required
                  >
                    <SelectTrigger className={hasFieldError('currentCondition') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeConditions.map((condition) => (
                        <SelectItem key={condition.id} value={condition.id}>
                          {condition.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {hasFieldError('currentCondition') && (
                    <p className="text-sm text-red-600">{getFieldError('currentCondition')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  {asset ? (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        formData.status === 'Active'
                          ? 'bg-green-100 text-green-800'
                          : formData.status === 'Repairing'
                          ? 'bg-yellow-100 text-yellow-800'
                          : formData.status === 'Stored'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {formData.status}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">Status cannot be modified through this form</p>
                    </div>
                  ) : (
                    <Select
                      value={formData.status}
                      onValueChange={(value) => handleInputChange('status', value)}
                      required
                    >
                      <SelectTrigger className={hasFieldError('status') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Stored">Stored</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="remarks">Remarks</Label>
                  <Input
                    id="remarks"
                    value={formData.remarks}
                    onChange={(e) => handleInputChange('remarks', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Maintenance Information - Show when repair is needed */}
            {needsRepair && (
              <div className="space-y-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                  <h3 className="text-lg font-semibold text-yellow-800">Maintenance Required</h3>
                </div>
                <p className="text-sm text-yellow-700">
                  The selected condition "{selectedCondition?.name}" requires maintenance information. The type of repair is automatically set to "Needs Repair".
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dateOfRepair">Date of Repair *</Label>
                    <Input
                      id="dateOfRepair"
                      type="date"
                      value={maintenanceData.dateOfRepair}
                      max={today}
                      onChange={(e) => handleMaintenanceChange('dateOfRepair', e.target.value)}
                      required={needsRepair}
                      className={hasFieldError('maintenance_dateOfRepair') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                    />
                    {hasFieldError('maintenance_dateOfRepair') && (
                      <p className="text-sm text-red-600">{getFieldError('maintenance_dateOfRepair')}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="repairPersonnel">Who Repaired It *</Label>
                    <Input
                      id="repairPersonnel"
                      value={maintenanceData.repairPersonnel}
                      onChange={(e) => handleMaintenanceChange('repairPersonnel', e.target.value)}
                      placeholder="Enter name of repair personnel or Insitution"
                      required={needsRepair}
                      className={hasFieldError('maintenance_repairPersonnel') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                    />
                    {hasFieldError('maintenance_repairPersonnel') && (
                      <p className="text-sm text-red-600">{getFieldError('maintenance_repairPersonnel')}</p>
                    )}
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="maintenanceRemarks">Remarks</Label>
                    <Textarea
                      id="maintenanceRemarks"
                      value={maintenanceData.remarks}
                      onChange={(e) => handleMaintenanceChange('remarks', e.target.value)}
                      placeholder="Additional maintenance notes"
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Purchase Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Purchase Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vendorName">Vendor Name</Label>
                  <Input
                    id="vendorName"
                    value={formData.vendorName}
                    onChange={(e) => handleInputChange('vendorName', e.target.value)}
                    placeholder="Leave blank for 'unknown'"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="costValue">Cost/Value</Label>
                  <Input
                    id="costValue"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.costValue}
                    onChange={(e) => handleInputChange('costValue', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salvageValue">Salvage Value</Label>
                  <Input
                    id="salvageValue"
                    type="number"
                    step="0.01"
                    min="0"
                    max={formData.costValue}
                    value={formData.salvageValue}
                    onChange={(e) => handleInputChange('salvageValue', parseFloat(e.target.value) || 0)}
                    placeholder="Expected end-of-life value"
                  />
                  <p className="text-sm text-muted-foreground">
                    Estimated value at end of useful life
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="warrantyEndDate">Warranty End Date</Label>
                  <Input
                    id="warrantyEndDate"
                    type="date"
                    value={formData.warrantyEndDate || ''}
                    min={formData.purchaseDate}
                    onChange={(e) => handleInputChange('warrantyEndDate', e.target.value)}
                    placeholder="Select warranty end date (optional)"
                  />
                  <p className="text-xs text-gray-500">
                    Optional. Warranty starts from purchase date and uses vendor as provider.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="warrantyDurationMonths">Warranty Duration (Calculated)</Label>
                  <Input
                    id="warrantyDurationMonths"
                    type="text"
                    value={formData.warrantyDurationMonths ? `${formData.warrantyDurationMonths} months` : 'Not specified'}
                    readOnly
                    className="bg-gray-50 text-gray-600"
                  />
                  <p className="text-xs text-gray-500">
                    Automatically calculated from purchase date to warranty end date.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="warrantyInfo">Warranty Information</Label>
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                  {formData.warrantyEndDate && formData.purchaseDate ? (
                    <div className="text-sm">
                      <p><strong>Provider:</strong> {formData.vendorName || 'Unknown'}</p>
                      <p><strong>Start Date:</strong> {new Date(formData.purchaseDate).toLocaleDateString()}</p>
                      <p><strong>End Date:</strong> {new Date(formData.warrantyEndDate).toLocaleDateString()}</p>
                      <p><strong>Duration:</strong> {formData.warrantyDurationMonths || 0} months</p>
                      <p className="text-gray-600 mt-1">
                        Warranty countdown and status will be calculated automatically
                      </p>
                    </div>
                  ) : (
                    <span className="text-gray-500 text-sm">No warranty specified - please select warranty end date</span>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="warrantyPicture">Warranty Picture/Document</Label>
                <Input
                  id="warrantyPicture"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const validationError = validateFileType(file, 'warranty picture/document');
                      if (validationError) {
                        setFileValidationErrors(prev => ({ ...prev, warranty: validationError }));
                        setWarrantyPictureFile(null);
                        // Clear the file input
                        e.target.value = '';
                      } else {
                        setFileValidationErrors(prev => ({ ...prev, warranty: undefined }));
                        setWarrantyPictureFile(file);
                      }
                    }
                  }}
                  className="cursor-pointer"
                />
                <p className="text-xs text-gray-500">
                  Upload warranty document or certificate (Only JPG and PNG files accepted, max 10MB)
                </p>
                {fileValidationErrors.warranty && (
                  <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800">
                      {fileValidationErrors.warranty}
                    </p>
                  </div>
                )}
                {formData.warrantyPicture && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-sm text-blue-800">
                      Current warranty document: 
                      <a 
                        href={formData.warrantyPicture} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="ml-1 underline hover:text-blue-600"
                      >
                        View Document
                      </a>
                    </p>
                  </div>
                )}
                {warrantyPictureFile && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      New file selected: {warrantyPictureFile.name} ({(warrantyPictureFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  </div>
                )}
              </div>

              {/* Useful Life Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="usefulLifeEndDate">Useful Life End Date</Label>
                  <Input
                    id="usefulLifeEndDate"
                    type="date"
                    value={formData.usefulLifeEndDate || ''}
                    min={formData.purchaseDate}
                    onChange={(e) => handleInputChange('usefulLifeEndDate', e.target.value)}
                    placeholder="Select useful life end date (optional)"
                  />
                  <p className="text-xs text-gray-500">
                    Optional. Useful life countdown starts from purchase date.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="usefulLifeInfo">Useful Life Information</Label>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                    {formData.usefulLifeEndDate && formData.purchaseDate ? (
                      <div className="text-sm">
                        <p><strong>Start Date:</strong> {new Date(formData.purchaseDate).toLocaleDateString()}</p>
                        <p><strong>End Date:</strong> {new Date(formData.usefulLifeEndDate).toLocaleDateString()}</p>
                        <p className="text-gray-600 mt-1">
                          Useful life countdown and expiration alerts will be calculated automatically
                        </p>
                      </div>
                    ) : (
                      <span className="text-gray-500 text-sm">No useful life specified - please select useful life end date</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Depreciation Information */}
              {/* {formData.costValue > 0 && formData.usefulLifeEndDate && formData.purchaseDate && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="depreciationInfo">Depreciation Information</Label>
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      {(() => {
                        const depreciation = calculateDepreciation();
                        return (
                          <div className="text-sm space-y-1">
                            <p><strong>Annual Depreciation:</strong> ₱{depreciation.annualDepreciation.toFixed(2)}</p>
                            <p><strong>Depreciable Amount:</strong> ₱{depreciation.depreciableAmount.toFixed(2)}</p>
                            <p><strong>Useful Life:</strong> {depreciation.usefulLifeYears.toFixed(1)} years</p>
                            <p><strong>Current Age:</strong> {depreciation.currentAge.toFixed(1)} years</p>
                            <p><strong>Current Book Value:</strong> ₱{depreciation.currentBookValue.toFixed(2)}</p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="depreciationFormula">Depreciation Formula</Label>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <div className="text-sm space-y-1">
                        <p><strong>Formula:</strong> (Cost - Salvage Value) ÷ Useful Life</p>
                        <p><strong>Calculation:</strong> (₱{formData.costValue} - ₱{formData.salvageValue}) ÷ {calculateDepreciation().usefulLifeYears.toFixed(1)} years</p>
                        <p className="text-gray-600 mt-2">
                          Straight-line depreciation method is used for this calculation.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )} */}
            </div>

            {/* Employee Agreement Forms */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Employee Agreement Forms</h3>
              <div className="space-y-2">
                <Label htmlFor="employeeAgreementForm">Add New Agreement Form Document</Label>
                <Input
                  id="employeeAgreementForm"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const validationError = validateFileType(file, 'employee agreement form');
                      if (validationError) {
                        setFileValidationErrors(prev => ({ ...prev, agreement: validationError }));
                        setEmployeeAgreementFile(null);
                        // Clear the file input
                        e.target.value = '';
                      } else {
                        setFileValidationErrors(prev => ({ ...prev, agreement: undefined }));
                        setEmployeeAgreementFile(file);
                      }
                    }
                  }}
                  className="cursor-pointer"
                />
                <p className="text-xs text-gray-500">
                  Upload a new signed employee agreement form (Only JPG and PNG files accepted, max 10MB). This will be added to the asset's agreement form collection.
                </p>
                {fileValidationErrors.agreement && (
                  <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800">
                      {fileValidationErrors.agreement}
                    </p>
                  </div>
                )}
                {formData.employeeAgreementForms && formData.employeeAgreementForms.length > 0 && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-sm text-blue-800">
                      Existing agreement forms: {formData.employeeAgreementForms.length} file{formData.employeeAgreementForms.length > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      View existing forms in the asset details after saving. Uploading a new file will add to the collection.
                    </p>
                  </div>
                )}
                {employeeAgreementFile && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      New file selected: {employeeAgreementFile.name} ({(employeeAgreementFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Asset Assignment and Location */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Asset Assignment and Location</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="originallyIssuedTo">Originally Issued To *</Label>
                  {asset && !isActive && !isEditFormStored ? (
                    // Read-only when editing and not active
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className="text-gray-700">
                        {activeEmployees.find(emp => emp.id === formData.originallyIssuedTo)?.name || 'Unknown Employee'}
                        {activeEmployees.find(emp => emp.id === formData.originallyIssuedTo)?.department?.name &&
                          ` - ${activeEmployees.find(emp => emp.id === formData.originallyIssuedTo)?.department?.name}`}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">This field cannot be modified when editing</p>
                    </div>
                  ) : (
                    // Editable when creating or editing an active asset
                    <>
                      <Select 
                        value={formData.originallyIssuedTo} 
                        onValueChange={(value) => handleInputChange('originallyIssuedTo', value)}
                        required={!isStored}
                        disabled={isAddFormStored}
                      >
                        <SelectTrigger className={hasFieldError('originallyIssuedTo') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                          <SelectValue placeholder="Select employee" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeEmployees.map((employee) => (
                            <SelectItem key={employee.id} value={employee.id}>
                              {employee.name} - {employee.department.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {hasFieldError('originallyIssuedTo') && (
                        <p className="text-sm text-red-600">{getFieldError('originallyIssuedTo')}</p>
                      )}
                    </>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currentlyIssuedTo">Currently Issued To *</Label>
                  {asset && !isActive && !isEditFormStored ? (
                    // Read-only when editing and not active
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className="text-gray-700">
                        {activeEmployees.find(emp => emp.id === formData.currentlyIssuedTo)?.name || 'Unknown Employee'}
                        {activeEmployees.find(emp => emp.id === formData.currentlyIssuedTo)?.department?.name &&
                          ` - ${activeEmployees.find(emp => emp.id === formData.currentlyIssuedTo)?.department?.name}`}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">This field cannot be modified when editing</p>
                    </div>
                  ) : (
                    <Select
                      value={formData.currentlyIssuedTo}
                      onValueChange={(value) => handleInputChange('currentlyIssuedTo', value)}
                      required={!isStored}
                      disabled={isAddFormStored}
                    >
                      <SelectTrigger className={hasFieldError('currentlyIssuedTo') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                        <SelectValue placeholder="Select employee" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeEmployees.map((employee) => (
                          <SelectItem key={employee.id} value={employee.id}>
                            {employee.name} - {employee.department.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department *</Label>
                  {asset && !isActive && !isEditFormStored ? (
                    // Read-only when editing and not active
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className="text-gray-700">
                        {activeDepartments.find(dep => dep.id === formData.department)?.name || 'Unknown Department'}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">This field cannot be modified when editing</p>
                    </div>
                  ) : (
                    <Select
                      value={formData.department}
                      onValueChange={(value) => handleInputChange('department', value)}
                      required={!isStored}
                      disabled={isAddFormStored}
                    >
                      <SelectTrigger className={hasFieldError('department') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeDepartments.map((department) => (
                          <SelectItem key={department.id} value={department.id}>
                            {department.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Select
                    value={formData.location}
                    onValueChange={(value) => handleInputChange('location', value)}
                    required
                    disabled={isAddFormStored && !(true)}
                  >
                    <SelectTrigger className={hasFieldError('location') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeLocations.map((location) => {
                        const locationDisplayName = location.parentId ? `${location.parentId} - ${location.name}` : location.name;
                        return (
                          <SelectItem key={location.id} value={location.id}>
                            {locationDisplayName}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {hasFieldError('location') && (
                    <p className="text-sm text-red-600">{getFieldError('location')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="conditionAtAssignment">Condition at Assignment *</Label>
                  {asset && !isActive && !isEditFormStored ? (
                    // Read-only when editing and not active
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className="text-gray-700">
                        {activeConditions.find(c => c.id === formData.conditionAtAssignment)?.name || 'Unknown Condition'}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">This field cannot be modified when editing</p>
                    </div>
                  ) : (
                    <Select
                      value={formData.conditionAtAssignment}
                      onValueChange={(value) => handleInputChange('conditionAtAssignment', value)}
                      required={!isStored}
                      disabled={isAddFormStored}
                    >
                      <SelectTrigger className={hasFieldError('conditionAtAssignment') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeConditions.map((condition) => (
                          <SelectItem key={condition.id} value={condition.id}>
                            {condition.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateOfIssue">Date of Issue *</Label>
                  {asset && !isActive ? (
                    // Read-only when editing and not active
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                      <span className="text-gray-700">
                        {formData.dateOfIssue ? new Date(formData.dateOfIssue).toLocaleDateString() : 'N/A'}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">This field cannot be modified when editing</p>
                    </div>
                  ) : (
                    <Input
                      id="dateOfIssue"
                      type="date"
                      value={formData.dateOfIssue}
                      max={today}
                      onChange={(e) => handleInputChange('dateOfIssue', e.target.value)}
                      required={!isStored}
                      disabled={isAddFormStored}
                      className={hasFieldError('dateOfIssue') ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}
                    />
                  )}
                </div>
                
              </div>
            </div>

            <div className="flex justify-end space-x-4">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              {asset && (
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={handleStoreAsset}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  Store Asset
                </Button>
              )}
              <Button type="submit">
                {asset ? 'Update Asset' : 'Create Asset'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {showUpdateConfirmation && pendingFormData && (
        <AlertDialog open={showUpdateConfirmation} onOpenChange={(open) => {
          if (!open) {
            setShowUpdateConfirmation(false);
            setPendingFormData(null);
          }
        }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {pendingFormData.status === 'Stored' && asset 
                  ? 'Confirm Store Asset' 
                  : asset 
                    ? 'Confirm Asset Update' 
                    : 'Confirm Asset Creation'
                }
              </AlertDialogTitle>
              <AlertDialogDescription>
                {pendingFormData.status === 'Stored' && asset
                  ? `Are you sure you want to store the asset "${pendingFormData.assetName}" (${pendingFormData.newCode})? This will change the status to "Stored" but preserve all asset data.`
                  : asset 
                    ? `Are you sure you want to update the asset "${pendingFormData.assetName}" (${pendingFormData.newCode})?`
                    : `Are you sure you want to create the new asset "${pendingFormData.assetName}" (${pendingFormData.newCode})?`
                }
                <br />
                <br />
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => {
                setShowUpdateConfirmation(false);
                setPendingFormData(null);
              }}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction onClick={() => {
                if (pendingFormData) {
                  onSave(pendingFormData, warrantyPictureFile || undefined, employeeAgreementFile || undefined);
                  setShowUpdateConfirmation(false);
                  setPendingFormData(null);
                }
              }}>
                {pendingFormData.status === 'Stored' && asset
                  ? 'Store Asset'
                  : asset 
                    ? 'Update Asset' 
                    : 'Create Asset'
                }
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

export default AssetForm;
