import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Shield, 
  Crown, 
  Trash2, 
  UserPlus,
  Search,
  AlertTriangle,
  Mail
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useAdmin } from '@/hooks/useAdmin';
import { Navigate } from 'react-router-dom';

interface User {
  id: string;
  email: string;
  user_roles: Array<{ role: string }>;
}

const UserManagement = () => {
  const { user } = useAuth();
  const { isAdmin, loading } = useAdmin();
  const { toast } = useToast();
  
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchUsers = async () => {
    try {
      // First get auth users list
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
      if (authError) throw authError;

      // Then get user roles for each user
      const usersWithRoles = await Promise.all(
        authUsers.users.map(async (authUser) => {
          const { data: roles } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', authUser.id);

          return {
            id: authUser.id,
            email: authUser.email || 'Unknown',
            user_roles: roles || []
          };
        })
      );

      setUsers(usersWithRoles);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error", 
        description: "Failed to load users. This requires admin privileges.",
        variant: "destructive"
      });
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  const promoteToAdmin = async (targetUserId?: string, targetEmail?: string) => {
    const emailToPromote = targetEmail || newAdminEmail;
    const userIdToPromote = targetUserId || users.find(u => u.email.toLowerCase() === emailToPromote.toLowerCase())?.id;

    if (!emailToPromote) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive"
      });
      return;
    }

    if (!userIdToPromote) {
      toast({
        title: "Error",
        description: "User not found",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('user_roles')
        .insert({
          user_id: userIdToPromote,
          role: 'admin'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: `${emailToPromote} has been promoted to admin`,
      });

      if (!targetUserId) setNewAdminEmail('');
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
    if (userId === user?.id) {
      toast({
        title: "Error",
        description: "You cannot remove your own admin privileges",
        variant: "destructive"
      });
      return;
    }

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

  const deleteUser = async (userId: string, email: string) => {
    if (userId === user?.id) {
      toast({
        title: "Error",
        description: "You cannot delete your own account",
        variant: "destructive"
      });
      return;
    }

    if (!confirm(`Are you sure you want to permanently delete ${email}? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase.auth.admin.deleteUser(userId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `User ${email} has been deleted`,
      });

      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: "Error",
        description: "Failed to delete user",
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

  const filteredUsers = users.filter(user => 
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const admins = filteredUsers.filter(user => 
    user.user_roles.some(role => role.role === 'admin')
  );
  
  const regularUsers = filteredUsers.filter(user => 
    !user.user_roles.some(role => role.role === 'admin')
  );

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold text-gradient-dragon">
          User Management
        </h1>
        <p className="text-muted-foreground">
          Manage users and administrators for your Dragon Ball RPG Hub
        </p>
      </div>

      {/* Search and Stats */}
      <Card className="glass-card">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search users by email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-primary">{users.length}</div>
                <div className="text-sm text-muted-foreground">Total Users</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-ki">{admins.length}</div>
                <div className="text-sm text-muted-foreground">Administrators</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Promote New Admin */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Promote User to Administrator
          </CardTitle>
          <CardDescription>
            Grant administrator privileges to a user
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Input
              placeholder="Enter user email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={() => promoteToAdmin()} 
              className="bg-gradient-to-r from-primary to-energy"
            >
              <Crown className="w-4 h-4 mr-2" />
              Promote
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Administrators List */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-ki" />
            Administrators ({admins.length})
          </CardTitle>
          <CardDescription>
            Users with administrative privileges
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {admins.map((admin) => (
              <div key={admin.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-energy rounded-full flex items-center justify-center">
                    <Crown className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <div className="font-medium">{admin.email}</div>
                    <Badge variant="secondary" className="mt-1">
                      Administrator
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {admin.id === user?.id && (
                    <Badge variant="outline" className="text-xs">You</Badge>
                  )}
                  {admin.id !== user?.id && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAdmin(admin.id, admin.email)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Remove Admin
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteUser(admin.id, admin.email)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete User
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {admins.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No administrators found
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Regular Users List */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-secondary" />
            Users ({regularUsers.length})
          </CardTitle>
          <CardDescription>
            Regular users who can be promoted to administrators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {regularUsers.map((regularUser) => (
              <div key={regularUser.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-secondary/20 rounded-full flex items-center justify-center">
                    <Mail className="w-4 h-4 text-secondary" />
                  </div>
                  <span className="font-medium">{regularUser.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => promoteToAdmin(regularUser.id, regularUser.email)}
                    className="hover:bg-primary/10"
                  >
                    <Crown className="w-4 h-4 mr-2" />
                    Promote
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteUser(regularUser.id, regularUser.email)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
            {regularUsers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No regular users found
              </div>
            )}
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
            Admin privileges grant full access to all user data, character management, and system settings. 
            Only promote trusted users who understand the responsibility that comes with these permissions.
            Administrators can approve/reject characters, manage timeline arcs, and configure global settings.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;