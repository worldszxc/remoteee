import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { 
  Users, 
  Clock, 
  Globe, 
  FileText, 
  Zap, 
  Star,
  Trophy,
  Swords,
  Trash2
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";
import { formatPowerLevel } from "@/lib/powerLevel";

const Home = () => {
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [stats, setStats] = useState([
    { label: "Active Characters", value: "0", icon: Users, color: "text-secondary" },
    { label: "Timeline Events", value: "0", icon: Clock, color: "text-accent" },
    { label: "Power Level Record", value: "0", icon: Zap, color: "text-ki" },
    { label: "Completed Arcs", value: "0", icon: Trophy, color: "text-primary" },
  ]);

  const [recentActivity, setRecentActivity] = useState<Array<{
    type: string;
    action: string;
    time: string;
    status: string;
    timestamp: Date;
  }>>([]);

  const [currentArc, setCurrentArc] = useState<{ title: string; description: string } | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      // Fetch active characters count
      const { count: activeCharsCount } = await supabase
        .from("characters")
        .select("*", { count: "exact", head: true })
        .eq("approved", true);

      // Fetch timeline arcs count
      const { count: arcsCount } = await supabase
        .from("timeline_arcs")
        .select("*", { count: "exact", head: true });

      // Fetch completed arcs count
      const { count: completedArcsCount } = await supabase
        .from("timeline_arcs")
        .select("*", { count: "exact", head: true })
        .eq("status", "completed");

      // Fetch total power level
      const { data: allCharacters } = await supabase
        .from("characters")
        .select("power_level")
        .eq("approved", true);

      const totalPL = allCharacters?.reduce((sum, char) => sum + (char.power_level || 0), 0) || 0;
      const totalPLDisplay = formatPowerLevel(totalPL);

      setStats([
        { label: "Active Characters", value: activeCharsCount?.toString() || "0", icon: Users, color: "text-secondary" },
        { label: "Timeline Events", value: arcsCount?.toString() || "0", icon: Clock, color: "text-accent" },
        { label: "Total Power Level", value: totalPLDisplay.formatted, icon: Zap, color: "text-ki" },
        { label: "Completed Arcs", value: completedArcsCount?.toString() || "0", icon: Trophy, color: "text-primary" },
      ]);
    };

    const fetchRecentActivity = async () => {
      const activities: Array<{ type: string; action: string; time: string; status: string; timestamp: Date }> = [];

      // Fetch recent character submissions
      const { data: recentChars } = await supabase
        .from("characters")
        .select("name, approved, reviewed_at, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(10);

      if (recentChars) {
        recentChars.forEach((char) => {
          if (char.approved && char.reviewed_at) {
            activities.push({
              type: "character",
              action: `${char.name} was approved`,
              time: formatDistanceToNow(new Date(char.reviewed_at), { addSuffix: true }),
              status: "approved",
              timestamp: new Date(char.reviewed_at),
            });
          } else if (!char.approved) {
            activities.push({
              type: "submission",
              action: `${char.name} submitted for review`,
              time: formatDistanceToNow(new Date(char.created_at), { addSuffix: true }),
              status: "pending",
              timestamp: new Date(char.created_at),
            });
          }
        });
      }

      // Fetch recent timeline arcs
      const { data: recentArcs } = await supabase
        .from("timeline_arcs")
        .select("title, is_current_arc, created_at, end_date")
        .order("created_at", { ascending: false })
        .limit(5);

      if (recentArcs) {
        recentArcs.forEach((arc) => {
          activities.push({
            type: "timeline",
            action: `New arc: ${arc.title}`,
            time: formatDistanceToNow(new Date(arc.created_at), { addSuffix: true }),
            status: arc.is_current_arc ? "active" : arc.end_date ? "completed" : "active",
            timestamp: new Date(arc.created_at),
          });
        });
      }

      // Fetch recent planet creations
      const { data: recentPlanets } = await supabase
        .from("planets")
        .select("name, created_at")
        .order("created_at", { ascending: false })
        .limit(5);

      if (recentPlanets) {
        recentPlanets.forEach((planet) => {
          activities.push({
            type: "worldview",
            action: `New planet discovered: ${planet.name}`,
            time: formatDistanceToNow(new Date(planet.created_at), { addSuffix: true }),
            status: "active",
            timestamp: new Date(planet.created_at),
          });
        });
      }

      // Sort by timestamp (most recent first) and limit to 4
      activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setRecentActivity(activities.slice(0, 4));
    };

    const fetchCurrentArc = async () => {
      const { data } = await supabase
        .from("timeline_arcs")
        .select("title, description")
        .eq("is_current_arc", true)
        .single();

      if (data) {
        setCurrentArc(data);
      }
    };

    fetchStats();
    fetchRecentActivity();
    fetchCurrentArc();
  }, []);

  const handleClearActivity = async () => {
    if (!confirm("Are you sure you want to delete all recent activity permanently?")) {
      return;
    }
    
    try {
      // Delete all characters
      await supabase.from('characters').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      
      setRecentActivity([]);
      
      toast({
        title: "Activity Deleted",
        description: "All recent activity has been permanently deleted.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete activity",
        variant: "destructive"
      });
    }
  };


  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="text-center space-y-4">
        <div className="animate-fade-in-up">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-energy to-ki bg-clip-text text-transparent">
            Welcome to Dragon Ball Divergence: Z!
          </h1>
          <p className="text-xl text-muted-foreground mt-4 max-w-2xl mx-auto">
            Embark on a thrilling adventure similiar to the original series!
            The world is shaped by every decision you make!
          </p>
        </div>
        
        <div className="flex justify-center gap-4 mt-8">
          <Link to="/submit-oc">
            <Button size="lg" className="bg-gradient-to-r from-primary to-energy text-primary-foreground animate-power-surge">
              <FileText className="w-5 h-5 mr-2" />
              Create Character
            </Button>
          </Link>
          <Link to="/characters">
            <Button size="lg" variant="outline">
              <Users className="w-5 h-5 mr-2" />
              Browse Characters
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={stat.label} className="bg-gradient-to-br from-card to-card/50 border-border/50 hover:border-primary/20 transition-all duration-300 animate-fade-in-up" style={{ animationDelay: `${index * 100}ms` }}>
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center mb-3">
                <stat.icon className={`w-8 h-8 ${stat.color}`} />
              </div>
              <div className="text-3xl font-bold text-foreground">{stat.value}</div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <Card className="bg-gradient-to-br from-card to-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-primary" />
              Quick Actions
            </CardTitle>
            <CardDescription>Jump into action with these essential features</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link to="/submit-oc" className="block">
              <div className="p-4 rounded-lg border border-border/50 hover:border-primary/30 hover:bg-muted/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-accent group-hover:text-primary transition-colors" />
                  <div>
                    <h3 className="font-semibold">Submit New Character</h3>
                    <p className="text-sm text-muted-foreground">Submit your character here! </p>
                  </div>
                </div>
              </div>
            </Link>
            
            <Link to="/timeline" className="block">
              <div className="p-4 rounded-lg border border-border/50 hover:border-primary/30 hover:bg-muted/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-accent group-hover:text-primary transition-colors" />
                  <div>
                    <h3 className="font-semibold">Explore Timeline</h3>
                    <p className="text-sm text-muted-foreground">Read the existing arcs of the RP! </p>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/worldview" className="block">
              <div className="p-4 rounded-lg border border-border/50 hover:border-primary/30 hover:bg-muted/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-accent group-hover:text-primary transition-colors" />
                  <div>
                    <h3 className="font-semibold">Universe Map</h3>
                    <p className="text-sm text-muted-foreground">Navigate the DBD:Z cosmology! </p>
                  </div>
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="bg-gradient-to-br from-card to-card/50 border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-ki" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Latest updates from across the universe</CardDescription>
              </div>
              {isAdmin && recentActivity.length > 0 && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleClearActivity}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/20">
                <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{activity.action}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                    <Badge 
                      variant={activity.status === 'approved' ? 'default' : activity.status === 'pending' ? 'secondary' : 'outline'}
                      className="text-xs"
                    >
                      {activity.status}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Featured Content */}
      {currentArc && (
        <Card className="bg-gradient-to-r from-primary/10 via-energy/5 to-ki/10 border-primary/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Current Arc: {currentArc.title}</CardTitle>
            <CardDescription className="text-base">
              {currentArc.description || "The latest story arc is underway!"}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="flex justify-center gap-4">
              <Link to="/timeline">
                <Button variant="outline" className="border-primary/30 hover:bg-primary/10">
                  View Arc Details
                </Button>
              </Link>
              <Link to="/characters">
                <Button className="bg-gradient-to-r from-primary to-energy">
                  See Participants
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Home;