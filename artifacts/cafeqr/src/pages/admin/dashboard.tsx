import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList, Clock, ChefHat, CheckCircle2, CheckSquare } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading, isError } = useGetDashboardStats();

  if (isError) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
        Failed to load dashboard stats.
      </div>
    );
  }

  const statCards = [
    { title: "Total Today", value: stats?.totalToday, icon: ClipboardList, color: "text-primary" },
    { title: "Pending", value: stats?.pending, icon: Clock, color: "text-orange-500" },
    { title: "Preparing", value: stats?.preparing, icon: ChefHat, color: "text-blue-500" },
    { title: "Ready", value: stats?.ready, icon: CheckSquare, color: "text-green-500" },
    { title: "Delivered", value: stats?.delivered, icon: CheckCircle2, color: "text-muted-foreground" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Overview of today's cafe operations.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat, i) => (
          <Card key={i} className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold">{stat.value || 0}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
