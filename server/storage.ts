import { dishes, reservations, type Dish, type InsertDish, type Reservation, type InsertReservation } from "@shared/schema";

export interface IStorage {
  // Dish operations
  getAllDishes(): Promise<Dish[]>;
  getDishById(id: number): Promise<Dish | undefined>;
  createDish(dish: InsertDish): Promise<Dish>;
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
      availablePortions: insertDish.totalPortions,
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

export const storage = new MemStorage();
