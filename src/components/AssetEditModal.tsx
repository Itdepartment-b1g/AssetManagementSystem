import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Asset } from '@/types/asset';
import { assetService } from '@/services/assetService';
import { Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AssetEditModalProps {
  asset: Asset | null;
  isOpen: boolean;
  onClose: () => void;
  onAssetUpdated: () => void;
}

interface EditFormData {
  assetName: string;
  deviceId: string;
  vendorName: string;
  costValue: number;
  disposalMethod: string;
  disposalValue: number;
  disposalReason: string;
  disposalApprovedBy: string;
  disposalDate: string; // Need this for backend validation
}

const AssetEditModal = ({ asset, isOpen, onClose, onAssetUpdated }: AssetEditModalProps) => {
  const [formData, setFormData] = useState<EditFormData>({
    assetName: '',
    deviceId: '',
    vendorName: '',
    costValue: 0,
    disposalMethod: '',
    disposalValue: 0,
    disposalReason: '',
    disposalApprovedBy: '',
    disposalDate: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Update form data when asset changes
  useEffect(() => {
    if (asset) {
      console.log('AssetEditModal - Asset data received:', asset); // Debug log
      setFormData({
        assetName: asset.assetName || '',
        deviceId: asset.deviceId || asset.newCode || '', // Fallback to newCode if deviceId is missing
        vendorName: asset.vendorName || '',
        costValue: asset.costValue || 0,
        disposalMethod: asset.disposalMethod || 'Unknown',
        disposalValue: asset.disposalValue || 0,
        disposalReason: asset.disposalReason || 'No reason provided',
        disposalApprovedBy: asset.disposalApprovedBy || 'Unknown',
        disposalDate: asset.disposalDate || ''
      });
    }
  }, [asset]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset) return;

    // Show confirmation dialog instead of proceeding directly
    setShowConfirmDialog(true);
  };

  const handleConfirmUpdate = async () => {
    if (!asset) return;

    // Show loading toast
    const loadingToast = toast({
      title: "Updating Asset",
      description: "Please wait while the asset disposal information is being updated...",
      duration: 0, // Don't auto dismiss
    });

    try {
      setLoading(true);
      setError(null);
      setShowConfirmDialog(false);

      // Prepare update data - ONLY disposal fields (no asset information)
      // Include ALL disposal fields to satisfy backend validation for disposed assets
      const updateData = {
        disposalMethod: formData.disposalMethod as 'Sale' | 'Donation' | 'Recycling' | 'Destruction',
        disposalValue: formData.disposalValue,
        disposalReason: formData.disposalReason,
        disposalDate: formData.disposalDate,
        disposalApprovedBy: formData.disposalApprovedBy,
      };

      console.log('🔧 AssetEditModal - Sending update data:', updateData);
      console.log('🔧 Asset ID:', asset.id);
      await assetService.updateAsset(asset.id, updateData);
      onAssetUpdated();
      onClose();

      // Dismiss loading toast and show success toast
      loadingToast.dismiss();
      toast({
        title: "Asset Updated Successfully",
        description: `Disposal information for "${asset.assetName}" (${asset.newCode}) has been updated successfully.`,
        variant: "default",
      });
    } catch (err) {
      // Dismiss loading toast and show error toast
      loadingToast.dismiss();
      const errorMessage = err instanceof Error ? err.message : 'Failed to update asset';
      setError(errorMessage);
      console.error('Error updating asset:', err);

      toast({
        title: "Error Updating Asset",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof EditFormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!asset) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Disposed Asset</DialogTitle>
          <DialogDescription>
            Update basic information for {asset.assetName} ({asset.newCode})
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            <p className="text-sm">{error}</p>
            <button 
              onClick={() => setError(null)}
              className="mt-2 text-sm underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="border-b pb-4">
            <h3 className="text-lg font-medium mb-3">Asset Information (Read-only)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Asset Name</Label>
                <Input value={formData.assetName} disabled />
              </div>

              <div>
                <Label>Device ID/Serial No.</Label>
                <Input value={formData.deviceId} disabled />
              </div>

              <div>
                <Label>Vendor Name</Label>
                <Input value={formData.vendorName} disabled />
              </div>

              <div>
                <Label>Cost/Value (₱)</Label>
                <Input value={formData.costValue.toFixed(2)} disabled />
              </div>
            </div>
          </div>

          <div className="pt-4">
            <h3 className="text-lg font-medium mb-3">Disposal Information (Editable)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="disposalMethod">Disposal Method *</Label>
                <Select value={formData.disposalMethod} onValueChange={(value) => handleInputChange('disposalMethod', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select disposal method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sale">Sale</SelectItem>
                    <SelectItem value="Donation">Donation</SelectItem>
                    <SelectItem value="Recycling">Recycling</SelectItem>
                    <SelectItem value="Destruction">Destruction</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="disposalValue">Disposal Value (₱) *</Label>
                <Input
                  id="disposalValue"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.disposalValue}
                  onChange={(e) => handleInputChange('disposalValue', parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="disposalReason">Disposal Reason *</Label>
                <Textarea
                  id="disposalReason"
                  value={formData.disposalReason}
                  onChange={(e) => handleInputChange('disposalReason', e.target.value)}
                  rows={2}
                  placeholder="Enter reason for disposal..."
                  required
                />
              </div>

              <div>
                <Label>Approved By</Label>
                <Input
                  value={formData.disposalApprovedBy}
                  disabled
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Update Asset
            </Button>
          </div>
        </form>
      </DialogContent>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Asset Update</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update the disposal information for "{asset?.assetName}" ({asset?.newCode})?
              <br/><br/>
              <strong>Changes to be made:</strong>
              <br/>• Method: {formData.disposalMethod}
              <br/>• Value: ₱{formData.disposalValue.toFixed(2)}
              <br/>• Reason: {formData.disposalReason}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmUpdate}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Confirm Update'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};

export default AssetEditModal; 