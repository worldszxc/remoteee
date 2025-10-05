import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Settings, 
  Users, 
  Shield, 
  Crown, 
  Trash2, 
  UserPlus,
  Save,
  AlertTriangle,
  Globe,
  Clock
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useAdmin } from '@/hooks/useAdmin';
import { Navigate } from 'react-router-dom';
import { parsePowerLevelInput, formatPowerLevel, convertToPLi, convertToMPLi } from '@/lib/powerLevel';
import { TotalPowerLevelStat } from '@/components/admin/TotalPowerLevelStat';
import { NewEraManager } from '@/components/admin/NewEraManager';
import { DisabledRacesManager } from '@/components/admin/DisabledRacesManager';

interface User {
  id: string;
  email: string;
  user_roles: Array<{ role: string }>;
}

interface AdminSetting {
  setting_key: string;
  setting_value: any;
  description?: string;
}

const AdminSettings = () => {
  const { user } = useAuth();
  const { isAdmin, loading } = useAdmin();
  const { toast } = useToast();
  
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [maxPowerLevelUnit, setMaxPowerLevelUnit] = useState<'PLi' | 'PL' | 'MPLi'>('PL');

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
      fetchSettings();
    }
  }, [isAdmin]);

  // Helper to get current setting value safely
  const getSettingValue = <T,>(key: string, fallback: T): T => {
    const found = settings.find((s) => s.setting_key === key)?.setting_value;
    return (found ?? fallback) as T;
  };


  const fetchUsers = async () => {
    try {
      // Fetch admins from user_roles and try to join with profiles for display names
      const [{ data: adminRoles }, { data: profiles }] = await Promise.all([
        supabase.from('user_roles').select('user_id, role').eq('role', 'admin'),
        supabase.from('profiles').select('user_id, display_name')
      ]);

      const profilesMap = new Map((profiles || []).map((p: any) => [p.user_id, p.display_name]));
      const adminsList: User[] = (adminRoles || []).map((r: any) => ({
        id: r.user_id,
        email: profilesMap.get(r.user_id) || r.user_id,
        user_roles: [{ role: 'admin' }]
      }));

      // Regular users = profiles without admin role
      const adminIds = new Set((adminRoles || []).map((r: any) => r.user_id));
      const regulars: User[] = (profiles || [])
        .filter((p: any) => !adminIds.has(p.user_id))
        .map((p: any) => ({ id: p.user_id, email: p.display_name, user_roles: [{ role: 'user' }] }));

      setUsers([...adminsList, ...regulars]);
    } catch (error) {
      console.error('Error fetching users (non-admin fallback):', error);
      toast({
        title: "User list limited",
        description: "Showing only profiles due to API access limits.",
      });
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .order('setting_key');

      if (error) throw error;
      setSettings(data || []);
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast({
        title: "Error",
        description: "Failed to load admin settings",
        variant: "destructive"
      });
    } finally {
      setLoadingSettings(false);
    }
  };

  const promoteToAdmin = async () => {
    if (!newAdminEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive"
      });
      return;
    }

    try {
      // Find user by email
      const targetUser = users.find(u => u.email.toLowerCase() === newAdminEmail.toLowerCase());
      
      if (!targetUser) {
        toast({
          title: "Error",
          description: "User not found",
          variant: "destructive"
        });
        return;
      }

      // Add admin role
      const { error } = await supabase
        .from('user_roles')
        .insert({
          user_id: targetUser.id,
          role: 'admin'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: `${newAdminEmail} has been promoted to admin`,
      });

      setNewAdminEmail('');
      fetchUsers();
    } catch (error) {
      console.error('Error promoting user:', error);
      toast({
        title: "Error",
        description: "Failed to promote user to admin",
        variant: "destructive"
      });
    }
  };

  const removeAdmin = async (userId: string, email: string) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', 'admin');

      if (error) throw error;

      toast({
        title: "Success",
        description: `Admin privileges removed from ${email}`,
      });

      fetchUsers();
    } catch (error) {
      console.error('Error removing admin:', error);
      toast({
        title: "Error",
        description: "Failed to remove admin privileges",
        variant: "destructive"
      });
    }
  };

  const updateSetting = async (key: string, value: any, description?: string) => {
    try {
      const { error } = await supabase
        .from('admin_settings')
        .upsert(
          {
            setting_key: key,
            setting_value: value,
            description
          },
          { onConflict: 'setting_key' }
        );

      if (error) throw error;

      toast({
        title: "Success",
        description: "Setting updated successfully",
      });

      fetchSettings();
    } catch (error) {
      console.error('Error updating setting:', error);
      toast({
        title: "Error",
        description: "Failed to update setting",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const admins = users.filter(user => 
    user.user_roles.some(role => role.role === 'admin')
  );
  
  const regularUsers = users.filter(user => 
    !user.user_roles.some(role => role.role === 'admin')
  );

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold text-gradient-dragon">
          Admin Settings
        </h1>
        <p className="text-muted-foreground">
          Manage users, permissions, and global settings for your Dragon Ball RPG Hub
        </p>
      </div>

      {/* User Management */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-secondary" />
            User Management
          </CardTitle>
          <CardDescription>
            Promote users to admin or manage existing administrators
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Promote New Admin */}
          <div className="p-4 border border-border/50 rounded-lg bg-muted/20">
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-primary" />
              Promote User to Admin
            </h4>
            <div className="flex gap-4">
              <Input
                placeholder="Enter user email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="flex-1"
              />
              <Button onClick={promoteToAdmin} className="bg-gradient-to-r from-primary to-energy">
                <Crown className="w-4 h-4 mr-2" />
                Promote
              </Button>
            </div>
          </div>

          {/* Current Admins */}
          <div>
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-ki" />
              Current Administrators ({admins.length})
            </h4>
            <div className="space-y-2">
              {admins.map((admin) => (
                <div key={admin.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-primary to-energy rounded-full flex items-center justify-center">
                      <Crown className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <div>
                      <span className="font-medium">{admin.email}</span>
                      <Badge variant="secondary" className="ml-2">
                        Administrator
                      </Badge>
                    </div>
                  </div>
                  {admin.id !== user?.id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAdmin(admin.id, admin.email)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Regular Users */}
          <div>
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              Regular Users ({regularUsers.length})
            </h4>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {regularUsers.map((regularUser) => (
                <div key={regularUser.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <span>{regularUser.email}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setNewAdminEmail(regularUser.email)}
                  >
                    Select for Promotion
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Global Settings */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-accent" />
            Global Settings
          </CardTitle>
          <CardDescription>
            Configure global settings for your RPG universe
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Server Name */}
            <div className="space-y-2">
              <Label htmlFor="serverName">Server Name</Label>
              <Input
                id="serverName"
                key={`server_name-${String(settings.find(s => s.setting_key === 'server_name')?.setting_value ?? 'Dragon Ball RPG Hub')}`}
                defaultValue={(settings.find(s => s.setting_key === 'server_name')?.setting_value as string) ?? 'Dragon Ball RPG Hub'}
                onBlur={(e) => updateSetting('server_name', e.target.value, 'The name of the RPG server')}
              />
            </div>

            {/* Max Power Level */}
            <div className="space-y-2">
              <Label htmlFor="maxPowerLevel">Maximum Power Level</Label>
              <div className="flex gap-2">
                <Input
                  id="maxPowerLevel"
                  type="number"
                  step="any"
                  key={`max_power_level-${String(settings.find(s => s.setting_key === 'max_power_level')?.setting_value ?? 999999999)}`}
                  defaultValue={(() => {
                    const maxPL = (settings.find(s => s.setting_key === 'max_power_level')?.setting_value as number) ?? 999999999;
                    if (maxPowerLevelUnit === 'PLi') return convertToPLi(maxPL);
                    if (maxPowerLevelUnit === 'MPLi') return convertToMPLi(maxPL);
                    return maxPL;
                  })()}
                  onBlur={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    let plValue = value;
                    if (maxPowerLevelUnit === 'PLi') {
                      plValue = value / 100;
                    } else if (maxPowerLevelUnit === 'MPLi') {
                      plValue = value * 100000;
                    }
                    updateSetting('max_power_level', plValue, 'Maximum allowed power level for characters');
                  }}
                  className="flex-1"
                />
                <Select value={maxPowerLevelUnit} onValueChange={(value: 'PLi' | 'PL' | 'MPLi') => setMaxPowerLevelUnit(value)}>
                  <SelectTrigger className="w-24 bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-background border-border z-50">
                    <SelectItem value="PLi">PLi</SelectItem>
                    <SelectItem value="PL">PL</SelectItem>
                    <SelectItem value="MPLi">MPLi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Set the maximum power level allowed for character submissions
                (Current: {formatPowerLevel((settings.find(s => s.setting_key === 'max_power_level')?.setting_value as number) ?? 999999999).formatted})
              </p>
            </div>

            {/* Auto-approve Characters */}
            <div className="space-y-2">
              <Label htmlFor="autoApprove">Auto-approve Characters</Label>
              <Select
                key={`auto_approve_characters-${String((settings.find(s => s.setting_key === 'auto_approve_characters')?.setting_value as boolean) ?? false)}`}
                defaultValue={String((settings.find(s => s.setting_key === 'auto_approve_characters')?.setting_value as boolean) ?? false)}
                onValueChange={(value) => updateSetting('auto_approve_characters', value === 'true', 'Whether new characters are automatically approved')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">Manual Approval</SelectItem>
                  <SelectItem value="true">Auto Approve</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Server Description */}
          <div className="space-y-2">
            <Label htmlFor="serverDescription">Server Description</Label>
            <Textarea
              id="serverDescription"
              key={`server_description-${String(settings.find(s => s.setting_key === 'server_description')?.setting_value ?? 'Welcome default')}`}
              defaultValue={String(settings.find(s => s.setting_key === 'server_description')?.setting_value ?? 'Welcome to our Dragon Ball RPG server! Create legendary characters, participate in epic battles, and forge your own story in the Dragon Ball universe.')}
              onBlur={(e) => updateSetting('server_description', e.target.value, 'Description shown on the main page')}
            />
          </div>
        </CardContent>
      </Card>

      {/* New Era Manager */}
      <NewEraManager />

      {/* Disabled Races Manager */}
      <DisabledRacesManager />

      {/* Statistics */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-ki" />
            Server Statistics
          </CardTitle>
          <CardDescription>
            Overview of your RPG server activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-primary">{users.length}</div>
              <div className="text-sm text-muted-foreground">Total Users</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-secondary">{admins.length}</div>
              <div className="text-sm text-muted-foreground">Administrators</div>
            </div>
            <TotalPowerLevelStat />
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-ki">{regularUsers.length}</div>
              <div className="text-sm text-muted-foreground">Active Members</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Warning */}
      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            Important Notice
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Admin privileges grant full access to all user data and system settings. 
            Only promote trusted users who understand the responsibility that comes with these permissions.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;