import { pgTable, text, serial, integer, boolean, timestamp, unique, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const dishes = pgTable("dishes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(), // Price in cents
  totalPortions: integer("total_portions").notNull().default(5),
  availablePortions: integer("available_portions").notNull().default(5),
  cuisine: text("cuisine").notNull(),
  chefName: text("chef_name").notNull(),
  chefLocation: text("chef_location").notNull(),
  chefAddress: text("chef_address"), // Physical address for pickup
  chefPhone: text("chef_phone"), // Contact number for coordination
  latitude: real("latitude"),
  longitude: real("longitude"),
  sellerId: text("seller_id").notNull().unique(),
  chefEmail: text("chef_email").notNull().unique(),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
});

export const reservations = pgTable("reservations", {
  id: serial("id").primaryKey(),
  dishId: integer("dish_id").notNull(),
  buyerName: text("buyer_name").notNull(),
  buyerPhone: text("buyer_phone").notNull(),
  pickupTime: text("pickup_time").notNull(),
  status: text("status").notNull().default("confirmed"), // confirmed, completed, cancelled
});

export const insertDishSchema = createInsertSchema(dishes)
  .omit({
    id: true,
    availablePortions: true,
    isActive: true,
  })
  .extend({
    chefEmail: z.string().email("Please enter a valid email address"),
    sellerId: z.string().min(1, "Seller ID is required"),
    totalPortions: z.number().min(1).max(5).default(5),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  });

export const insertReservationSchema = createInsertSchema(reservations).omit({
  id: true,
  status: true,
});

export type InsertDish = z.infer<typeof insertDishSchema>;
export type Dish = typeof dishes.$inferSelect;
export type InsertReservation = z.infer<typeof insertReservationSchema>;
export type Reservation = typeof reservations.$inferSelect;
