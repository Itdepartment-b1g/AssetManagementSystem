import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { ArrowLeft, User, Users, Mail, Phone, Shield, Plus, Edit, Trash2, MapPin, Loader2, Eye, EyeOff, Key } from 'lucide-react';
import { userService, User as UserType, CreateUserRequest } from '../services/userService';
import { useToast } from '@/hooks/use-toast';
import { getCurrentUser, hasRole } from './LoginForm';

interface SettingsProps {
  onBack: () => void;
}

const Settings = ({ onBack }: SettingsProps) => {
  const [activeTab, setActiveTab] = useState('account');
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isEditMemberOpen, setIsEditMemberOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [teamLoading, setTeamLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [teamMembers, setTeamMembers] = useState<UserType[]>([]);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedProfile, setEditedProfile] = useState<UserType | null>(null);
  const [profileUpdateLoading, setProfileUpdateLoading] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const { toast } = useToast();

  const [newMember, setNewMember] = useState({
    fullName: '',
    email: '',
    contact: '',
    address: '',
    role: 'User' as 'Admin' | 'Manager' | 'User',
    password: 'Password123!'
  });

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'Admin': return 'destructive';
      case 'Manager': return 'default';
      case 'User': return 'secondary';
      default: return 'secondary';
    }
  };

  // Load data on component mount
  useEffect(() => {
    loadCurrentUser();
    loadTeamMembers();
  }, []);

  const loadCurrentUser = async () => {
    try {
      setLoading(true);
      const user = await userService.getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading current user:', error);
      toast({
        title: "Error",
        description: "Failed to load user profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      setTeamLoading(true);
      const users = await userService.getAllUsers();
      setTeamMembers(users);
    } catch (error) {
      console.error('Error loading team members:', error);
      toast({
        title: "Error",
        description: "Failed to load team members",
        variant: "destructive",
      });
    } finally {
      setTeamLoading(false);
    }
  };

  const handleAddMember = async () => {
    // Check if user is admin
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can add team members",
        variant: "destructive",
      });
      return;
    }

    // Validate required fields
    if (!newMember.fullName || !newMember.email) {
      toast({
        title: "Validation Error",
        description: "Full name and email are required",
        variant: "destructive",
      });
      return;
    }

    // Validate full name format (only letters, spaces, hyphens, apostrophes, periods)
    if (!/^[a-zA-Z\s\-'\.]+$/.test(newMember.fullName)) {
      toast({
        title: "Validation Error",
        description: "Full name can only contain letters, spaces, hyphens, apostrophes, and periods",
        variant: "destructive",
      });
      return;
    }

    // Validate contact format if provided
    if (newMember.contact && !/^\+63\d{10}$/.test(newMember.contact)) {
      toast({
        title: "Validation Error",
        description: "Contact number must be in format +63 followed by 10 digits (e.g., +639123456789)",
        variant: "destructive",
      });
      return;
    }

    // Validate address length if provided
    if (newMember.address && newMember.address.length < 10) {
      toast({
        title: "Validation Error",
        description: "Address must be at least 10 characters long",
        variant: "destructive",
      });
      return;
    }

    try {
      const createData: CreateUserRequest = {
        fullName: newMember.fullName.trim(),
        email: newMember.email.trim(),
        contact: newMember.contact.trim() || '+1234567890', // Default contact if empty
        address: newMember.address.trim() || '123 Default Street, City, State 12345', // Default address if empty
        role: newMember.role,
        password: newMember.password
      };

      await userService.createUser(createData);
      setNewMember({ fullName: '', email: '', contact: '', address: '', role: 'User', password: 'Password123!' });
      setIsAddMemberOpen(false);
      await loadTeamMembers(); // Refresh the list
      toast({
        title: "Success",
        description: `Team member added successfully with default password: Password123!`,
      });
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add team member",
        variant: "destructive",
      });
    }
  };

  const handleEditMember = (member: UserType) => {
    // Check if user is admin
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can edit team members",
        variant: "destructive",
      });
      return;
    }

    setEditingMember({ ...member });
    setIsEditMemberOpen(true);
  };

  const handleUpdateMember = async () => {
    // Check if user is admin
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can update team members",
        variant: "destructive",
      });
      return;
    }

    if (!editingMember || !editingMember.fullName || !editingMember.email) {
      toast({
        title: "Validation Error",
        description: "Full name and email are required",
        variant: "destructive",
      });
      return;
    }

    // Validate full name format
    if (!/^[a-zA-Z\s\-'\.]+$/.test(editingMember.fullName)) {
      toast({
        title: "Validation Error",
        description: "Full name can only contain letters, spaces, hyphens, apostrophes, and periods",
        variant: "destructive",
      });
      return;
    }

    // Validate contact format if provided
    if (editingMember.contact && !/^\+63\d{10}$/.test(editingMember.contact)) {
      toast({
        title: "Validation Error",
        description: "Contact number must be in format +63 followed by 10 digits (e.g., +639123456789)",
        variant: "destructive",
      });
      return;
    }

    // Validate address length if provided
    if (editingMember.address && editingMember.address.length < 10) {
      toast({
        title: "Validation Error",
        description: "Address must be at least 10 characters long",
        variant: "destructive",
      });
      return;
    }

    try {
      await userService.updateUser(editingMember._id, {
        fullName: editingMember.fullName.trim(),
        email: editingMember.email.trim(),
        contact: editingMember.contact?.trim(),
        address: editingMember.address?.trim(),
        role: editingMember.role
      });
      setEditingMember(null);
      setIsEditMemberOpen(false);
      await loadTeamMembers(); // Refresh the list
      toast({
        title: "Success",
        description: "Team member updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating member:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update team member",
        variant: "destructive",
      });
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    // Check if user is admin
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can delete team members",
        variant: "destructive",
      });
      return;
    }

    try {
      await userService.deleteUser(memberId);
      await loadTeamMembers(); // Refresh the list
      toast({
        title: "Success",
        description: "Team member deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting member:', error);
      toast({
        title: "Error",
        description: "Failed to delete team member",
        variant: "destructive",
      });
    }
  };

  const handlePasswordReset = async (userId: string, userName: string) => {
    // Check if user is admin
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can reset passwords",
        variant: "destructive",
      });
      return;
    }

    try {
      await userService.resetPassword(userId);

      toast({
        title: "Password Reset Successful",
        description: `Password for ${userName} has been reset to "Password@123"`,
        duration: 5000,
      });

    } catch (error) {
      console.error('Error resetting password:', error);
      toast({
        title: "Password Reset Failed",
        description: error instanceof Error ? error.message : "Failed to reset password",
        variant: "destructive",
      });
    }
  };

  // Profile editing handlers
  const handleEditProfile = () => {
    if (currentUser) {
      setEditedProfile({ ...currentUser });
      setIsEditingProfile(true);
    }
  };

  const handleCancelEditProfile = () => {
    setIsEditingProfile(false);
    setEditedProfile(null);
  };

  const handleSaveProfile = async () => {
    if (!editedProfile) return;

    // Validate required fields
    if (!editedProfile.fullName || !editedProfile.email) {
      toast({
        title: "Validation Error",
        description: "Full name and email are required",
        variant: "destructive",
      });
      return;
    }

    // Validate full name format
    if (!/^[a-zA-Z\s\-'\.]+$/.test(editedProfile.fullName)) {
      toast({
        title: "Validation Error",
        description: "Full name can only contain letters, spaces, hyphens, apostrophes, and periods",
        variant: "destructive",
      });
      return;
    }

    // Validate contact format if provided (and not empty after trimming)
    if (editedProfile.contact && editedProfile.contact.trim() && !/^\+63\d{10}$/.test(editedProfile.contact.trim())) {
      toast({
        title: "Validation Error",
        description: "Contact number must be in format +63 followed by 10 digits (e.g., +639123456789)",
        variant: "destructive",
      });
      return;
    }

    // Validate address length if provided (and not empty after trimming)
    if (editedProfile.address && editedProfile.address.trim() && editedProfile.address.trim().length < 10) {
      toast({
        title: "Validation Error",
        description: "Address must be at least 10 characters long",
        variant: "destructive",
      });
      return;
    }

    try {
      setProfileUpdateLoading(true);

      const updatedUser = await userService.updateProfile({
        fullName: editedProfile.fullName.trim(),
        email: editedProfile.email.trim(),
        contact: editedProfile.contact?.trim() || undefined,
        address: editedProfile.address?.trim() || undefined,
      });

      // Update the current user state with the new data
      setCurrentUser(updatedUser);
      setIsEditingProfile(false);
      setEditedProfile(null);

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setProfileUpdateLoading(false);
    }
  };

  // Password change handlers
  const handleChangePassword = () => {
    setIsChangingPassword(true);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowPasswords({ current: false, new: false, confirm: false });
  };

  const handleCancelPasswordChange = () => {
    setIsChangingPassword(false);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowPasswords({ current: false, new: false, confirm: false });
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const validatePassword = (password: string): boolean => {
    // Password must contain at least one uppercase, one lowercase, one number, and one special character
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,128}$/.test(password);
  };

  const handleSavePassword = async () => {
    // Validate all fields are filled
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast({
        title: "Validation Error",
        description: "All password fields are required",
        variant: "destructive",
      });
      return;
    }

    // Validate new password format
    if (!validatePassword(passwordData.newPassword)) {
      toast({
        title: "Validation Error",
        description: "New password must be 8-128 characters and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)",
        variant: "destructive",
      });
      return;
    }

    // Validate passwords match
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Validation Error",
        description: "New password and confirm password do not match",
        variant: "destructive",
      });
      return;
    }

    // Check if new password is different from current
    if (passwordData.currentPassword === passwordData.newPassword) {
      toast({
        title: "Validation Error",
        description: "New password must be different from current password",
        variant: "destructive",
      });
      return;
    }

    try {
      setPasswordChangeLoading(true);

      await userService.changePassword(passwordData.currentPassword, passwordData.newPassword);

      // Success - clear form and exit change mode
      setIsChangingPassword(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });

      toast({
        title: "Success",
        description: "Password changed successfully. Please use your new password for future logins.",
      });
    } catch (error: any) {
      console.error('Error changing password:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  // Check if current user is admin
  const isAdmin = currentUser?.role === 'Admin';

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Settings</h1>
          <p className="text-zinc-500 mt-1">Manage your account and team preferences</p>
        </div>
      </div>

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
          <TabsTrigger value="account" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Account Settings
          </TabsTrigger>
          <TabsTrigger value="team" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Team
          </TabsTrigger>
        </TabsList>

        {/* Account Settings Tab */}
        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Profile Information
                {isEditingProfile && (
                  <Badge variant="outline" className="text-blue-600 border-blue-600">
                    Editing
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {isEditingProfile
                  ? "Make changes to your profile information below. Fields marked with * are required."
                  : "Update your personal information and account settings."
                }
              </CardDescription>
            </CardHeader>
            <CardContent className={`space-y-6 ${isEditingProfile ? 'bg-blue-50/50 border-blue-200' : ''}`}>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <span className="ml-2">Loading profile...</span>
                </div>
              ) : currentUser ? (
                <>{isEditingProfile && (
                  <div className="bg-blue-100 border border-blue-300 rounded-lg p-3">
                    <p className="text-sm text-blue-800">
                      <strong>Edit Mode:</strong> You are currently editing your profile.
                      Make your changes and click "Save Changes" to update your information.
                    </p>
                  </div>
                )}
                  {/* Profile Picture Section */}
                  <div className="flex items-center gap-4">
                    <Avatar className="w-20 h-20">
                      <AvatarImage src="" />
                      <AvatarFallback className="text-lg">
                        {currentUser.fullName.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">{isEditingProfile ? (editedProfile?.fullName || '') : currentUser.fullName}</h3>
                      <p className="text-sm text-gray-600">{currentUser.role}</p>
                      <Badge variant={getRoleBadgeVariant(currentUser.role)} className="mt-1">
                        <Shield className="w-3 h-3 mr-1" />
                        {currentUser.role}
                      </Badge>
                      {isEditingProfile && (
                        <p className="text-xs text-gray-500 mt-1">Role cannot be changed here</p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Personal Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        Full Name {isEditingProfile && <span className="text-red-500">*</span>}
                      </Label>
                      <Input
                        id="name"
                        value={isEditingProfile ? (editedProfile?.fullName || '') : currentUser.fullName}
                        readOnly={!isEditingProfile}
                        onChange={(e) => editedProfile && setEditedProfile({ ...editedProfile, fullName: e.target.value })}
                        placeholder={isEditingProfile ? "e.g. John Doe (letters, spaces, hyphens, apostrophes only)" : ""}
                        className={isEditingProfile ? "border-blue-300 focus:border-blue-500" : ""}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email Address {isEditingProfile && <span className="text-red-500">*</span>}
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={isEditingProfile ? (editedProfile?.email || '') : currentUser.email}
                        readOnly={!isEditingProfile}
                        onChange={(e) => editedProfile && setEditedProfile({ ...editedProfile, email: e.target.value })}
                        placeholder={isEditingProfile ? "e.g. john.doe@company.com" : ""}
                        className={isEditingProfile ? "border-blue-300 focus:border-blue-500" : ""}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={isEditingProfile ? (editedProfile?.contact || '') : currentUser.contact}
                        readOnly={!isEditingProfile}
                        onChange={(e) => {
                          if (!editedProfile) return;
                          let value = e.target.value;

                          // Ensure prefix
                          if (!value.startsWith('+63')) {
                            value = '+63' + value.replace(/^\+?63?/, '');
                          }

                          // Clean and limit length
                          const prefix = '+63';
                          const rest = value.substring(3).replace(/\D/g, ''); // Remove non-digits

                          // Limit to 10 digits
                          const truncatedRest = rest.slice(0, 10);

                          setEditedProfile({ ...editedProfile, contact: prefix + truncatedRest });
                        }}
                        placeholder={isEditingProfile ? "e.g. +639123456789" : ""}
                        maxLength={13} // +63 + 10 digits
                        className={isEditingProfile ? "border-blue-300 focus:border-blue-500" : ""}
                      />
                      {isEditingProfile && (
                        <p className="text-xs text-gray-500">Must be exactly 10 digits after +63.</p>
                      )}
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="address" className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        Address
                      </Label>
                      <Input
                        id="address"
                        value={isEditingProfile ? (editedProfile?.address || '') : currentUser.address}
                        readOnly={!isEditingProfile}
                        onChange={(e) => editedProfile && setEditedProfile({ ...editedProfile, address: e.target.value })}
                        placeholder={isEditingProfile ? "e.g. 123 Main Street, City, State 12345 (min 10 chars)" : ""}
                        className={isEditingProfile ? "border-blue-300 focus:border-blue-500" : ""}
                      />
                      {isEditingProfile && (
                        <p className="text-xs text-gray-500">Must be at least 10 characters long.</p>
                      )}
                    </div>
                  </div>

                  {/* Password Change Section */}
                  {isChangingPassword && (
                    <>
                      <Separator />
                      <div className="bg-orange-50/50 border-orange-200 rounded-lg p-4 space-y-4">
                        <div className="bg-orange-100 border border-orange-300 rounded-lg p-3">
                          <p className="text-sm text-orange-800">
                            <strong>Password Change:</strong> Enter your current password and choose a new secure password.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="current-password">Current Password *</Label>
                            <div className="relative">
                              <Input
                                id="current-password"
                                type={showPasswords.current ? "text" : "password"}
                                value={passwordData.currentPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                placeholder="Enter your current password"
                                className="border-orange-300 focus:border-orange-500 pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => togglePasswordVisibility('current')}
                              >
                                {showPasswords.current ? (
                                  <EyeOff className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <Eye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="new-password">New Password *</Label>
                            <div className="relative">
                              <Input
                                id="new-password"
                                type={showPasswords.new ? "text" : "password"}
                                value={passwordData.newPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                placeholder="Enter your new password"
                                className="border-orange-300 focus:border-orange-500 pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => togglePasswordVisibility('new')}
                              >
                                {showPasswords.new ? (
                                  <EyeOff className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <Eye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                            <p className="text-xs text-gray-600">
                              Must be 8-128 characters with at least one uppercase, one lowercase, one number, and one special character (@$!%*?&)
                            </p>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="confirm-password">Confirm New Password *</Label>
                            <div className="relative">
                              <Input
                                id="confirm-password"
                                type={showPasswords.confirm ? "text" : "password"}
                                value={passwordData.confirmPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                placeholder="Confirm your new password"
                                className="border-orange-300 focus:border-orange-500 pr-10"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => togglePasswordVisibility('confirm')}
                              >
                                {showPasswords.confirm ? (
                                  <EyeOff className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <Eye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-4">
                    {isEditingProfile ? (
                      <>
                        <Button
                          onClick={handleSaveProfile}
                          disabled={profileUpdateLoading}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {profileUpdateLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            'Save Changes'
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleCancelEditProfile}
                          disabled={profileUpdateLoading}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : isChangingPassword ? (
                      <>
                        <Button
                          onClick={handleSavePassword}
                          disabled={passwordChangeLoading}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {passwordChangeLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Updating Password...
                            </>
                          ) : (
                            'Update Password'
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleCancelPasswordChange}
                          disabled={passwordChangeLoading}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button onClick={handleEditProfile}>
                          Update Profile
                        </Button>
                        <Button variant="outline" onClick={handleChangePassword}>
                          Change Password
                        </Button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center py-8">
                  <p className="text-gray-500">Failed to load profile information</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team Tab */}
        <TabsContent value="team" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Team Members
                  </CardTitle>
                  <CardDescription>
                    {isAdmin
                      ? "View and manage your team members and their roles."
                      : "View team members. Only administrators can manage team members."}
                  </CardDescription>
                </div>
                {isAdmin && (
                  <Dialog open={isAddMemberOpen} onOpenChange={setIsAddMemberOpen}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Member
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Team Member</DialogTitle>
                        <DialogDescription>
                          Add a new member to your team.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="new-name">Full Name *</Label>
                          <Input
                            id="new-name"
                            value={newMember.fullName}
                            onChange={(e) => setNewMember({ ...newMember, fullName: e.target.value })}
                            placeholder="e.g. John Doe (letters, spaces, hyphens, apostrophes only)"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-email">Email Address *</Label>
                          <Input
                            id="new-email"
                            type="email"
                            value={newMember.email}
                            onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                            placeholder="e.g. john.doe@company.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-phone">Phone Number</Label>
                          <Input
                            id="new-phone"
                            type="tel"
                            value={newMember.contact}
                            onChange={(e) => {
                              let value = e.target.value;

                              // Ensure prefix
                              if (!value.startsWith('+63')) {
                                value = '+63' + value.replace(/^\+?63?/, '');
                              }

                              // Clean and limit length
                              const prefix = '+63';
                              const rest = value.substring(3).replace(/\D/g, ''); // Remove non-digits

                              // Limit to 10 digits
                              const truncatedRest = rest.slice(0, 10);

                              setNewMember({ ...newMember, contact: prefix + truncatedRest });
                            }}
                            placeholder="e.g. +639123456789"
                            maxLength={13}
                          />
                          <p className="text-xs text-gray-500">Optional. 10 digits after +63.</p>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-address">Address</Label>
                          <Input
                            id="new-address"
                            value={newMember.address}
                            onChange={(e) => setNewMember({ ...newMember, address: e.target.value })}
                            placeholder="e.g. 123 Main Street, City, State 12345 (min 10 chars)"
                          />
                          <p className="text-xs text-gray-500">Optional. If empty, a default address will be assigned.</p>
                        </div>
                        <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                          <strong>Note:</strong> New team members will be assigned the default password: <code className="bg-gray-200 px-1 rounded">Password123!</code>
                          <br />They should change this password after their first login.
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-role">Role</Label>
                          <select
                            id="new-role"
                            value={newMember.role}
                            onChange={(e) => setNewMember({ ...newMember, role: e.target.value as 'Admin' | 'Manager' | 'User' })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="User">User</option>
                            <option value="Manager">Manager</option>
                            <option value="Admin">Admin</option>
                          </select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAddMemberOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleAddMember}>
                          Add Member
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!isAdmin && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Limited Access:</strong> You can view team members but cannot add, edit, or delete members.
                    Only administrators have team management permissions.
                  </p>
                </div>
              )}
              {teamLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <span className="ml-2">Loading team members...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {teamMembers.map((member) => (
                    <div key={member._id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src="" />
                          <AvatarFallback>
                            {member.fullName.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold">{member.fullName}</h4>
                          <p className="text-sm text-gray-600">{member.email}</p>
                          <p className="text-sm text-gray-500">{member.contact}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getRoleBadgeVariant(member.role)}>
                          {member.role}
                        </Badge>
                        {isAdmin && (
                          <div className="flex gap-1 ml-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditMember(member)}
                              title="Edit Member"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" title="Reset Password">
                                  <Key className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Reset Password</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to reset the password for <strong>{member.fullName}</strong>?
                                    <br /><br />
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                      <p className="text-sm text-yellow-800">
                                        <strong>New Password:</strong> <code className="bg-yellow-100 px-2 py-1 rounded">Password@123</code>
                                      </p>
                                      <p className="text-xs text-yellow-700 mt-1">
                                        The user should change this password after their next login.
                                      </p>
                                    </div>
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handlePasswordReset(member._id, member.fullName)}
                                    className="bg-orange-600 hover:bg-orange-700"
                                  >
                                    Reset Password
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" title="Delete Member">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Team Member</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to remove {member.fullName} from the team? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteMember(member._id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Member Dialog */}
      <Dialog open={isEditMemberOpen} onOpenChange={setIsEditMemberOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Team Member</DialogTitle>
            <DialogDescription>
              Update team member information.
            </DialogDescription>
          </DialogHeader>
          {editingMember && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name *</Label>
                <Input
                  id="edit-name"
                  value={editingMember.fullName}
                  onChange={(e) => setEditingMember({ ...editingMember, fullName: e.target.value })}
                  placeholder="e.g. John Doe (letters, spaces, hyphens, apostrophes only)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email Address *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editingMember.email}
                  onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
                  placeholder="e.g. john.doe@company.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  value={editingMember.contact}
                  onChange={(e) => {
                    let value = e.target.value;

                    // Ensure prefix
                    if (!value.startsWith('+63')) {
                      value = '+63' + value.replace(/^\+?63?/, '');
                    }

                    // Clean and limit length
                    const prefix = '+63';
                    const rest = value.substring(3).replace(/\D/g, ''); // Remove non-digits

                    // Limit to 10 digits
                    const truncatedRest = rest.slice(0, 10);

                    setEditingMember({ ...editingMember, contact: prefix + truncatedRest });
                  }}
                  placeholder="e.g. +639123456789"
                  maxLength={13}
                />
                <p className="text-xs text-gray-500">Must be exactly 10 digits after +63.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-address">Address</Label>
                <Input
                  id="edit-address"
                  value={editingMember.address}
                  onChange={(e) => setEditingMember({ ...editingMember, address: e.target.value })}
                  placeholder="e.g. 123 Main Street, City, State 12345 (min 10 chars)"
                />
                <p className="text-xs text-gray-500">Must be at least 10 characters long.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Role</Label>
                <select
                  id="edit-role"
                  value={editingMember.role}
                  onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value as 'Admin' | 'Manager' | 'User' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="User">User</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditMemberOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateMember}>
              Update Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Settings; 