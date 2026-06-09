import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogOut, MapPin, Clock, User, Settings } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function GuardDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("patrol");

  const { data: currentUser } = trpc.auth.getCurrentProfile.useQuery();
  const { data: assignedAreas } = trpc.guard.getAssignedAreas.useQuery();
  const { data: todayStatus } = trpc.guard.getTodayPatrolStatus.useQuery();

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      toast.success("Logged out successfully");
      setLocation("/");
    },
  });

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
  };

  const getStatusColor = (status: string) => {
    return status === "green" ? "text-green-600" : "text-red-600";
  };

  const getStatusBg = (status: string) => {
    return status === "green" ? "bg-green-50" : "bg-red-50";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50 shadow-sm">
        <div className="container py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Guard Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Patrol tracking and QR code scanning
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-semibold">
                {currentUser?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-foreground">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
              </div>
            </div>
            <Button
              onClick={handleLogout}
              className="button-secondary"
              size="sm"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Stats Cards */}
          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Assigned Areas</p>
                <p className="text-3xl font-bold text-foreground">
                  {assignedAreas?.length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Today's Scans</p>
                <p className="text-3xl font-bold text-foreground">
                  {todayStatus?.length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Completion Rate</p>
                <p className="text-3xl font-bold text-foreground">
                  {todayStatus?.filter((s) => s.hour.status === "green").length || 0}/
                  {todayStatus?.length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                <User className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="patrol">Today's Patrol</TabsTrigger>
            <TabsTrigger value="areas">Assigned Areas</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Today's Patrol Tab */}
          <TabsContent value="patrol" className="space-y-4">
            {todayStatus && todayStatus.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {todayStatus.map((status) => (
                  <Card
                    key={status.hour.id}
                    className={`card-elevated p-6 border-l-4 ${
                      status.hour.status === "green"
                        ? "border-l-green-600"
                        : "border-l-red-600"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {status.area.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {new Date(status.hour.hour).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          status.hour.status === "green"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {status.hour.status === "green" ? "✓ Complete" : "✗ Incomplete"}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Scanned: {status.hour.scannedCount}/{status.hour.totalRequired}
                      </span>
                      <div className="w-24 h-2 bg-border rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            status.hour.status === "green"
                              ? "bg-green-600"
                              : "bg-red-600"
                          }`}
                          style={{
                            width: `${
                              (status.hour.scannedCount / status.hour.totalRequired) *
                              100
                            }%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="card-elevated p-12 text-center">
                <p className="text-muted-foreground">No patrol data for today yet</p>
              </Card>
            )}
          </TabsContent>

          {/* Assigned Areas Tab */}
          <TabsContent value="areas" className="space-y-4">
            {assignedAreas && assignedAreas.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedAreas.map((assignment) => (
                  <Card key={assignment.area.id} className="card-elevated p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-foreground text-lg">
                          {assignment.area.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {assignment.area.location}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>
                    {assignment.area.description && (
                      <p className="text-sm text-muted-foreground mb-4">
                        {assignment.area.description}
                      </p>
                    )}
                    <Button 
                      className="button-primary w-full" 
                      size="sm"
                      onClick={() => setLocation(`/guard/scan?area=${assignment.area.id}`)}
                    >
                      Start Scanning
                    </Button>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="card-elevated p-12 text-center">
                <p className="text-muted-foreground">No areas assigned yet</p>
              </Card>
            )}
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-4">
            <Card className="card-elevated p-8">
              <h3 className="text-xl font-semibold text-foreground mb-6">
                Profile Information
              </h3>
              <div className="space-y-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-accent text-white flex items-center justify-center text-3xl font-semibold">
                    {currentUser?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="text-lg font-semibold text-foreground">
                      {currentUser?.name}
                    </p>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <p className="text-sm text-muted-foreground mb-2">Email Address</p>
                  <p className="text-foreground font-medium">{currentUser?.email}</p>
                </div>

                <div className="border-t border-border pt-6">
                  <p className="text-sm text-muted-foreground mb-2">Role</p>
                  <p className="text-foreground font-medium capitalize">
                    {currentUser?.role}
                  </p>
                </div>

                <div className="border-t border-border pt-6">
                  <Button className="button-secondary" size="sm">
                    <Settings className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
