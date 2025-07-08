import { dishes, reservations, type Dish, type InsertDish, type Reservation, type InsertReservation } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Dish operations
  getAllDishes(): Promise<Dish[]>;
  getDishById(id: number): Promise<Dish | undefined>;
  createDish(dish: InsertDish): Promise<Dish>;
  updateDish(id: number, dish: InsertDish): Promise<Dish | undefined>;
  updateDishPortions(id: number, availablePortions: number): Promise<Dish | undefined>;
  deleteDish(id: number): Promise<boolean>;
  
  // Reservation operations
  createReservation(reservation: InsertReservation): Promise<Reservation>;
  getReservationsByDish(dishId: number): Promise<Reservation[]>;
  getAllReservations(): Promise<Reservation[]>;
}

export class MemStorage implements IStorage {
  private dishes: Map<number, Dish>;
  private reservations: Map<number, Reservation>;
  private currentDishId: number;
  private currentReservationId: number;

  constructor() {
    this.dishes = new Map();
    this.reservations = new Map();
    this.currentDishId = 1;
    this.currentReservationId = 1;
  }

  async getAllDishes(): Promise<Dish[]> {
    return Array.from(this.dishes.values()).filter(dish => dish.isActive);
  }

  async getDishById(id: number): Promise<Dish | undefined> {
    return this.dishes.get(id);
  }

  async createDish(insertDish: InsertDish): Promise<Dish> {
    const id = this.currentDishId++;
    const dish: Dish = {
      ...insertDish,
      id,
      totalPortions: insertDish.totalPortions || 5,
      availablePortions: insertDish.totalPortions || 5,
      chefLocation: insertDish.chefLocation || "Downtown Area",
      imageUrl: insertDish.imageUrl || null,
      isActive: true,
    };
    this.dishes.set(id, dish);
    return dish;
  }

  async updateDishPortions(id: number, availablePortions: number): Promise<Dish | undefined> {
    const dish = this.dishes.get(id);
    if (!dish) return undefined;
    
    const updatedDish = { ...dish, availablePortions };
    this.dishes.set(id, updatedDish);
    return updatedDish;
  }

  async deleteDish(id: number): Promise<boolean> {
    const dish = this.dishes.get(id);
    if (!dish) return false;
    
    const updatedDish = { ...dish, isActive: false };
    this.dishes.set(id, updatedDish);
    return true;
  }

  async createReservation(insertReservation: InsertReservation): Promise<Reservation> {
    const id = this.currentReservationId++;
    const reservation: Reservation = {
      ...insertReservation,
      id,
      status: "confirmed",
    };
    this.reservations.set(id, reservation);
    return reservation;
  }

  async getReservationsByDish(dishId: number): Promise<Reservation[]> {
    return Array.from(this.reservations.values()).filter(r => r.dishId === dishId);
  }

  async getAllReservations(): Promise<Reservation[]> {
    return Array.from(this.reservations.values());
  }
}

export class DatabaseStorage implements IStorage {
  async getAllDishes(): Promise<Dish[]> {
    const result = await db.select().from(dishes).where(eq(dishes.isActive, true));
    return result;
  }

  async getDishById(id: number): Promise<Dish | undefined> {
    const [dish] = await db.select().from(dishes).where(eq(dishes.id, id));
    return dish || undefined;
  }

  async createDish(insertDish: InsertDish): Promise<Dish> {
    const [dish] = await db
      .insert(dishes)
      .values({
        ...insertDish,
        availablePortions: insertDish.totalPortions,
        isActive: true,
      })
      .returning();
    return dish;
  }

  async updateDish(id: number, updatedDish: InsertDish): Promise<Dish | undefined> {
    const [dish] = await db
      .update(dishes)
      .set(updatedDish)
      .where(eq(dishes.id, id))
      .returning();
    return dish || undefined;
  }

  async updateDishPortions(id: number, availablePortions: number): Promise<Dish | undefined> {
    const [dish] = await db
      .update(dishes)
      .set({ availablePortions })
      .where(eq(dishes.id, id))
      .returning();
    return dish || undefined;
  }

  async deleteDish(id: number): Promise<boolean> {
    const [dish] = await db
      .update(dishes)
      .set({ isActive: false })
      .where(eq(dishes.id, id))
      .returning();
    return !!dish;
  }

  async createReservation(insertReservation: InsertReservation): Promise<Reservation> {
    const [reservation] = await db
      .insert(reservations)
      .values({
        ...insertReservation,
        status: "confirmed",
      })
      .returning();
    return reservation;
  }

  async getReservationsByDish(dishId: number): Promise<Reservation[]> {
    const result = await db.select().from(reservations).where(eq(reservations.dishId, dishId));
    return result;
  }

  async getAllReservations(): Promise<Reservation[]> {
    const result = await db.select().from(reservations);
    return result;
  }
}

export const storage = new DatabaseStorage();
