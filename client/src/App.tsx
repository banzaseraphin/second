import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import RoleSelection from "./pages/RoleSelection";
import GuardSignIn from "./pages/GuardSignIn";
import GuardSignUp from "./pages/GuardSignUp";
import GuardDashboard from "./pages/GuardDashboard";
import GuardScanQR from "./pages/GuardScanQR";
import ControllerSignIn from "./pages/ControllerSignIn";
import ControllerSignUp from "./pages/ControllerSignUp";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import ControllerDashboard from "./pages/ControllerDashboard";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={RoleSelection} />
      <Route path={"/guard/signin"} component={GuardSignIn} />
      <Route path={"/guard/signup"} component={GuardSignUp} />
      <Route path={"/guard/dashboard"} component={GuardDashboard} />
      <Route path={"/guard/scan"} component={GuardScanQR} />
      <Route path={"/controller/signin"} component={ControllerSignIn} />
      <Route path={"/controller/signup"} component={ControllerSignUp} />
      <Route path={"/controller/dashboard"} component={ControllerDashboard} />
      <Route path={"/admin/login"} component={AdminLogin} />
      <Route path={"/admin/dashboard"} component={AdminDashboard} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
