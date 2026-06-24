import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListMenuItems,
  useCreateOrder,
  MenuItem,
} from "@workspace/api-client-react";
import { useCartStore } from "@/store/cart";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { Coffee, Minus, Plus, ShoppingBag, ArrowLeft, CheckCircle2, ChevronRight, Image as ImageIcon } from "lucide-react";

export default function CustomerMenu() {
  const { tableId } = useParams();
  const { data: menuItems, isLoading } = useListMenuItems();
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  const { items: cartItems, addItem, removeItem, updateQuantity, getTotal, clearCart } = useCartStore();
  const { toast } = useToast();
  const createOrder = useCreateOrder();
  
  const [orderPlaced, setOrderPlaced] = useState<{id: number, status: string} | null>(null);

  // Derive categories
  const categories = ["All", ...Array.from(new Set(menuItems?.map(item => item.category) || []))];
  
  const filteredItems = activeCategory === "All" 
    ? menuItems 
    : menuItems?.filter(item => item.category === activeCategory);

  const availableItems = filteredItems?.filter(item => item.isAvailable);

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = getTotal();

  const handlePlaceOrder = () => {
    if (!tableId || cartItems.length === 0) return;

    createOrder.mutate(
      {
        data: {
          tableId: parseInt(tableId),
          items: cartItems.map(item => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity
          }))
        }
      },
      {
        onSuccess: (order) => {
          setOrderPlaced({ id: order.id, status: order.status });
          clearCart();
          setIsCartOpen(false);
          window.scrollTo(0, 0);
        },
        onError: () => {
          toast({
            title: "Order Failed",
            description: "Could not place order. Please check with staff.",
            variant: "destructive"
          });
        }
      }
    );
  };

  if (orderPlaced) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
          <CheckCircle2 className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-primary mb-2">Order Placed!</h1>
        <p className="text-muted-foreground text-lg mb-8">
          Table {tableId} &middot; Order #{orderPlaced.id}
        </p>
        
        <Card className="w-full max-w-sm mb-8 bg-white/50 border-primary/10">
          <CardContent className="pt-6">
            <h3 className="font-medium text-lg mb-2">Status</h3>
            <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200 text-base py-1 px-4">
              Pending
            </Badge>
            <p className="text-sm text-muted-foreground mt-4">
              We've received your order and will start preparing it shortly.
            </p>
          </CardContent>
        </Card>

        <Button variant="outline" onClick={() => setOrderPlaced(null)} className="h-12 px-6">
          Order Something Else
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#FAF8F5] pb-24">
      {/* Header */}
      <header className="bg-white sticky top-0 z-10 border-b border-border shadow-sm">
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
              <Coffee className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-serif text-xl font-bold text-primary">CaféQR</h1>
          </div>
          <Badge variant="secondary" className="font-mono text-sm px-3 py-1">
            Table {tableId}
          </Badge>
        </div>
        
        {/* Categories */}
        <div className="overflow-x-auto scrollbar-hide px-4 py-3 flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${
                activeCategory === cat 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Menu List */}
      <main className="p-4 max-w-2xl mx-auto space-y-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="overflow-hidden border-none shadow-sm">
              <div className="flex h-32">
                <Skeleton className="w-32 h-full rounded-none" />
                <div className="p-3 flex-1 flex flex-col">
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2 mb-auto" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </div>
            </Card>
          ))
        ) : availableItems?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No items available in this category.
          </div>
        ) : (
          availableItems?.map((item) => (
            <MenuItemCard 
              key={item.id} 
              item={item} 
              onAdd={() => {
                addItem(item);
                toast({
                  title: "Added to cart",
                  description: `${item.name} added to your order`,
                  duration: 2000,
                });
              }} 
            />
          ))
        )}
      </main>

      {/* Floating Cart Button */}
      {totalItems > 0 && (
        <div className="fixed bottom-6 left-0 right-0 px-4 flex justify-center z-40 pointer-events-none">
          <Button 
            size="lg" 
            className="w-full max-w-sm h-14 rounded-full shadow-xl text-base pointer-events-auto flex justify-between px-6 bg-primary hover:bg-primary/90"
            onClick={() => setIsCartOpen(true)}
          >
            <div className="flex items-center gap-2">
              <div className="bg-white/20 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">
                {totalItems}
              </div>
              <span>View Order</span>
            </div>
            <span className="font-bold">${(cartTotal).toFixed(2)}</span>
          </Button>
        </div>
      )}

      {/* Cart Drawer */}
      <Drawer open={isCartOpen} onOpenChange={setIsCartOpen}>
        <DrawerContent className="max-h-[90dvh]">
          <DrawerHeader className="border-b text-left flex justify-between items-center">
            <DrawerTitle className="text-xl font-serif">Your Order</DrawerTitle>
            <Badge variant="secondary">Table {tableId}</Badge>
          </DrawerHeader>
          
          <div className="p-4 overflow-y-auto flex-1">
            {cartItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
                <ShoppingBag className="w-12 h-12 mb-4 opacity-20" />
                <p>Your cart is empty</p>
                <Button variant="link" onClick={() => setIsCartOpen(false)} className="mt-4">
                  Browse Menu
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map((cartItem) => (
                  <div key={cartItem.menuItem.id} className="flex gap-4 items-center bg-white p-3 rounded-xl border border-border/50">
                    <div className="w-16 h-16 rounded-md bg-muted overflow-hidden shrink-0">
                      {cartItem.menuItem.imageUrl ? (
                        <img src={cartItem.menuItem.imageUrl} alt={cartItem.menuItem.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <ImageIcon className="w-6 h-6 opacity-20" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate leading-tight">{cartItem.menuItem.name}</h4>
                      <div className="text-primary font-bold text-sm mt-1">
                        ${(cartItem.menuItem.price).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-muted/50 rounded-full px-2 py-1 shrink-0 border border-border">
                      <button 
                        onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-4 text-center font-medium font-mono">{cartItem.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {cartItems.length > 0 && (
            <DrawerFooter className="border-t bg-muted/20">
              <div className="flex justify-between items-center mb-4 px-2">
                <span className="text-muted-foreground font-medium text-lg">Total</span>
                <span className="text-2xl font-bold text-primary">${(cartTotal).toFixed(2)}</span>
              </div>
              <Button 
                size="lg" 
                className="w-full h-14 text-lg font-medium"
                onClick={handlePlaceOrder}
                disabled={createOrder.isPending}
              >
                {createOrder.isPending ? "Processing..." : "Place Order"}
              </Button>
            </DrawerFooter>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function MenuItemCard({ item, onAdd }: { item: MenuItem; onAdd: () => void }) {
  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow bg-white">
      <div className="flex h-32 sm:h-40">
        <div className="w-32 sm:w-40 bg-muted shrink-0 relative">
          {item.imageUrl ? (
            <img 
              src={item.imageUrl} 
              alt={item.name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <ImageIcon className="w-8 h-8 opacity-20" />
            </div>
          )}
        </div>
        <div className="p-3 sm:p-4 flex-1 flex flex-col min-w-0">
          <div className="flex justify-between items-start gap-2 mb-1">
            <h3 className="font-medium text-base sm:text-lg leading-tight line-clamp-2">{item.name}</h3>
            <span className="font-bold text-primary shrink-0">${(item.price).toFixed(2)}</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mb-auto leading-relaxed">
            {item.description}
          </p>
          <div className="mt-2 flex justify-end">
            <Button size="sm" onClick={onAdd} className="rounded-full h-8 px-4 text-xs font-medium">
              <Plus className="w-3 h-3 mr-1" /> Add
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
