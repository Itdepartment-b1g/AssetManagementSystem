import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Asset } from '@/types/asset';
import { Location } from '@/types/employee';
import { ArrowLeft, Edit, Printer, FileText } from 'lucide-react';
import { getCurrentUser, hasRole } from './LoginForm';
import { EmployeeAgreementDialog } from './EmployeeAgreementDialog';
import { toast } from '@/hooks/use-toast';

interface AssetDetailsProps {
  asset: Asset;
  onEdit: () => void;
  onBack: () => void;
  isReadOnly?: boolean;
  locations: Location[];
}

const AssetDetails = ({ asset, onEdit, onBack, isReadOnly = false, locations }: AssetDetailsProps) => {
  // Check user role
  const isAdmin = hasRole('Admin');
  const currentUser = getCurrentUser();

  // Calculate warranty information
  const getWarrantyInfo = () => {
    if (!asset.warrantyEndDate || !asset.purchaseDate) {
      return { status: 'Not Applicable', message: 'No warranty information available' };
    }

    const now = new Date();
    const startDate = new Date(asset.purchaseDate);
    const endDate = new Date(asset.warrantyEndDate);

    // Calculate difference in months and days
    let diffMonths = 0;
    let diffDays = 0;
    let isExpired = false;

    if (now > endDate) {
      // Warranty expired - calculate how long ago
      isExpired = true;
      const tempDate = new Date(endDate);
      
      while (tempDate < now) {
        const nextMonth = new Date(tempDate);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        
        if (nextMonth <= now) {
          diffMonths++;
          tempDate.setMonth(tempDate.getMonth() + 1);
        } else {
          diffDays = Math.floor((now.getTime() - tempDate.getTime()) / (1000 * 60 * 60 * 24));
          break;
        }
      }
    } else {
      // Warranty still active - calculate remaining time
      const tempDate = new Date(now);
      
      while (tempDate < endDate) {
        const nextMonth = new Date(tempDate);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        
        if (nextMonth <= endDate) {
          diffMonths++;
          tempDate.setMonth(tempDate.getMonth() + 1);
        } else {
          diffDays = Math.floor((endDate.getTime() - tempDate.getTime()) / (1000 * 60 * 60 * 24));
          break;
        }
      }
    }

    // Format the message
    let message = '';
    if (diffMonths > 0 && diffDays > 0) {
      message = `${diffMonths} month${diffMonths > 1 ? 's' : ''} ${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else if (diffMonths > 0) {
      message = `${diffMonths} month${diffMonths > 1 ? 's' : ''}`;
    } else if (diffDays > 0) {
      message = `${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else {
      message = isExpired ? 'Just expired' : 'Expires today';
    }

    return {
      status: asset.warrantyStatus || (isExpired ? 'Expired' : 'Active'),
      message: isExpired ? `Expired ${message} ago` : `${message} remaining`,
      startDate: startDate,
      endDate: endDate,
      isExpired: isExpired,
      monthsRemaining: isExpired ? 0 : diffMonths,
      daysRemaining: isExpired ? 0 : diffDays,
      monthsExpired: isExpired ? diffMonths : 0,
      daysExpired: isExpired ? diffDays : 0,
      warrantyProvider: asset.vendorName || 'Unknown'
    };
  };

  const warrantyInfo = getWarrantyInfo();

  // Calculate asset age in days
  const getAssetAge = () => {
    const purchaseDate = new Date(asset.purchaseDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - purchaseDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return {
      days: diffDays,
      formattedAge: diffDays === 1 ? `${diffDays} day old` : `${diffDays} days old`
    };
  };

  const assetAge = getAssetAge();

  // Calculate depreciation information
  const getDepreciationInfo = () => {
    const cost = asset.costValue || 0;
    const salvage = asset.salvageValue || 0;
    const purchaseDate = new Date(asset.purchaseDate);
    const usefulLifeEnd = asset.usefulLifeEndDate ? new Date(asset.usefulLifeEndDate) : null;
    
    if (!usefulLifeEnd || cost <= 0) {
      return {
        annualDepreciation: 0,
        usefulLifeYears: 0,
        depreciableAmount: 0,
        currentAge: 0,
        currentBookValue: cost,
        hasDepreciationInfo: false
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
      currentBookValue,
      hasDepreciationInfo: true
    };
  };

  const depreciationInfo = getDepreciationInfo();

  // Calculate useful life information
  const getUsefulLifeInfo = () => {
    if (!asset.usefulLifeEndDate || !asset.purchaseDate) {
      return { status: 'Not Applicable', message: 'No useful life information available' };
    }

    const now = new Date();
    const startDate = new Date(asset.purchaseDate);
    const endDate = new Date(asset.usefulLifeEndDate);

    // Calculate difference in months and days
    let diffMonths = 0;
    let diffDays = 0;
    let isExpired = false;

    if (now > endDate) {
      // Useful life expired - calculate how long ago
      isExpired = true;
      const tempDate = new Date(endDate);
      
      while (tempDate < now) {
        const nextMonth = new Date(tempDate);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        
        if (nextMonth <= now) {
          diffMonths++;
          tempDate.setMonth(tempDate.getMonth() + 1);
        } else {
          diffDays = Math.floor((now.getTime() - tempDate.getTime()) / (1000 * 60 * 60 * 24));
          break;
        }
      }
    } else {
      // Useful life still active - calculate remaining time
      const tempDate = new Date(now);
      
      while (tempDate < endDate) {
        const nextMonth = new Date(tempDate);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        
        if (nextMonth <= endDate) {
          diffMonths++;
          tempDate.setMonth(tempDate.getMonth() + 1);
        } else {
          diffDays = Math.floor((endDate.getTime() - tempDate.getTime()) / (1000 * 60 * 60 * 24));
          break;
        }
      }
    }

    // Format the message
    let message = '';
    if (diffMonths > 0 && diffDays > 0) {
      message = `${diffMonths} month${diffMonths > 1 ? 's' : ''} ${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else if (diffMonths > 0) {
      message = `${diffMonths} month${diffMonths > 1 ? 's' : ''}`;
    } else if (diffDays > 0) {
      message = `${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else {
      message = isExpired ? 'Just expired' : 'Expires today';
    }

    return {
      status: isExpired ? 'Expired' : 'Active',
      message: isExpired ? `Expired ${message} ago` : `${message} remaining`,
      startDate: startDate,
      endDate: endDate,
      isExpired: isExpired,
      monthsRemaining: isExpired ? 0 : diffMonths,
      daysRemaining: isExpired ? 0 : diffDays,
      monthsExpired: isExpired ? diffMonths : 0,
      daysExpired: isExpired ? diffDays : 0
    };
  };

  const usefulLifeInfo = getUsefulLifeInfo();

  const getFormattedLocation = (locationName: string) => {
    const location = locations.find(loc => loc.name === locationName);
    if (!location) return locationName;

    // If location has a parentId, that's the prefix we want to show
    if (location.parentId) {
      return `${location.parentId} - ${location.name}`;
    }

    // If location is itself a parent (others have it as parentId)
    const isParent = locations.some(loc => loc.parentId === location.id);
    if (isParent) {
      return `${location.name} - Main`;
    }

    return location.name;
  };

  // Function-level safety check for edit functionality
  const handleEdit = () => {
    if (asset.status === 'Inactive') {
      toast({
        title: "Cannot Edit Inactive Asset",
        description: "This asset is inactive and cannot be edited.",
        variant: "destructive",
      });
      return;
    }
    onEdit();
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Asset Details - ${asset.assetName}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              margin: 20px;
              color: #333;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #333;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .asset-title {
              font-size: 24px;
              font-weight: bold;
              margin-bottom: 10px;
            }
            .asset-code {
              font-size: 18px;
              color: #666;
            }
            .section {
              margin-bottom: 30px;
            }
            .section-title {
              font-size: 18px;
              font-weight: bold;
              border-bottom: 1px solid #ccc;
              padding-bottom: 5px;
              margin-bottom: 15px;
              color: #333;
            }
            .details-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
              margin-bottom: 20px;
            }
            .detail-item {
              margin-bottom: 10px;
            }
            .detail-label {
              font-weight: bold;
              color: #555;
              font-size: 14px;
            }
            .detail-value {
              margin-top: 2px;
              font-size: 14px;
            }
            .status-badge {
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 12px;
              font-weight: bold;
            }
            .status-active {
              background-color: #d4edda;
              color: #155724;
            }
            .status-repairing {
              background-color: #fff3cd;
              color: #856404;
            }
            .status-inactive {
              background-color: #f8d7da;
              color: #721c24;
            }
            .status-stored {
              background-color: #dbeafe;
              color: #1e40af;
            }
            .maintenance-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
            }
            .maintenance-table th,
            .maintenance-table td {
              border: 1px solid #ddd;
              padding: 8px;
              text-align: left;
            }
            .maintenance-table th {
              background-color: #f5f5f5;
              font-weight: bold;
              font-size: 12px;
            }
            .maintenance-table td {
              font-size: 11px;
            }
            @media print {
              body { margin: 0; }
              .header { page-break-after: avoid; }
              .section { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="asset-title">${asset.assetName}</div>
            <div class="asset-code">Asset Code: ${asset.newCode}</div>
          </div>

          <div class="section">
            <div class="section-title">Asset Information</div>
            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">Asset Name</div>
                <div class="detail-value">${asset.assetName}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Asset Type</div>
                <div class="detail-value">${asset.assetType}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">New Code</div>
                <div class="detail-value">${asset.newCode}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Device ID/Serial No.</div>
                <div class="detail-value">${asset.deviceId}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Purchase Date</div>
                <div class="detail-value">${new Date(asset.purchaseDate).toLocaleDateString()}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Asset Condition and Status</div>
            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">Current Condition</div>
                <div class="detail-value">${asset.currentCondition}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Status</div>
                <div class="detail-value">
                  <span class="status-badge ${asset.status === 'Active' ? 'status-active' : asset.status === 'Repairing' ? 'status-repairing' : asset.status === 'Stored' ? 'status-stored' : 'status-inactive'}">
                    ${asset.status}
                  </span>
                </div>
              </div>
            </div>
            <div class="detail-item">
              <div class="detail-label">Remarks</div>
              <div class="detail-value">${asset.remarks || 'No remarks'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Purchase Details</div>
            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">Vendor Name</div>
                <div class="detail-value">${asset.vendorName}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Cost/Value</div>
                <div class="detail-value">₱{asset.costValue.toLocaleString()}</div>
              </div>
            </div>
          </div>

          ${asset.warrantyEndDate || asset.warrantyDurationMonths ? `
            <div class="section">
              <div class="section-title">Warranty Information</div>
              <div class="details-grid">
                <div class="detail-item">
                  <div class="detail-label">Warranty Provider</div>
                  <div class="detail-value">${warrantyInfo.warrantyProvider}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Warranty Status</div>
                  <div class="detail-value">
                    <span class="status-badge ${warrantyInfo.isExpired ? 'status-inactive' : warrantyInfo.status === 'Near Expiration' ? 'status-repairing' : 'status-active'}">
                      ${warrantyInfo.status}
                    </span>
                  </div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Warranty Start Date</div>
                  <div class="detail-value">${warrantyInfo.startDate.toLocaleDateString()}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Warranty End Date</div>
                  <div class="detail-value">${warrantyInfo.endDate.toLocaleDateString()}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Warranty Duration</div>
                  <div class="detail-value">${asset.warrantyDurationMonths || 0} months</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Warranty Countdown</div>
                  <div class="detail-value">${warrantyInfo.message}</div>
                </div>
              </div>
            </div>
          ` : ''}

          <div class="section">
            <div class="section-title">Asset Assignment and Location</div>
            <div class="details-grid">
              <div class="detail-item">
                <div class="detail-label">Originally Issued To</div>
                <div class="detail-value">${asset.originallyIssuedTo}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Currently Issued To</div>
                <div class="detail-value">${asset.currentlyIssuedTo}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Department</div>
                <div class="detail-value">${asset.department}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Location</div>
                <div class="detail-value">${getFormattedLocation(asset.location)}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Condition at Assignment</div>
                <div class="detail-value">${asset.conditionAtAssignment}</div>
              </div>
              <div class="detail-item">
                <div class="detail-label">Date of Issue</div>
                <div class="detail-value">${new Date(asset.dateOfIssue).toLocaleDateString()}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Maintenance History</div>
            ${asset.maintenanceHistory.length > 0 ? `
              <table class="maintenance-table">
                <thead>
                  <tr>
                    <th>Date of Repair</th>
                    <th>Condition</th>
                    <th>Repair Personnel</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  ${asset.maintenanceHistory.map(record => `
                    <tr>
                      <td>${new Date(record.dateOfRepair).toLocaleDateString()}</td>
                      <td>${record.typeOfRepair?.name || 'Maintenance'}</td>
                      <td>${record.repairPersonnel}</td>
                      <td>${record.remarks || '-'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : 
              '<div class="detail-value">No maintenance records found</div>'
            }
          </div>

          ${asset.isDisposed ? `
            <div class="section">
              <div class="section-title">Disposal Information</div>
              <div class="details-grid">
                <div class="detail-item">
                  <div class="detail-label">Disposal Date</div>
                  <div class="detail-value">${asset.disposalDate ? new Date(asset.disposalDate).toLocaleDateString() : 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Disposal Method</div>
                  <div class="detail-value">${asset.disposalMethod || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Disposal Value</div>
                  <div class="detail-value">₱{asset.disposalValue ? asset.disposalValue.toLocaleString() : 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Disposal Reason</div>
                  <div class="detail-value">${asset.disposalReason || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Approved By</div>
                  <div class="detail-value">${asset.disposalApprovedBy || 'N/A'}</div>
                </div>
              </div>
            </div>
          ` : ''}

          <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #666;">
            Printed on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={onBack}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <CardTitle>{asset.assetName}</CardTitle>
                  {(asset.warrantyEndDate || asset.warrantyDurationMonths) && (
                    <span className={`inline-flex px-2 py-1 text-xs rounded-full font-medium ${
                      warrantyInfo.isExpired 
                        ? 'bg-red-100 text-red-800' 
                        : warrantyInfo.status === 'Near Expiration'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      Warranty: {warrantyInfo.status}
                    </span>
                  )}
                  {asset.usefulLifeEndDate && (
                    <span className={`inline-flex px-2 py-1 text-xs rounded-full font-medium ${
                      usefulLifeInfo.isExpired 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      Useful Life: {usefulLifeInfo.status}
                    </span>
                  )}
                  <span className="inline-flex px-2 py-1 text-xs rounded-full font-medium bg-blue-100 text-blue-800">
                    {assetAge.formattedAge}
                  </span>
                </div>
                <CardDescription>Asset Details</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
              {!isReadOnly && isAdmin && (
                <Button 
                  onClick={handleEdit}
                  disabled={asset.status === 'Inactive'}
                  className={asset.status === 'Inactive' ? 'opacity-50 cursor-not-allowed' : ''}
                  title={asset.status === 'Inactive' ? 'Cannot edit inactive assets' : 'Edit Asset'}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Asset
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Asset Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Asset Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Asset Name</p>
                <p className="text-sm">{asset.assetName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Asset Type</p>
                <p className="text-sm">{asset.assetType}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">New Code</p>
                <p className="text-sm">{asset.newCode}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Device ID/Serial No.</p>
                <p className="text-sm">{asset.deviceId}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Purchase Date</p>
                <p className="text-sm">{new Date(asset.purchaseDate).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {/* Asset Condition and Status */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Asset Condition and Status</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Current Condition</p>
                <p className="text-sm">{asset.currentCondition}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Status</p>
                <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                  asset.status === 'Active' 
                    ? 'bg-green-100 text-green-800' 
                    : asset.status === 'Repairing'
                    ? 'bg-yellow-100 text-yellow-800'
                    : asset.status === 'Stored'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {asset.status}
                </span>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-gray-500">Remarks</p>
                <p className="text-sm">{asset.remarks || 'No remarks'}</p>
              </div>
            </div>
          </div>

          {/* Purchase Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Purchase Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Vendor Name</p>
                <p className="text-sm">{asset.vendorName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Cost/Value</p>
                <p className="text-sm">₱{asset.costValue.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Salvage Value</p>
                <p className="text-sm">₱{(asset.salvageValue || 0).toLocaleString()}</p>
              </div>
              {depreciationInfo.hasDepreciationInfo && (
                <div>
                  <p className="text-sm font-medium text-gray-500">Current Book Value</p>
                  <p className="text-sm font-semibold text-blue-600">₱{depreciationInfo.currentBookValue.toLocaleString()}</p>
                </div>
              )}
            </div>
          </div>

          {/* Depreciation Information */}
          {depreciationInfo.hasDepreciationInfo && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Depreciation Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Annual Depreciation</p>
                  <p className="text-sm">₱{depreciationInfo.annualDepreciation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Depreciable Amount</p>
                  <p className="text-sm">₱{depreciationInfo.depreciableAmount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Useful Life</p>
                  <p className="text-sm">{depreciationInfo.usefulLifeYears.toFixed(1)} years</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Current Age</p>
                  <p className="text-sm">{depreciationInfo.currentAge.toFixed(1)} years</p>
                </div>
              </div>
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-sm font-medium text-blue-800">Depreciation Method: Straight-Line</p>
                <p className="text-sm text-blue-700">
                  Formula: (₱{asset.costValue.toLocaleString()} - ₱{(asset.salvageValue || 0).toLocaleString()}) ÷ {depreciationInfo.usefulLifeYears.toFixed(1)} years = ₱{depreciationInfo.annualDepreciation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per year
                </p>
              </div>
            </div>
          )}

          {/* Warranty Information */}
          {(asset.warrantyEndDate || asset.warrantyDurationMonths) && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Asset Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Warranty Provider</p>
                  <p className="text-sm">{warrantyInfo.warrantyProvider}</p>
                </div>
                {/* <div>
                  <p className="text-sm font-medium text-gray-500">Warranty Status</p>
                  <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                    warrantyInfo.isExpired 
                      ? 'bg-red-100 text-red-800' 
                      : warrantyInfo.status === 'Near Expiration'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {warrantyInfo.status}
                  </span>
                </div> */}
                <div>
                  <p className="text-sm font-medium text-gray-500">Warranty Start Date</p>
                  <p className="text-sm">{warrantyInfo.startDate.toLocaleDateString()}</p>
                </div>
             
                <div>
                  <p className="text-sm font-medium text-gray-500">Warranty Duration</p>
                  <p className="text-sm">{asset.warrantyDurationMonths || 0} months</p>
                </div>
             
                <div>
                  <p className="text-sm font-medium text-gray-500">Warranty End Date</p>
                  <p className="text-sm">{warrantyInfo.endDate.toLocaleDateString()}</p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Warranty Countdown</p>
                  <p className={`text-sm font-medium ${
                    warrantyInfo.isExpired 
                      ? 'text-red-600' 
                      : warrantyInfo.status === 'Near Expiration'
                      ? 'text-yellow-600'
                      : 'text-green-600'
                  }`}>
                    {warrantyInfo.message}
                  </p>
                </div>
                
                {asset.warrantyPicture && (
                  <div className="md:col-span-2">
                    <p className="text-sm font-medium text-gray-500">Warranty Document</p>
                    <div className="mt-2">
                      <a 
                        href={asset.warrantyPicture} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      >
                        View Warranty Document
                      </a>
                    </div>
                  </div>
                )}
               
              </div>
            </div>
          )}

          {/* Useful Life Information */}
          {asset.usefulLifeEndDate && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Useful Life Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Useful Life Start Date</p>
                  <p className="text-sm">{usefulLifeInfo.startDate.toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Useful Life End Date</p>
                  <p className="text-sm">{usefulLifeInfo.endDate.toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Useful Life Status</p>
                  <span className={`inline-flex px-2 py-1 text-xs rounded-full font-medium ${
                    usefulLifeInfo.isExpired 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {usefulLifeInfo.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Useful Life Countdown</p>
                  <p className={`text-sm font-medium ${
                    usefulLifeInfo.isExpired 
                      ? 'text-red-600' 
                      : 'text-purple-600'
                  }`}>
                    {usefulLifeInfo.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Employee Agreement Forms */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Employee Agreement Forms</h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Agreement Documents</p>
                <div className="mt-2">
                  <EmployeeAgreementDialog
                    assetId={asset._id || ''}
                    assetName={asset.assetName}
                    assetCode={asset.newCode}
                  >
                    <Button 
                      variant="outline"
                      className="inline-flex items-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      View Agreement Forms
                      {asset.employeeAgreementForms && asset.employeeAgreementForms.length > 0 && (
                        <span className="ml-1 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                          {asset.employeeAgreementForms.length}
                        </span>
                      )}
                    </Button>
                  </EmployeeAgreementDialog>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Signed agreement forms for asset assignment history
                </p>
              </div>
            </div>
          </div>

          {/* Asset Assignment and Location */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Asset Assignment and Location</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Originally Issued To</p>
                <p className="text-sm">{asset.originallyIssuedTo}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Currently Issued To</p>
                <p className="text-sm">{asset.currentlyIssuedTo}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Department</p>
                <p className="text-sm">{asset.department}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Location</p>
                <p className="text-sm">{getFormattedLocation(asset.location)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Condition at Assignment</p>
                <p className="text-sm">{asset.conditionAtAssignment}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Date of Issue</p>
                <p className="text-sm">{new Date(asset.dateOfIssue).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {/* Maintenance History */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">History</h3>
            {asset.maintenanceHistory.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date of Repair
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Condition
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Repair Personnel
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Remarks
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {asset.maintenanceHistory.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(record.dateOfRepair).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {record.typeOfRepair?.name || 'Maintenance'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {record.repairPersonnel}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {record.remarks || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">No maintenance records found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AssetDetails;
