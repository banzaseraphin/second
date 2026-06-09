import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Users, MapPin, CheckCircle, AlertCircle, LogOut } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      setLocation("/");
    },
  });

  const controllersQuery = trpc.admin.getAllControllers.useQuery();
  const guardsQuery = trpc.admin.getAllGuards.useQuery();
  const areasQuery = trpc.admin.getAllAreas.useQuery();
  const pendingRequestsQuery = trpc.admin.getPendingRequests.useQuery();

  const approveRequestMutation = trpc.admin.approveRequest.useMutation({
    onSuccess: () => {
      toast.success("Request approved");
      pendingRequestsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to approve request");
    },
  });

  const rejectRequestMutation = trpc.admin.rejectRequest.useMutation({
    onSuccess: () => {
      toast.success("Request rejected");
      pendingRequestsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to reject request");
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50 shadow-sm">
        <div className="container py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">System Management & Oversight</p>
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
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="controllers">Controllers</TabsTrigger>
            <TabsTrigger value="guards">Guards</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card className="card-elevated p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Total Controllers</p>
                    <p className="text-3xl font-bold text-foreground">
                      {controllersQuery.data?.length || 0}
                    </p>
                  </div>
                  <Users className="w-8 h-8 text-blue-600 opacity-20" />
                </div>
              </Card>

              <Card className="card-elevated p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Total Guards</p>
                    <p className="text-3xl font-bold text-foreground">
                      {guardsQuery.data?.length || 0}
                    </p>
                  </div>
                  <Users className="w-8 h-8 text-green-600 opacity-20" />
                </div>
              </Card>

              <Card className="card-elevated p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Total Areas</p>
                    <p className="text-3xl font-bold text-foreground">
                      {areasQuery.data?.length || 0}
                    </p>
                  </div>
                  <MapPin className="w-8 h-8 text-purple-600 opacity-20" />
                </div>
              </Card>

              <Card className="card-elevated p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Pending Requests</p>
                    <p className="text-3xl font-bold text-foreground">
                      {pendingRequestsQuery.data?.length || 0}
                    </p>
                  </div>
                  <AlertCircle className="w-8 h-8 text-orange-600 opacity-20" />
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Controllers Tab */}
          <TabsContent value="controllers">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">All Controllers</h2>
              {controllersQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : controllersQuery.data && controllersQuery.data.length > 0 ? (
                <div className="space-y-3">
                  {controllersQuery.data.map((controller) => (
                    <div
                      key={controller.id}
                      className="flex items-center justify-between p-4 bg-slate-50 border border-border rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-foreground">{controller.name}</p>
                        <p className="text-sm text-muted-foreground">{controller.email}</p>
                      </div>
                      <Badge variant={controller.isActive ? "default" : "secondary"}>
                        {controller.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No controllers found</p>
              )}
            </Card>
          </TabsContent>

          {/* Guards Tab */}
          <TabsContent value="guards">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">All Guards</h2>
              {guardsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : guardsQuery.data && guardsQuery.data.length > 0 ? (
                <div className="space-y-3">
                  {guardsQuery.data.map((guard) => (
                    <div
                      key={guard.id}
                      className="flex items-center justify-between p-4 bg-slate-50 border border-border rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-foreground">{guard.name}</p>
                        <p className="text-sm text-muted-foreground">{guard.email}</p>
                      </div>
                      <Badge variant={guard.isActive ? "default" : "secondary"}>
                        {guard.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No guards found</p>
              )}
            </Card>
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests">
            <Card className="card-elevated p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Pending Worker Requests</h2>
              {pendingRequestsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : pendingRequestsQuery.data && pendingRequestsQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {pendingRequestsQuery.data.map((item: any) => (
                    <div
                      key={item.request.id}
                      className="p-4 bg-slate-50 border border-border rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-medium text-foreground">
                            {item.request.requestType === "add" ? "Add Guard" : "Remove Guard"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Guard: {item.guard.name} → Area: {item.area.name}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Requested by: {item.controller.name}
                          </p>
                        </div>
                        <Badge
                          variant={
                            item.request.requestType === "add" ? "default" : "secondary"
                          }
                        >
                          {item.request.requestType === "add" ? "Add" : "Remove"}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="button-primary"
                          onClick={() =>
                            approveRequestMutation.mutate({ requestId: item.request.id })
                          }
                          disabled={approveRequestMutation.isPending}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          className="button-secondary"
                          onClick={() =>
                            rejectRequestMutation.mutate({ requestId: item.request.id })
                          }
                          disabled={rejectRequestMutation.isPending}
                        >
                          <AlertCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No pending requests</p>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
