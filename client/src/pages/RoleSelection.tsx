import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Users, Lock } from "lucide-react";

export default function RoleSelection() {
  const [, setLocation] = useLocation();

  const roles = [
    {
      id: "guard",
      title: "Security Guard",
      description: "Scan QR codes and track patrol checkpoints",
      icon: Shield,
      color: "from-blue-500 to-blue-600",
      action: () => setLocation("/guard/signin"),
    },
    {
      id: "controller",
      title: "Controller",
      description: "Manage guards and approve worker requests",
      icon: Users,
      color: "from-indigo-500 to-indigo-600",
      action: () => setLocation("/controller/signin"),
    },
    {
      id: "admin",
      title: "Administrator",
      description: "Oversee all operations and manage system",
      icon: Lock,
      color: "from-purple-500 to-purple-600",
      action: () => setLocation("/admin/login"),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Security Guard Patrol Platform
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Professional patrol management system with real-time tracking and comprehensive reporting
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {roles.map((role, index) => {
            const Icon = role.icon;
            return (
              <Card
                key={role.id}
                className="card-elevated hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer animate-slide-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="p-8 flex flex-col h-full">
                  {/* Icon */}
                  <div
                    className={`w-16 h-16 rounded-lg bg-gradient-to-br ${role.color} flex items-center justify-center mb-6 shadow-lg`}
                  >
                    <Icon className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold text-foreground mb-2">
                    {role.title}
                  </h3>
                  <p className="text-muted-foreground mb-6 flex-grow">
                    {role.description}
                  </p>

                  {/* Button */}
                  <Button
                    onClick={role.action}
                    className="button-primary w-full"
                  >
                    Continue as {role.title}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>
            © 2026 Security Guard Patrol Platform. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
