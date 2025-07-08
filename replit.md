# Replit.md - Food Marketplace Application

## Overview

This is a full-stack food marketplace application built with React, Express.js, and PostgreSQL. The application allows users to browse dishes created by chefs, make reservations, and manage dish listings. It features a modern UI built with shadcn/ui components and uses Drizzle ORM for database operations.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon serverless PostgreSQL
- **Storage**: DatabaseStorage class implementing IStorage interface
- **API Design**: RESTful API with JSON responses
- **Session Management**: Express sessions with PostgreSQL store

### Database Schema
- **dishes**: Stores dish information including name, description, price, portions, chef details, seller ID, email, and location coordinates
- **reservations**: Stores reservation details linking buyers to dishes
- **Primary Keys**: Auto-incrementing serial IDs
- **Relationships**: Foreign key from reservations to dishes
- **Validation**: Unique constraints on both seller ID and chef email to prevent duplicate sellers
- **Geolocation**: Latitude and longitude fields for proximity-based search and distance calculations

## Key Components

### Frontend Components
- **Marketplace Page**: Main interface for browsing dishes and making reservations with geolocation features
- **UI Components**: Comprehensive set of shadcn/ui components (buttons, cards, forms, dialogs, etc.)
- **Form Management**: Integrated form handling with validation and location capture
- **Toast Notifications**: User feedback system
- **Geolocation Services**: Distance calculation, location detection, and proximity-based sorting

### Backend Components
- **Route Handlers**: API endpoints for dishes and reservations
- **Storage Layer**: Abstract storage interface with in-memory implementation
- **Database Integration**: Drizzle ORM configuration for PostgreSQL
- **Error Handling**: Centralized error handling middleware

### Shared Components
- **Schema Definitions**: Shared TypeScript types and Zod schemas
- **Database Models**: Drizzle table definitions for dishes and reservations

## Data Flow

1. **Client Requests**: Frontend makes API calls using TanStack Query
2. **API Processing**: Express routes handle requests and validate data
3. **Database Operations**: Storage layer abstracts database interactions
4. **Response Handling**: JSON responses with proper error handling
5. **UI Updates**: React Query manages cache invalidation and UI updates

## External Dependencies

### Core Dependencies
- **Database**: @neondatabase/serverless for PostgreSQL connection
- **ORM**: drizzle-orm and drizzle-kit for database operations
- **UI Framework**: Multiple @radix-ui packages for accessible components
- **State Management**: @tanstack/react-query for server state
- **Forms**: @hookform/resolvers and react-hook-form
- **Validation**: zod and drizzle-zod for schema validation

### Development Tools
- **Build**: Vite with React plugin
- **TypeScript**: Full TypeScript support across the stack
- **Replit Integration**: Cartographer and runtime error overlay plugins

## Deployment Strategy

### Development
- **Command**: `npm run dev` - Starts development server with hot reload
- **Database**: `npm run db:push` - Pushes schema changes to database
- **Type Checking**: `npm run check` - Runs TypeScript type checking

### Production
- **Build**: `npm run build` - Creates optimized production build
- **Start**: `npm run start` - Runs production server
- **Database**: Uses DATABASE_URL environment variable for connection

### Environment Configuration
- **Database**: Requires DATABASE_URL environment variable
- **Build Output**: Frontend builds to `dist/public`, backend to `dist`
- **Static Files**: Vite handles static file serving in development

## Changelog

```
Changelog:
- July 07, 2025. Initial setup of food marketplace with tabs
- July 07, 2025. Added one-dish-per-seller restriction and 2-second toast timing
- July 07, 2025. Added seller ID and email fields with email-based duplicate prevention
- July 07, 2025. Migrated from in-memory storage to PostgreSQL database
- July 07, 2025. Implemented geolocation features with distance calculation, location capture, and proximity-based sorting
- July 08, 2025. Enhanced location detection to show precise community and city/county information instead of hardcoded "Downtown Area" text
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```