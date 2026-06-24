import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { QRCodeCanvas } from "qrcode.react";
import {
  useListTables,
  useCreateTable,
  getListTablesQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Download, Grid2X2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";

export default function AdminTables() {
  const { data: tables, isLoading } = useListTables();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const downloadQR = (tableNumber: number, qrUrl: string) => {
    // Generate a full URL using window.location.host since the DB stores relative paths
    const fullMenuUrl = `${window.location.protocol}//${window.location.host}/menu/${tableNumber}`;
    
    // In a real app, we might use the actual qrCodeUrl from the API if it's an image.
    // For this frontend task, we use qrcode.react to generate it on the fly and download that.
    const canvas = document.getElementById(`qr-${tableNumber}`) as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas
        .toDataURL("image/png")
        .replace("image/png", "image/octet-stream");
      let downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `table-${tableNumber}-qr.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Tables</h1>
          <p className="text-muted-foreground mt-1">Manage cafe tables and their QR codes.</p>
        </div>
        <Button onClick={() => setIsFormOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Add Table
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="bg-muted/30 pb-4">
                <Skeleton className="h-6 w-24" />
              </CardHeader>
              <CardContent className="p-6 flex justify-center">
                <Skeleton className="h-40 w-40 rounded-lg" />
              </CardContent>
              <CardFooter className="bg-muted/10 pt-4 border-t">
                <Skeleton className="h-10 w-full" />
              </CardFooter>
            </Card>
          ))
        ) : tables?.length === 0 ? (
          <div className="col-span-full py-16 text-center border-2 border-dashed rounded-lg bg-muted/20">
            <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
              <Grid2X2 className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-medium text-muted-foreground mb-2">No tables yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Add your first table to generate a QR code.</p>
            <Button onClick={() => setIsFormOpen(true)}>Add Table</Button>
          </div>
        ) : (
          tables?.map((table) => {
            const menuUrl = `${window.location.protocol}//${window.location.host}/menu/${table.tableNumber}`;
            return (
              <Card key={table.id} className="overflow-hidden flex flex-col">
                <CardHeader className="bg-primary/5 pb-4 border-b border-border">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-xl">Table {table.tableNumber}</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      Added {format(new Date(table.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-6 flex-grow flex flex-col items-center justify-center bg-white">
                  <div className="p-4 border-2 border-muted rounded-xl bg-white">
                    <QRCodeCanvas
                      id={`qr-${table.tableNumber}`}
                      value={menuUrl}
                      size={180}
                      level="H"
                      includeMargin={false}
                      fgColor="#3d2b1f"
                    />
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-xs font-mono text-muted-foreground break-all px-4">
                      {menuUrl}
                    </p>
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/10 p-4 border-t border-border">
                  <Button 
                    variant="outline" 
                    className="w-full gap-2"
                    onClick={() => downloadQR(table.tableNumber, table.qrCodeUrl)}
                  >
                    <Download className="w-4 h-4" /> Download QR
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <CreateTableDialog open={isFormOpen} onOpenChange={setIsFormOpen} />
    </div>
  );
}

function CreateTableDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createMutation = useCreateTable();
  const [tableNumber, setTableNumber] = useState<string>("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(tableNumber);
    
    if (isNaN(num) || num <= 0) {
      toast({ title: "Invalid input", description: "Table number must be a positive integer", variant: "destructive" });
      return;
    }

    createMutation.mutate(
      { data: { tableNumber: num } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
          toast({ title: "Table created", description: `Table ${num} added successfully` });
          onOpenChange(false);
          setTableNumber("");
        },
        onError: (err: any) => {
          toast({ 
            title: "Failed to create", 
            description: err?.message || "Table might already exist.", 
            variant: "destructive" 
          });
        }
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Table</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Table Number</label>
            <Input 
              type="number" 
              placeholder="e.g. 12" 
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              min="1"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">A unique QR code will be generated automatically.</p>
          </div>
          <div className="flex justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!tableNumber || createMutation.isPending}>
              {createMutation.isPending ? "Adding..." : "Add Table"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
