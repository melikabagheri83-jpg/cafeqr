import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListMenuItems,
  useCreateMenuItem,
  useUpdateMenuItem,
  useDeleteMenuItem,
  useToggleMenuItemAvailability,
  getListMenuItemsQueryKey,
  MenuItem,
  MenuItemInput,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

const menuItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  price: z.number().min(0, "Price must be positive"),
  imageUrl: z.string().url("Must be a valid URL").or(z.string().length(0)).optional(),
  category: z.string().min(1, "Category is required"),
  isAvailable: z.boolean().default(true),
});

export default function AdminMenu() {
  const { data: menuItems, isLoading } = useListMenuItems();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Menu</h1>
          <p className="text-muted-foreground mt-1">Manage cafe menu items and availability.</p>
        </div>
        <Button onClick={handleOpenCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add Item
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="w-full h-48 rounded-none" />
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
              <CardFooter className="pt-2 flex justify-between">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-8 w-20" />
              </CardFooter>
            </Card>
          ))
        ) : menuItems?.length === 0 ? (
          <div className="col-span-full py-16 text-center border-2 border-dashed rounded-lg bg-muted/20">
            <h3 className="text-xl font-medium text-muted-foreground mb-2">No menu items found</h3>
            <p className="text-sm text-muted-foreground mb-4">Start building your menu by adding your first item.</p>
            <Button onClick={handleOpenCreate}>Add Menu Item</Button>
          </div>
        ) : (
          menuItems?.map((item) => (
            <MenuItemCard 
              key={item.id} 
              item={item} 
              onEdit={() => handleOpenEdit(item)}
              onDelete={() => setDeletingItem(item)}
            />
          ))
        )}
      </div>

      <MenuFormDialog 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        item={editingItem} 
      />

      <DeleteConfirmDialog
        item={deletingItem}
        open={!!deletingItem}
        onOpenChange={(open) => !open && setDeletingItem(null)}
      />
    </div>
  );
}

function MenuItemCard({ item, onEdit, onDelete }: { item: MenuItem; onEdit: () => void; onDelete: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const toggleAvailability = useToggleMenuItemAvailability();

  const handleToggle = (checked: boolean) => {
    toggleAvailability.mutate(
      { id: item.id, data: { isAvailable: checked } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          toast({
            title: "Availability Updated",
            description: `${item.name} is now ${checked ? 'available' : 'unavailable'}`,
          });
        }
      }
    );
  };

  return (
    <Card className={`overflow-hidden flex flex-col transition-all ${!item.isAvailable ? 'opacity-60 grayscale-[0.5]' : ''}`}>
      <div className="relative w-full h-48 bg-muted border-b border-border">
        {item.imageUrl ? (
          <img 
            src={item.imageUrl} 
            alt={item.name} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <ImageIcon className="w-12 h-12 opacity-20" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Badge variant="secondary" className="bg-background/90 backdrop-blur-sm text-foreground">
            {item.category}
          </Badge>
        </div>
      </div>
      <CardHeader className="pb-2 flex-grow">
        <div className="flex justify-between items-start gap-4">
          <CardTitle className="text-lg leading-tight line-clamp-2">{item.name}</CardTitle>
          <span className="font-bold text-lg text-primary">${(item.price).toFixed(2)}</span>
        </div>
        <CardDescription className="line-clamp-2 mt-2">{item.description}</CardDescription>
      </CardHeader>
      <CardFooter className="pt-4 border-t border-border/50 bg-muted/10 flex justify-between items-center gap-2">
        <div className="flex items-center gap-2">
          <Switch 
            checked={item.isAvailable} 
            onCheckedChange={handleToggle}
            disabled={toggleAvailability.isPending}
            aria-label="Toggle availability"
          />
          <span className="text-xs text-muted-foreground font-medium">
            {item.isAvailable ? 'Available' : 'Hidden'}
          </span>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={onEdit}>
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

function MenuFormDialog({ open, onOpenChange, item }: { open: boolean; onOpenChange: (open: boolean) => void; item: MenuItem | null }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createMutation = useCreateMenuItem();
  const updateMutation = useUpdateMenuItem();

  const form = useForm<z.infer<typeof menuItemSchema>>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: item ? {
      name: item.name,
      description: item.description,
      price: item.price,
      imageUrl: item.imageUrl || "",
      category: item.category,
      isAvailable: item.isAvailable,
    } : {
      name: "",
      description: "",
      price: 0,
      imageUrl: "",
      category: "Coffee",
      isAvailable: true,
    },
  });

  const onSubmit = (data: z.infer<typeof menuItemSchema>) => {
    const payload: MenuItemInput = {
      ...data,
      price: Math.round(data.price * 100), // convert dollars back to cents
      imageUrl: data.imageUrl || undefined,
    };

    if (item) {
      updateMutation.mutate(
        { id: item.id, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
            toast({ title: "Item updated successfully" });
            onOpenChange(false);
          }
        }
      );
    } else {
      createMutation.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
            toast({ title: "Item created successfully" });
            onOpenChange(false);
            form.reset();
          }
        }
      );
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(val) => {
      onOpenChange(val);
      if (!val) form.reset();
    }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Menu Item' : 'Add New Menu Item'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Name</FormLabel>
                  <FormControl><Input placeholder="e.g. Latte" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0"
                        placeholder="0.00" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <FormControl><Input placeholder="e.g. Coffee, Pastry" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea placeholder="A brief description of the item..." className="resize-none" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL (Optional)</FormLabel>
                  <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="isAvailable"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Available for order</FormLabel>
                    <CardDescription>
                      Customers can see and order this item
                    </CardDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : item ? "Save Changes" : "Create Item"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmDialog({ item, open, onOpenChange }: { item: MenuItem | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const deleteMutation = useDeleteMenuItem();

  const handleDelete = () => {
    if (!item) return;
    deleteMutation.mutate(
      { id: item.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          toast({ title: "Item deleted successfully" });
          onOpenChange(false);
        }
      }
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete <span className="font-bold text-foreground">{item?.name}</span> from your menu. 
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            onClick={(e) => { e.preventDefault(); handleDelete(); }} 
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete Item"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
