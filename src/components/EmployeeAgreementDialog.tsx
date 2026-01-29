import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Trash2, Eye, FileText } from 'lucide-react';
import { assetService } from '@/services/assetService';
import { toast } from '@/hooks/use-toast';
import { getCurrentUser, hasRole } from './LoginForm';

interface EmployeeAgreementForm {
  _id: string;
  filePath: string;
  fileName: string;
  uploadDate: string;
  employeeName: string;
  employeeId: { id: string; name: string; email: string } | null;
  uploadedBy?: string;
  isActive: boolean;
}

interface EmployeeAgreementDialogProps {
  assetId: string;
  assetName: string;
  assetCode: string;
  children: React.ReactNode;
}

export function EmployeeAgreementDialog({
  assetId,
  assetName,
  assetCode,
  children,
}: EmployeeAgreementDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [agreementForms, setAgreementForms] = useState<EmployeeAgreementForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Check user role
  const isAdmin = hasRole('Admin');
  const currentUser = getCurrentUser();

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchAgreementForms = async () => {
    if (!isOpen) return;
    
    setLoading(true);
    try {
      const data = await assetService.getEmployeeAgreementForms(assetId);
      setAgreementForms(data.agreementForms);
    } catch (error) {
      console.error('Error fetching agreement forms:', error);
      toast({
        title: 'Error',
        description: 'Failed to load agreement forms',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (formId: string, fileName: string) => {
    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) {
      return;
    }

    setDeleting(formId);
    try {
      await assetService.deleteEmployeeAgreementForm(assetId, formId);
      
      // Remove the deleted form from state
      setAgreementForms(prev => prev.filter(form => form._id !== formId));
      
      toast({
        title: 'Success',
        description: `Agreement form "${fileName}" deleted successfully`,
      });
    } catch (error) {
      console.error('Error deleting agreement form:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete agreement form',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const handleView = (filePath: string) => {
    // filePath now contains the complete Cloudinary URL
    window.open(filePath, '_blank');
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  useEffect(() => {
    fetchAgreementForms();
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Employee Agreement Forms
          </DialogTitle>
          <div className="text-sm text-muted-foreground">
            {assetName} ({assetCode})
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading agreement forms...</div>
            </div>
          ) : agreementForms.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                <div className="text-muted-foreground">No agreement forms found</div>
                <div className="text-sm text-muted-foreground mt-1">
                  Upload an agreement form when creating or editing the asset
                </div>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File Name</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Upload Date</TableHead>
                  <TableHead>Uploaded By</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agreementForms.map((form) => (
                  <TableRow key={form._id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <span className="truncate max-w-[200px]" title={form.fileName}>
                          {form.fileName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{form.employeeName}</div>
                        {form.employeeId && (
                          <div className="text-sm text-muted-foreground">
                            {form.employeeId.email}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(form.uploadDate)}</TableCell>
                    <TableCell>{form.uploadedBy || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge variant={form.isActive ? 'default' : 'secondary'}>
                        {form.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleView(form.filePath)}
                          className="h-8 px-2"
                        >
                          <Eye className="w-4 h-4" />
                          <span className="sr-only">View</span>
                        </Button>
                        {isAdmin && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(form._id, form.fileName)}
                            disabled={deleting === form._id}
                            className="h-8 px-2 text-red-600 hover:text-red-700"
                          >
                            {deleting === form._id ? (
                              <div className="w-4 h-4 animate-spin border-2 border-current border-t-transparent rounded-full" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                            <span className="sr-only">Delete</span>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="border-t pt-4">
          <div className="text-sm text-muted-foreground">
            {agreementForms.length === 1 
              ? '1 agreement form' 
              : `${agreementForms.length} agreement forms`
            }
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 