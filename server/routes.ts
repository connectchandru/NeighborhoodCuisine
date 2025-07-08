import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertDishSchema, insertReservationSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get all dishes
  app.get("/api/dishes", async (req, res) => {
    try {
      const dishes = await storage.getAllDishes();
      res.json(dishes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dishes" });
    }
  });

  // Create a new dish
  app.post("/api/dishes", async (req, res) => {
    try {
      const dishData = insertDishSchema.parse(req.body);
      
      // Check if seller ID or email already exists
      const existingDishes = await storage.getAllDishes();
      const existingEmail = existingDishes.find(dish => dish.chefEmail === dishData.chefEmail);
      const existingSellerId = existingDishes.find(dish => dish.sellerId === dishData.sellerId);
      
      if (existingEmail) {
        return res.status(400).json({ message: "A seller with this email already exists" });
      }
      
      if (existingSellerId) {
        return res.status(400).json({ message: "This seller ID is already taken" });
      }
      
      const dish = await storage.createDish(dishData);
      res.status(201).json(dish);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid dish data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create dish" });
      }
    }
  });

  // Update a dish
  app.put("/api/dishes/:id", async (req, res) => {
    try {
      const dishId = parseInt(req.params.id);
      const result = insertDishSchema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          error: "Invalid input", 
          details: result.error.issues 
        });
      }
      
      const updatedDish = await storage.updateDish(dishId, result.data);
      
      if (!updatedDish) {
        return res.status(404).json({ error: "Dish not found" });
      }
      
      res.json(updatedDish);
    } catch (error: any) {
      console.error("Update dish error:", error);
      res.status(500).json({ error: "Failed to update dish" });
    }
  });

  // Delete a dish
  app.delete("/api/dishes/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteDish(id);
      if (success) {
        res.json({ message: "Dish deleted successfully" });
      } else {
        res.status(404).json({ message: "Dish not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete dish" });
    }
  });

  // Create a reservation
  app.post("/api/reservations", async (req, res) => {
    try {
      const reservationData = insertReservationSchema.parse(req.body);
      
      // Check if dish exists and has available portions
      const dish = await storage.getDishById(reservationData.dishId);
      if (!dish) {
        return res.status(404).json({ message: "Dish not found" });
      }
      
      if (dish.availablePortions <= 0) {
        return res.status(400).json({ message: "No portions available" });
      }
      
      // Create reservation
      const reservation = await storage.createReservation(reservationData);
      
      // Update dish portions
      await storage.updateDishPortions(dish.id, dish.availablePortions - 1);
      
      res.status(201).json(reservation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid reservation data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create reservation" });
      }
    }
  });

  // Get reservations for a dish
  app.get("/api/dishes/:id/reservations", async (req, res) => {
    try {
      const dishId = parseInt(req.params.id);
      const reservations = await storage.getReservationsByDish(dishId);
      res.json(reservations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reservations" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
