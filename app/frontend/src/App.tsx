import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Dashboard from "@/pages/Dashboard";
import Forecast from "@/pages/Forecast";
import Inventory from "@/pages/Inventory";
import RoutesPage from "@/pages/RoutesPage";
import Alerts from "@/pages/Alerts";
import Simulation from "@/pages/Simulation";

const queryClient = new QueryClient();

const PAGES: Record<string, React.ComponentType> = {
    dashboard: Dashboard,
    forecast: Forecast,
    inventory: Inventory,
    routes: RoutesPage,
    alerts: Alerts,
    simulation: Simulation,
};

const App = () => {
    const [currentPage, setCurrentPage] = useState("dashboard");
    const PageComponent = PAGES[currentPage] || Dashboard;

    return (
        <QueryClientProvider client={queryClient}>
            <TooltipProvider>
                <Toaster />
                <div className="min-h-screen bg-[#0B0F1A] text-gray-100">
                    <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
                    <main className="ml-[240px] p-6 min-h-screen">
                        <PageComponent />
                    </main>
                </div>
            </TooltipProvider>
        </QueryClientProvider>
    );
};

export default App;