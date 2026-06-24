import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListOrders,
  useUpdateOrderStatus,
  getListOrdersQueryKey,
  Order,
  OrderStatus,
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, ChefHat, CheckSquare, CheckCircle2 } from "lucide-react";

export default function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const { data: orders, isLoading } = useListOrders(
    statusFilter === "all" ? {} : { status: statusFilter as any }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground mt-1">Manage and track cafe orders.</p>
        </div>
      </div>

      <Tabs defaultValue="all" value={statusFilter} onValueChange={setStatusFilter} className="w-full">
        <TabsList className="mb-4 flex flex-wrap h-auto">
          <TabsTrigger value="all">All Orders</TabsTrigger>
          <TabsTrigger value="pending" className="flex gap-2">
            <Clock className="w-4 h-4" /> Pending
          </TabsTrigger>
          <TabsTrigger value="preparing" className="flex gap-2">
            <ChefHat className="w-4 h-4" /> Preparing
          </TabsTrigger>
          <TabsTrigger value="ready" className="flex gap-2">
            <CheckSquare className="w-4 h-4" /> Ready
          </TabsTrigger>
          <TabsTrigger value="delivered" className="flex gap-2">
            <CheckCircle2 className="w-4 h-4" /> Delivered
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Order #</TableHead>
                <TableHead>Table</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : orders?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No orders found.
                  </TableCell>
                </TableRow>
              ) : (
                orders?.map((order) => (
                  <TableRow 
                    key={order.id} 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <TableCell className="font-mono font-medium">#{order.id}</TableCell>
                    <TableCell>Table {order.table.tableNumber}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(order.createdAt), "h:mm a")}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ${(order.totalPrice).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <OrderDetailsDialog 
        order={selectedOrder} 
        open={!!selectedOrder} 
        onOpenChange={(open) => !open && setSelectedOrder(null)} 
      />
    </div>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "pending":
      return <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200">Pending</Badge>;
    case "preparing":
      return <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">Preparing</Badge>;
    case "ready":
      return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">Ready</Badge>;
    case "delivered":
      return <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200">Delivered</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function OrderDetailsDialog({ order, open, onOpenChange }: { order: Order | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateStatus = useUpdateOrderStatus();

  if (!order) return null;

  const handleUpdateStatus = (newStatus: OrderStatus) => {
    updateStatus.mutate(
      { id: order.id, data: { status: newStatus } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({
            title: "Order Updated",
            description: `Order #${order.id} is now ${newStatus}`,
          });
          onOpenChange(false);
        },
        onError: () => {
          toast({
            title: "Update Failed",
            description: "Could not update order status.",
            variant: "destructive",
          });
        }
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex justify-between items-center pr-6">
            <DialogTitle className="font-serif text-2xl">Order #{order.id}</DialogTitle>
            <OrderStatusBadge status={order.status} />
          </div>
          <div className="text-muted-foreground mt-1">
            Table {order.table.tableNumber} &middot; {format(new Date(order.createdAt), "MMM d, h:mm a")}
          </div>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div className="border rounded-md divide-y overflow-hidden">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between items-center p-3 bg-card">
                <div className="flex items-center gap-3">
                  <span className="font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded text-sm font-medium">
                    {item.quantity}x
                  </span>
                  <span className="font-medium">{item.menuItem.name}</span>
                </div>
                <span className="text-muted-foreground">
                  ${(item.priceAtPurchase * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center py-2 px-1 border-t border-dashed">
            <span className="font-medium text-lg">Total</span>
            <span className="font-bold text-xl">${(order.totalPrice).toFixed(2)}</span>
          </div>

          <div className="pt-4 border-t border-border mt-4">
            <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Update Status</h4>
            <div className="grid grid-cols-2 gap-2">
              <Button 
                variant={order.status === "pending" ? "default" : "outline"}
                disabled={order.status === "pending" || updateStatus.isPending}
                onClick={() => handleUpdateStatus("pending")}
                className="w-full"
              >
                Pending
              </Button>
              <Button 
                variant={order.status === "preparing" ? "default" : "outline"}
                disabled={order.status === "preparing" || updateStatus.isPending}
                onClick={() => handleUpdateStatus("preparing")}
                className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 border-blue-200"
              >
                Preparing
              </Button>
              <Button 
                variant={order.status === "ready" ? "default" : "outline"}
                disabled={order.status === "ready" || updateStatus.isPending}
                onClick={() => handleUpdateStatus("ready")}
                className="w-full bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800 border-green-200"
              >
                Ready
              </Button>
              <Button 
                variant={order.status === "delivered" ? "default" : "outline"}
                disabled={order.status === "delivered" || updateStatus.isPending}
                onClick={() => handleUpdateStatus("delivered")}
                className="w-full bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200"
              >
                Delivered
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
