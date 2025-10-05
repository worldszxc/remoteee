import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NavLink, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Zap, 
  Users, 
  Clock, 
  Globe, 
  Shield, 
  FileText, 
  Settings,
  Crown,
  LogOut
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import heroImage from "@/assets/hero-bg.jpg";
import iconImage from "@/assets/icon.png";
import { useAdminSettings } from "@/hooks/useAdminSettings";
import { FaDiscord } from 'react-icons/fa';
import { NewEraPopup } from "@/components/character/NewEraPopup";

interface LayoutProps {
  isAdmin: boolean;
  children: React.ReactNode;
}

const Layout = ({ isAdmin, children }: LayoutProps) => {
  const { user, loading, signOut } = useAuth();
  const { settings } = useAdminSettings();
  const [currentArcName, setCurrentArcName] = useState<string>("None");

  useEffect(() => {
    // Update document title based on admin setting
    if (settings.server_name) {
      document.title = settings.server_name;
    }
  }, [settings.server_name]);

  useEffect(() => {
    // Fetch current arc from timeline_arcs
    const fetchCurrentArc = async () => {
      const { data } = await supabase
        .from('timeline_arcs')
        .select('title')
        .eq('is_current_arc', true)
        .limit(1)
        .maybeSingle();
      setCurrentArcName(data?.title ?? 'None');
    };

    fetchCurrentArc();

    // Subscribe to changes
    const channel = supabase
      .channel('timeline-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'timeline_arcs'
        },
        () => fetchCurrentArc()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
  };

  const navItems = [
    { path: "/", icon: Zap, label: "Home", public: true },
    { path: "/characters", icon: Users, label: "Characters", public: true },
    { path: "/timeline", icon: Clock, label: "Timeline", public: true },
    { path: "/worldview", icon: Globe, label: "Worldview", public: true },
    { path: "/submit-oc", icon: FileText, label: "Submit OC", public: true },
    { path: "/admin", icon: Shield, label: "Admin Panel", public: false },
    { path: "/admin/settings", icon: Settings, label: "Settings", public: false },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Header */}
      <header className="relative overflow-hidden border-b border-border">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
        
        <div className="relative max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-primary/30 shadow-lg animate-ki-pulse">
                  <img 
                    src={iconImage} 
                    alt="Server Icon" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-energy bg-clip-text text-transparent">
                    {settings.server_name}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Current Arc: <span className="text-ki font-semibold">{currentArcName}</span>
                  </p>
                </div>
              </div>
            </div>
            
            {isAdmin && (
              <Badge variant="secondary" className="gap-2 bg-gradient-to-r from-primary/20 to-energy/20 border-primary/30">
                <Crown className="w-4 h-4" />
                Administrator
              </Badge>
            )}
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FaDiscord className="w-4 h-4 text-[#5865F2]" />
                <span>
                  Welcome, {user.user_metadata?.custom_claims?.global_name || user.user_metadata?.full_name || user.email}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-center gap-4 py-4 overflow-x-auto">
            {navItems
              .filter(item => item.public || isAdmin)
              .map((item) => (
                <NavLink key={item.path} to={item.path}>
                  {({ isActive }) => (
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      size="sm"
                      className={`flex items-center gap-2 whitespace-nowrap transition-all duration-300 ${
                        isActive 
                          ? "bg-gradient-to-r from-primary to-energy text-primary-foreground shadow-lg scale-110" 
                          : "hover:bg-muted hover:scale-105"
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </Button>
                  )}
                </NavLink>
              ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <NewEraPopup />
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/30 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            Dragon Ball Divergence: Z | RIP Akira Toriyama 🕊️
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;