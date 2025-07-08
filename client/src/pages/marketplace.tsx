import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertDishSchema, insertReservationSchema, type Dish, type InsertDish, type InsertReservation } from "@shared/schema";
import { 
  UtensilsCrossed, 
  ShoppingBasket, 
  ChefHat, 
  MapPin, 
  User, 
  Eye, 
  Heart, 
  Edit, 
  Trash2, 
  Plus,
  Search,
  Navigation,
  RotateCcw
} from "lucide-react";
import { z } from "zod";
import { getCurrentLocation, calculateDistance, sortByDistance as sortDishesByDistance, getAddressFromCoordinates, getShortLocationName } from "@/lib/geolocation";

export default function Marketplace() {
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [reservationDialogOpen, setReservationDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [dishToEdit, setDishToEdit] = useState<Dish | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [cuisineFilter, setCuisineFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [userLocationName, setUserLocationName] = useState<string>("Your Location");
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt' | 'loading'>('prompt');
  const [sortByDistance, setSortByDistance] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Handle geolocation on component mount
  useEffect(() => {
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      setLocationPermission('loading');
      
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      // First check the permission state if available
      if ('permissions' in navigator) {
        try {
          const permission = await navigator.permissions.query({ name: 'geolocation' });
          console.log('Permission state:', permission.state);
          
          if (permission.state === 'denied') {
            throw new Error('Geolocation permission is denied. Please enable location access in your browser settings.');
          }
        } catch (permError) {
          console.log('Permission API not fully supported, proceeding with location request');
        }
      }

      const position = await getCurrentLocation();
      const coords = {
        lat: position.coords.latitude,
        lon: position.coords.longitude
      };
      setUserLocation(coords);
      
      // Get short readable location name for header
      try {
        const locationName = await getShortLocationName(coords.lat, coords.lon);
        setUserLocationName(locationName);
      } catch (error) {
        console.error('Failed to get location name:', error);
        setUserLocationName("Your Location");
      }
      
      setLocationPermission('granted');
      
      toast({
        title: "Location enabled",
        description: "Now showing distances to dishes near you",
        duration: 3000
      });
    } catch (error) {
      setLocationPermission('denied');
      setUserLocationName("Location Access Needed");
      console.error('Location permission denied:', error);
      
      // Show helpful error message to user
      toast({
        title: "Location access needed",
        description: "Please enable location in your browser settings and refresh the page",
        duration: 5000,
        variant: "destructive"
      });
    }
  };

  // Fetch dishes
  const { data: dishes = [], isLoading } = useQuery<Dish[]>({
    queryKey: ['/api/dishes'],
  });

  // Create dish mutation
  const createDishMutation = useMutation({
    mutationFn: async (dishData: InsertDish) => {
      const response = await apiRequest('POST', '/api/dishes', dishData);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add dish');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dishes'] });
      toast({ 
        title: "Success", 
        description: "Dish added successfully!",
        duration: 2000 
      });
      dishForm.reset();
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Failed to add dish";
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
    }
  });

  // Create reservation mutation
  const createReservationMutation = useMutation({
    mutationFn: async (reservationData: InsertReservation) => {
      const response = await apiRequest('POST', '/api/reservations', reservationData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dishes'] });
      toast({ 
        title: "Success", 
        description: "Reservation confirmed! You'll receive pickup details soon.",
        duration: 2000
      });
      setReservationDialogOpen(false);
      reservationForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create reservation", variant: "destructive" });
    }
  });

  // Delete dish mutation
  const deleteDishMutation = useMutation({
    mutationFn: async (dishId: number) => {
      const response = await apiRequest('DELETE', `/api/dishes/${dishId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dishes'] });
      toast({ title: "Success", description: "Dish removed successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove dish", variant: "destructive" });
    }
  });

  // Update dish mutation
  const updateDishMutation = useMutation({
    mutationFn: async (data: { id: number; dish: InsertDish }) => {
      const response = await apiRequest('PUT', `/api/dishes/${data.id}`, data.dish);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dishes'] });
      setEditDialogOpen(false);
      setDishToEdit(null);
      editForm.reset();
      toast({ title: "Success", description: "Dish updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update dish", variant: "destructive" });
    }
  });

  // Form for adding dishes
  const dishForm = useForm<InsertDish>({
    resolver: zodResolver(insertDishSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      totalPortions: 5,
      cuisine: "",
      chefName: "",
      chefLocation: userLocationName !== "Your Location" && userLocationName !== "Location Access Needed" ? userLocationName : "",
      latitude: undefined,
      longitude: undefined,
      sellerId: "",
      chefEmail: "",
      imageUrl: "",
    },
  });

  // Form for reservations
  const reservationForm = useForm<InsertReservation & { buyerName: string; buyerPhone: string; pickupTime: string }>({
    resolver: zodResolver(insertReservationSchema.extend({
      buyerName: z.string().min(1, "Name is required"),
      buyerPhone: z.string().min(10, "Valid phone number required"),
      pickupTime: z.string().min(1, "Pickup time is required"),
    })),
    defaultValues: {
      dishId: 0,
      buyerName: "",
      buyerPhone: "",
      pickupTime: "",
    },
  });

  // Form for editing dishes
  const editForm = useForm<InsertDish>({
    resolver: zodResolver(insertDishSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      totalPortions: 5,
      cuisine: "",
      chefName: "",
      chefLocation: "",
      chefAddress: "",
      chefPhone: "",
      latitude: undefined,
      longitude: undefined,
      sellerId: "",
      chefEmail: "",
    },
  });

  const onSubmitDish = (data: InsertDish) => {
    const priceInCents = Math.round(data.price * 100);
    createDishMutation.mutate({ ...data, price: priceInCents });
  };

  const onSubmitEditDish = (data: InsertDish) => {
    if (!dishToEdit) return;
    const priceInCents = Math.round(data.price * 100);
    updateDishMutation.mutate({ 
      id: dishToEdit.id, 
      dish: { ...data, price: priceInCents } 
    });
  };

  const handleGetLocation = async () => {
    try {
      const position = await getCurrentLocation();
      dishForm.setValue('latitude', position.coords.latitude);
      dishForm.setValue('longitude', position.coords.longitude);
      
      // Try to get a readable address
      try {
        const address = await getAddressFromCoordinates(
          position.coords.latitude, 
          position.coords.longitude
        );
        dishForm.setValue('chefLocation', address);
      } catch (error) {
        console.error('Failed to get address:', error);
      }
      
      toast({
        title: "Location captured",
        description: "Your location has been added to help buyers find you",
        duration: 2000
      });
    } catch (error) {
      toast({
        title: "Location access denied",
        description: "Unable to get your location. You can still add your dish manually.",
        variant: "destructive"
      });
    }
  };

  const onSubmitReservation = (data: InsertReservation & { buyerName: string; buyerPhone: string; pickupTime: string }) => {
    createReservationMutation.mutate(data);
  };

  const handleReserveDish = (dish: Dish) => {
    setSelectedDish(dish);
    reservationForm.setValue('dishId', dish.id);
    setReservationDialogOpen(true);
  };

  const handleEditDish = (dish: Dish) => {
    setDishToEdit(dish);
    // Populate the edit form with existing dish data
    editForm.reset({
      name: dish.name,
      description: dish.description,
      price: dish.price / 100, // Convert cents back to dollars
      totalPortions: dish.totalPortions,
      cuisine: dish.cuisine,
      chefName: dish.chefName,
      chefLocation: dish.chefLocation,
      chefAddress: dish.chefAddress || "",
      chefPhone: dish.chefPhone || "",
      latitude: dish.latitude,
      longitude: dish.longitude,
      sellerId: dish.sellerId,
      chefEmail: dish.chefEmail,
    });
    setEditDialogOpen(true);
  };

  const getAvailabilityStatus = (dish: Dish) => {
    if (dish.availablePortions === 0) return { text: "Sold Out", color: "bg-error" };
    if (dish.availablePortions === 1) return { text: "1 Left", color: "bg-warning" };
    return { text: "Available", color: "bg-success" };
  };

  // Filter and sort dishes based on search, filter criteria, and location
  const filteredAndSortedDishes = (() => {
    // First, filter dishes
    const filtered = dishes.filter((dish) => {
      // Search filter
      const matchesSearch = dish.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           dish.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           dish.chefName.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Cuisine filter
      const matchesCuisine = cuisineFilter === "all" || 
                            dish.cuisine.toLowerCase().includes(cuisineFilter.toLowerCase());
      
      // Price filter
      const priceInDollars = dish.price / 100;
      const matchesPrice = priceFilter === "all" ||
                          (priceFilter === "under15" && priceInDollars < 15) ||
                          (priceFilter === "15-25" && priceInDollars >= 15 && priceInDollars <= 25) ||
                          (priceFilter === "over25" && priceInDollars > 25);
      
      return matchesSearch && matchesCuisine && matchesPrice;
    });

    // Then, sort by distance if user location is available and sorting is enabled
    if (sortByDistance && userLocation) {
      return sortDishesByDistance(filtered, userLocation.lat, userLocation.lon);
    }

    // Add distance information even if not sorting
    if (userLocation) {
      return filtered.map(dish => ({
        ...dish,
        distance: dish.latitude && dish.longitude 
          ? calculateDistance(userLocation.lat, userLocation.lon, dish.latitude, dish.longitude)
          : undefined
      }));
    }

    return filtered;
  })();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading delicious dishes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <UtensilsCrossed className="text-white h-5 w-5" />
              </div>
              <h1 className="text-2xl font-bold text-neutral">NeighborEats</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-2 text-sm text-gray-600">
                <MapPin className={`h-4 w-4 ${locationPermission === 'granted' ? 'text-green-600' : 'text-primary'}`} />
                <span className={locationPermission === 'loading' ? 'animate-pulse' : ''}>
                  {locationPermission === 'loading' ? 'Locating...' : userLocationName}
                </span>
                {locationPermission === 'denied' && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={requestLocationPermission}
                      className="h-6 px-2 text-xs hover:bg-primary/10"
                      title="Click to request location access"
                    >
                      🔄 Try Again
                    </Button>
                    <span className="text-xs text-gray-500">
                      or enable location in browser settings
                    </span>
                  </>
                )}
              </div>
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-gray-600" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="buyer" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white border border-gray-200 h-auto p-0 rounded-none sticky top-0 z-10">
            <TabsTrigger 
              value="buyer" 
              className="py-4 px-6 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none rounded-none"
            >
              <ShoppingBasket className="h-4 w-4 mr-2" />
              Browse Dishes
            </TabsTrigger>
            <TabsTrigger 
              value="seller" 
              className="py-4 px-6 data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none rounded-none"
            >
              <ChefHat className="h-4 w-4 mr-2" />
              Sell Your Dish
            </TabsTrigger>
          </TabsList>

          {/* Buyer View */}
          <TabsContent value="buyer" className="mt-8 space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-4">
              <h2 className="text-3xl sm:text-4xl font-bold text-neutral">Discover Amazing Home-Cooked Meals</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Support your neighbors and enjoy authentic, homemade dishes from talented home chefs in your area.
              </p>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input 
                  placeholder="Search dishes..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={cuisineFilter} onValueChange={setCuisineFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="All Cuisines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cuisines</SelectItem>
                  <SelectItem value="italian">Italian</SelectItem>
                  <SelectItem value="asian">Asian</SelectItem>
                  <SelectItem value="mexican">Mexican</SelectItem>
                  <SelectItem value="indian">Indian</SelectItem>
                  <SelectItem value="american">American</SelectItem>
                  <SelectItem value="middle eastern">Middle Eastern</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priceFilter} onValueChange={setPriceFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="All Prices" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Prices</SelectItem>
                  <SelectItem value="under15">Under $15</SelectItem>
                  <SelectItem value="15-25">$15 - $25</SelectItem>
                  <SelectItem value="over25">Over $25</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Location Controls */}
            {userLocation && (
              <div className="flex items-center gap-4 bg-green-50 border border-green-200 p-3 rounded-lg">
                <Navigation className="h-4 w-4 text-green-600" />
                <span className="text-green-800 text-sm font-medium">Location enabled</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortByDistance(!sortByDistance)}
                  className={sortByDistance ? "bg-green-100 border-green-300" : ""}
                >
                  {sortByDistance ? "Distance Sorted" : "Sort by Distance"}
                </Button>
              </div>
            )}

            {locationPermission === 'denied' && (
              <div className="flex items-center justify-between gap-4 bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-yellow-600" />
                  <span className="text-yellow-800 text-sm">Enable location to see distances to dishes</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={requestLocationPermission}
                  disabled={locationPermission === 'loading'}
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  {locationPermission === 'loading' ? 'Getting Location...' : 'Enable Location'}
                </Button>
              </div>
            )}

            {/* Results Count */}
            {dishes.length > 0 && (
              <div className="text-sm text-gray-600">
                Showing {filteredAndSortedDishes.length} of {dishes.length} dishes
                {sortByDistance && userLocation && " (sorted by distance)"}
              </div>
            )}

            {/* Dishes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredAndSortedDishes.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <UtensilsCrossed className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">
                    {dishes.length === 0 ? "No dishes available" : "No dishes match your search"}
                  </h3>
                  <p className="text-gray-500">
                    {dishes.length === 0 ? "Check back soon for delicious home-cooked meals!" : "Try adjusting your search or filters"}
                  </p>
                </div>
              ) : (
                filteredAndSortedDishes.map((dish: any) => {
                  const status = getAvailabilityStatus(dish);
                  return (
                    <Card key={dish.id} className="overflow-hidden hover:shadow-md transition-shadow">
                      <div className="aspect-[4/3] bg-gray-100 relative">
                        {dish.imageUrl ? (
                          <img 
                            src={dish.imageUrl} 
                            alt={dish.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <UtensilsCrossed className="h-12 w-12 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <h3 className="font-semibold text-lg text-neutral">{dish.name}</h3>
                          <Badge className={`${status.color} text-white text-xs`}>
                            {status.text}
                          </Badge>
                        </div>
                        <p className="text-gray-600 text-sm line-clamp-2">{dish.description}</p>
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <User className="h-4 w-4" />
                            <span>{dish.chefName}</span>
                            <span className="text-gray-300">•</span>
                            <span>{dish.chefLocation}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-400">
                            <span>Seller ID: {dish.sellerId}</span>
                            {dish.distance !== undefined && (
                              <div className="flex items-center space-x-1 text-green-600">
                                <Navigation className="h-3 w-3" />
                                <span>{dish.distance} miles</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="space-y-1">
                            <div className="text-xl font-bold text-neutral">
                              ${(dish.price / 100).toFixed(2)}
                            </div>
                            <div className="text-sm text-gray-500">
                              {dish.availablePortions} of {dish.totalPortions} portions left
                            </div>
                          </div>
                          <Button
                            onClick={() => handleReserveDish(dish)}
                            disabled={dish.availablePortions === 0}
                            className="bg-primary hover:bg-primary/90"
                          >
                            {dish.availablePortions === 0 ? 'Sold Out' : 'Reserve'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          {/* Seller View */}
          <TabsContent value="seller" className="mt-8 space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-4">
              <h2 className="text-3xl sm:text-4xl font-bold text-neutral">Share Your Culinary Talent</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Turn your favorite recipe into a neighborhood treasure. Sell up to 5 portions of your signature dish to local food lovers.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Add Dish Form */}
              <Card className="p-6">
                <CardHeader className="px-0 pt-0">
                  <CardTitle className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                      <Plus className="h-5 w-5 text-white" />
                    </div>
                    <span>Add Your Favorite Dish</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-0 pb-0">
                  <Form {...dishForm}>
                    <form onSubmit={dishForm.handleSubmit(onSubmitDish)} className="space-y-6">
                      <FormField
                        control={dishForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dish Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Grandma's Apple Pie" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dishForm.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe your dish, ingredients, and what makes it special..."
                                className="resize-none"
                                rows={4}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={dishForm.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Price per Portion</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                                  <Input 
                                    type="number"
                                    min="1"
                                    max="100"
                                    step="0.01"
                                    placeholder="15.00"
                                    className="pl-8"
                                    {...field}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={dishForm.control}
                          name="totalPortions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Number of Portions</FormLabel>
                              <FormControl>
                                <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {[1, 2, 3, 4, 5].map(num => (
                                      <SelectItem key={num} value={num.toString()}>
                                        {num} portion{num > 1 ? 's' : ''}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={dishForm.control}
                        name="cuisine"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cuisine Type</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select cuisine..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="italian">Italian</SelectItem>
                                  <SelectItem value="asian">Asian</SelectItem>
                                  <SelectItem value="mexican">Mexican</SelectItem>
                                  <SelectItem value="indian">Indian</SelectItem>
                                  <SelectItem value="american">American</SelectItem>
                                  <SelectItem value="mediterranean">Mediterranean</SelectItem>
                                  <SelectItem value="french">French</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={dishForm.control}
                          name="chefName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Your Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter your name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={dishForm.control}
                          name="sellerId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Seller ID</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter your seller ID" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={dishForm.control}
                        name="chefEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Address</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="Enter your email" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dishForm.control}
                        name="chefAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pickup Address</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="123 Main St, City, State 12345" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dishForm.control}
                        name="chefPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Phone</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="(555) 123-4567" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dishForm.control}
                        name="chefLocation"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Location</FormLabel>
                            <FormControl>
                              <div className="flex gap-2">
                                <Input 
                                  placeholder="Enter your address or neighborhood" 
                                  {...field}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={handleGetLocation}
                                  className="shrink-0"
                                >
                                  <Navigation className="h-4 w-4 mr-1" />
                                  Auto-detect
                                </Button>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={dishForm.control}
                        name="imageUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Image URL (optional)</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="https://example.com/image.jpg" 
                                value={field.value || ""} 
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                name={field.name}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button 
                        type="submit" 
                        className="w-full bg-secondary hover:bg-secondary/90"
                        disabled={createDishMutation.isPending}
                      >
                        {createDishMutation.isPending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        ) : (
                          <Plus className="h-4 w-4 mr-2" />
                        )}
                        Add Dish to Marketplace
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              {/* My Active Dishes */}
              <div className="space-y-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center">
                    <Eye className="h-5 w-5 text-neutral" />
                  </div>
                  <h3 className="text-xl font-bold text-neutral">My Active Dishes</h3>
                </div>

                <div className="space-y-4">
                  {dishes.filter(dish => dish.chefName).length === 0 ? (
                    <Card className="p-8 text-center bg-gray-50">
                      <UtensilsCrossed className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <h4 className="text-lg font-medium text-gray-600 mb-2">No dishes yet</h4>
                      <p className="text-gray-500">Add your first dish to start selling to your neighbors!</p>
                    </Card>
                  ) : (
                    dishes.filter(dish => dish.chefName).map(dish => (
                      <Card key={dish.id} className="p-4">
                        <div className="flex items-start space-x-4">
                          <div className="w-20 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                            {dish.imageUrl ? (
                              <img 
                                src={dish.imageUrl} 
                                alt={dish.name}
                                className="w-full h-full object-cover rounded-lg"
                              />
                            ) : (
                              <UtensilsCrossed className="h-6 w-6 text-gray-400" />
                            )}
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex justify-between items-start">
                              <h4 className="font-semibold text-neutral">{dish.name}</h4>
                              <span className="text-lg font-bold text-neutral">
                                ${(dish.price / 100).toFixed(2)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4 text-sm text-gray-600">
                                <span><Eye className="h-3 w-3 mr-1 inline" /> Views</span>
                                <span><Heart className="h-3 w-3 mr-1 inline" /> {dish.totalPortions - dish.availablePortions} reserved</span>
                              </div>
                              <div className="text-sm">
                                <span className="text-warning font-medium">{dish.availablePortions}</span>
                                <span className="text-gray-500"> of {dish.totalPortions} left</span>
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-secondary hover:text-secondary/80"
                                onClick={() => handleEditDish(dish)}
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-error hover:text-error/80"
                                onClick={() => deleteDishMutation.mutate(dish.id)}
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Remove
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Reservation Modal */}
      <Dialog open={reservationDialogOpen} onOpenChange={setReservationDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reserve Dish</DialogTitle>
          </DialogHeader>
          {selectedDish && (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-neutral">{selectedDish.name}</h4>
                <p className="text-gray-600 text-sm">by {selectedDish.chefName}</p>
                <p className="text-lg font-bold text-neutral mt-2">
                  ${(selectedDish.price / 100).toFixed(2)}
                </p>
              </div>
              
              {/* Pickup Information */}
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4">
                <h4 className="font-semibold text-blue-800 mb-2 flex items-center">
                  📍 Pickup Information
                </h4>
                {selectedDish.chefAddress && (
                  <p className="text-sm text-blue-700 mb-1">
                    <span className="font-medium">Address:</span> {selectedDish.chefAddress}
                  </p>
                )}
                {selectedDish.chefPhone && (
                  <p className="text-sm text-blue-700 mb-1">
                    <span className="font-medium">Phone:</span> {selectedDish.chefPhone}
                  </p>
                )}
                <p className="text-sm text-blue-700">
                  <span className="font-medium">Email:</span> {selectedDish.chefEmail}
                </p>
                <p className="text-xs text-blue-600 mt-2 italic">
                  The chef will be contacted with your details after reservation
                </p>
              </div>
              <Form {...reservationForm}>
                <form onSubmit={reservationForm.handleSubmit(onSubmitReservation)} className="space-y-4">
                  <FormField
                    control={reservationForm.control}
                    name="buyerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={reservationForm.control}
                    name="buyerPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="(555) 123-4567" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={reservationForm.control}
                    name="pickupTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pickup Time Preference</FormLabel>
                        <FormControl>
                          <Select onValueChange={field.onChange}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pickup time" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="today-6pm">Today 6:00 PM - 8:00 PM</SelectItem>
                              <SelectItem value="tomorrow-12pm">Tomorrow 12:00 PM - 2:00 PM</SelectItem>
                              <SelectItem value="tomorrow-6pm">Tomorrow 6:00 PM - 8:00 PM</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex space-x-3">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setReservationDialogOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      className="flex-1 bg-primary hover:bg-primary/90"
                      disabled={createReservationMutation.isPending}
                    >
                      {createReservationMutation.isPending ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      ) : null}
                      Confirm Reservation
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dish Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Dish</DialogTitle>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onSubmitEditDish)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dish Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Grandma's Famous Lasagna" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Describe your delicious dish..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          {...field} 
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="totalPortions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Portions</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={editForm.control}
                name="cuisine"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cuisine Type</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Italian, Mexican, Asian" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="chefName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chef Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Your name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="chefAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pickup Address</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="123 Main St, City, State 12345" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="chefPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Phone</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="(555) 123-4567" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1 bg-primary hover:bg-primary/90"
                  disabled={updateDishMutation.isPending}
                >
                  {updateDishMutation.isPending ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : null}
                  Update Dish
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
