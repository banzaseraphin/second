import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Users, AlertCircle, CheckCircle, LogOut, Clock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function ControllerDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("guards");

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      setLocation("/");
    },
  });

  const guardsQuery = trpc.controller.getManagedGuards.useQuery();
  const patrolStatusQuery = trpc.controller.getTodayPatrolStatus.useQuery();
  const pendingRequestsQuery = trpc.controller.getPendingRequests.useQuery();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50 shadow-sm">
        <div className="container py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Controller Dashboard</h1>
            <p className="text-sm text-muted-foreground">Manage Guards & Patrol Reports</p>
          </div>
          <Button onClick={handleLogout} className="button-secondary" size="sm">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="guards">Managed Guards</TabsTrigger>
            <TabsTrigger value="patrol">Patrol Status</TabsTrigger>
            <TabsTrigger value="requests">Pending Requests</TabsTrigger>
          </TabsList>

          {/* Managed Guards Tab */}
          <TabsContent value="guards">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Managed Guards
              </h2>
              {guardsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : guardsQuery.data && guardsQuery.data.length > 0 ? (
                <div className="space-y-3">
                  {guardsQuery.data.map((item: any) => (
                    <div
                      key={item.guard.id}
                      className="flex items-center justify-between p-4 bg-slate-50 border border-border rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-foreground">{item.guard.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Area: {item.area.name}
                        </p>
                      </div>
                      <Badge variant={item.guard.isActive ? "default" : "secondary"}>
                        {item.guard.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No guards assigned</p>
              )}
            </Card>
          </TabsContent>

          {/* Patrol Status Tab */}
          <TabsContent value="patrol">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Today's Patrol Status
              </h2>
              {patrolStatusQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : patrolStatusQuery.data && patrolStatusQuery.data.length > 0 ? (
                <div className="space-y-3">
                  {patrolStatusQuery.data.map((item: any) => (
                    <div
                      key={`${item.hour.id}`}
                      className={`p-4 border rounded-lg ${
                        item.hour.status === "green"
                          ? "bg-green-50 border-green-200"
                          : "bg-red-50 border-red-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-foreground">
                            {item.guard.name} - {item.area.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {item.hour.scannedCount}/{item.hour.totalRequired} QR codes scanned
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Hour: {new Date(item.hour.hour).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                        <Badge
                          variant={
                            item.hour.status === "green" ? "default" : "secondary"
                          }
                        >
                          {item.hour.status === "green" ? (
                            <>
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Complete
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-4 h-4 mr-1" />
                              Incomplete
                            </>
                          )}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No patrol data for today
                </p>
              )}
            </Card>
          </TabsContent>

          {/* Pending Requests Tab */}
          <TabsContent value="requests">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Your Pending Requests
              </h2>
              {pendingRequestsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : pendingRequestsQuery.data && pendingRequestsQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {pendingRequestsQuery.data.map((item: any) => (
                    <div
                      key={item.request.id}
                      className="p-4 bg-slate-50 border border-border rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-foreground">
                            {item.request.requestType === "add"
                              ? "Add Guard Request"
                              : "Remove Guard Request"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Guard: {item.guard.name} → Area: {item.area.name}
                          </p>
                        </div>
                        <Badge variant="secondary">Pending Approval</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Requested on:{" "}
                        {new Date(item.request.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No pending requests
                </p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
