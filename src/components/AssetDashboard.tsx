import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Package,
  Trash2,
  CheckCircle,
  Clock,
  Wrench,
  Activity,
  AlertCircle,
  Archive,
  ArrowUpRight,
  MoreHorizontal
} from 'lucide-react';
import AssetIdentification from './AssetIdentification';
import AssetDisposal from './AssetDisposal';
import DropdownManagement from './DropdownManagement';
import Settings from './Settings';
import ForApproval from './ForApproval';
import PendingRequests from './PendingRequests';
import Layout from './Layout';
import { Employee, Department, ConditionOption, Location, Legend } from '@/types/employee';
import { Asset } from '@/types/asset';
import { useToast } from '@/hooks/use-toast';
import ExportService from '@/services/exportService';

import { employeeService } from '@/services/employeeService';
import { departmentService } from '@/services/departmentService';
import { conditionService } from '@/services/conditionService';
import { locationService } from '@/services/locationService';
import { legendService } from '@/services/legendService';
import { assetService } from '@/services/assetService';
import { getCurrentUser, hasRole, hasManagerAccess } from './LoginForm';

interface AssetDashboardProps {
  onLogout: () => void;
}

const AssetDashboard = ({ onLogout }: AssetDashboardProps) => {
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'dropdowns' | 'settings'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [conditions, setConditions] = useState<ConditionOption[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [legends, setLegends] = useState<Legend[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedLegendId, setSelectedLegendId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [dashboardTab, setDashboardTab] = useState('identification');

  const isAdmin = hasRole('Admin');
  const isManager = hasRole('Manager');
  const hasManagerPrivileges = hasManagerAccess();
  const { toast } = useToast();

  const getStatusCounts = () => {
    if (!assets || assets.length === 0) {
      return { active: 0, inactive: 0, repairing: 0, stored: 0 };
    }
    return assets.reduce((counts, asset) => {
      const status = asset.status?.toLowerCase() || '';
      if (status === 'active') counts.active++;
      else if (status === 'inactive') counts.inactive++;
      else if (status === 'repairing') counts.repairing++;
      else if (status === 'stored') counts.stored++;
      return counts;
    }, { active: 0, inactive: 0, repairing: 0, stored: 0 });
  };

  const statusCounts = getStatusCounts();

  const getAssetCountForLegend = (legendId: string) => {
    if (!assets || assets.length === 0) return 0;
    return assets.filter(asset => asset.legend === legendId).length;
  };

  useEffect(() => {
    loadDropdownData();
  }, []);

  const loadDropdownData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [emp, dept, cond, loc, leg, ast] = await Promise.all([
        employeeService.getAllEmployees(),
        departmentService.getAllDepartments(),
        conditionService.getDropdownConditions(),
        locationService.getAllLocations(),
        legendService.getAllLegends(),
        assetService.getAllAssets()
      ]);
      setEmployees(emp);
      setDepartments(dept);
      setConditions(cond);
      setLocations(loc);
      setLegends(leg);
      setAssets(ast);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError('Failed to load system data.');
    } finally {
      setLoading(false);
    }
  };

  const refreshLegends = async () => {
    const data = await legendService.getAllLegends();
    setLegends(data);
  };

  const handleStatusFilterComp = (status: string) => {
    setSelectedStatus(selectedStatus === status ? null : status);
  };

  // --- Sub-components for Bento Grid Widgets ---

  const StatusWidget = ({ title, count, icon: Icon, colorClass, borderClass, bgClass, statusKey }: any) => (
    <div
      onClick={() => handleStatusFilterComp(statusKey)}
      className={`rounded-xl p-4 transition-all duration-200 cursor-pointer border flex items-center justify-between ${selectedStatus === statusKey
        ? `ring-2 ring-offset-1 ${borderClass} ring-offset-white`
        : 'border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-sm'
        }`}
    >
      <div>
        <p className="text-xs font-medium text-zinc-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-zinc-900">{count}</h3>
      </div>
      <div className={`p-2.5 rounded-lg ${bgClass} ${colorClass}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );

  return (
    <Layout
      onLogout={onLogout}
      currentPage={currentPage}
      onNavigate={setCurrentPage}
    >
      {currentPage === 'settings' && (
        <Settings onBack={() => setCurrentPage('dashboard')} />
      )}

      {currentPage === 'dropdowns' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-zinc-900">Dropdown Management</h1>
            <Button variant="outline" onClick={() => { setCurrentPage('dashboard'); refreshLegends(); }}>
              Back to Dashboard
            </Button>
          </div>
          <DropdownManagement
            employees={employees}
            departments={departments}
            onEmployeeUpdate={setEmployees}
            onDepartmentUpdate={setDepartments}
            onLegendUpdate={setLegends}
            onBack={() => { setCurrentPage('dashboard'); refreshLegends(); }}
          />
        </div>
      )}

      {currentPage === 'dashboard' && (
        <div className="space-y-8 pb-12">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Overview</h1>
            <p className="text-zinc-500 mt-1">Welcome back. Here's what's happening today.</p>
          </div>

          {/* Stats & Filter Section */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Status Cards - Spanning 3 cols */}
            <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {loading ? (
                [1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-zinc-100 animate-pulse rounded-xl" />)
              ) : (
                <>
                  <StatusWidget
                    title="Active"
                    count={statusCounts.active}
                    icon={Activity}
                    statusKey="Active"
                    colorClass="text-emerald-600"
                    bgClass="bg-emerald-50"
                    borderClass="border-emerald-200"
                  />
                  <StatusWidget
                    title="Inactive"
                    count={statusCounts.inactive}
                    icon={Archive}
                    statusKey="Inactive"
                    colorClass="text-rose-600"
                    bgClass="bg-rose-50"
                    borderClass="border-rose-200"
                  />
                  <StatusWidget
                    title="Repairs"
                    count={statusCounts.repairing}
                    icon={Wrench}
                    statusKey="Repairing"
                    colorClass="text-amber-600"
                    bgClass="bg-amber-50"
                    borderClass="border-amber-200"
                  />
                  <StatusWidget
                    title="Storage"
                    count={statusCounts.stored}
                    icon={Package}
                    statusKey="Stored"
                    colorClass="text-indigo-600"
                    bgClass="bg-indigo-50"
                    borderClass="border-indigo-200"
                  />
                </>
              )}
            </div>

            {/* Category Filter - Spanning 1 col */}
            <div className="lg:col-span-1 bg-white rounded-xl border border-zinc-200 p-4 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-zinc-900 text-sm">Filter by Category</h3>
                {selectedLegendId && (
                  <button onClick={() => setSelectedLegendId(null)} className="text-xs text-rose-500 hover:underline">
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 overflow-y-auto max-h-[120px] scrollbar-thin">
                {legends.filter(l => l.active !== false).map((legend) => (
                  <button
                    key={legend.id}
                    onClick={() => setSelectedLegendId(selectedLegendId === legend.id ? null : legend.id)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition-colors w-full ${selectedLegendId === legend.id
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-zinc-50 border-zinc-100 text-zinc-600 hover:bg-zinc-100'
                      }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: legend.color }} />
                    <span className="truncate">{legend.name}</span>
                    <span className="ml-auto text-zinc-400 text-[10px]">{getAssetCountForLegend(legend.id)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content Tabs */}
          <div className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden">
            <Tabs value={dashboardTab} onValueChange={setDashboardTab} className="w-full">
              <div className="border-b border-zinc-100 px-6 py-4">
                <TabsList className="bg-zinc-100/50 p-1 rounded-xl inline-flex">
                  <TabsTrigger value="identification" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                    Asset Identification
                  </TabsTrigger>
                  <TabsTrigger value="disposal" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                    Asset Disposal
                  </TabsTrigger>
                  {isAdmin && (
                    <TabsTrigger value="approval" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                      For Approval
                    </TabsTrigger>
                  )}
                  {isManager && (
                    <TabsTrigger value="requests" className="rounded-lg px-4 py-2 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-indigo-600 data-[state=active]:shadow-sm transition-all">
                      My Requests
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>

              <div className="p-6">
                <TabsContent value="identification" className="mt-0 outline-none">
                  <AssetIdentification
                    onExportToExcel={() => ExportService.exportAllDataToExcel()}
                    isExporting={isExporting}
                    selectedLegendId={selectedLegendId}
                    selectedStatus={selectedStatus}
                  />
                </TabsContent>

                <TabsContent value="disposal" className="mt-0 outline-none">
                  <AssetDisposal />
                </TabsContent>

                {isAdmin && (
                  <TabsContent value="approval" className="mt-0 outline-none">
                    <ForApproval />
                  </TabsContent>
                )}

                {isManager && (
                  <TabsContent value="requests" className="mt-0 outline-none">
                    <PendingRequests userId={getCurrentUser()?.user?.id || ''} />
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default AssetDashboard;
