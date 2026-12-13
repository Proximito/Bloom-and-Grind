// Server-side validation schemas (A10). Every API input goes through one of these.
import { z } from "zod";

export const PAGE_SIZE = 24; // A1: at most 24 products per page

export const BREW_METHODS = ["pour-over", "immersion", "cold-brew", "espresso", "moka"] as const;

export const catalogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(60)
    .optional()
    .catch(undefined),
  // B1: filters. Prices are in lei in the URL and converted to bani in the query.
  minPrice: z.coerce.number().int().min(0).max(100000).optional().catch(undefined),
  maxPrice: z.coerce.number().int().min(0).max(100000).optional().catch(undefined),
  brew: z.enum(BREW_METHODS).optional().catch(undefined),
  inStock: z.literal("1").optional().catch(undefined),
  sort: z.enum(["newest", "price-asc", "price-desc"]).catch("newest"),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  password: z
    .string()
    .min(8, "Password must have at least 8 characters")
    .max(72, "Password must have at most 72 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72),
});

// A3: cart. quantity 0 removes the line.
export const cartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(0).max(20),
});

// A4: delivery addresses.
export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(80),
  street: z.string().trim().min(3, "Enter the street and number").max(120),
  city: z.string().trim().min(2, "Enter the city").max(60),
  postalCode: z.string().trim().min(3, "Enter the postal code").max(12),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{6,20}$/, "Enter a valid phone number"),
});

// A5: checkout.
export const checkoutSchema = z.object({
  addressId: z.coerce.number().int().positive(),
  deliveryMethodId: z.coerce.number().int().positive(),
});

// B3: reviews.
export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Write at least 3 characters").max(1000),
});

// A9, A7: product fields, used when creating and editing a product.
export const productFieldsSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(120),
  description: z.string().trim().min(5, "Write a short description").max(2000),
  priceBani: z.coerce.number().int().min(0).max(10000000),
  stock: z.coerce.number().int().min(0).max(100000),
  categoryId: z.coerce.number().int().positive(),
  origin: z.string().trim().max(60).optional().catch(undefined),
  process: z.string().trim().max(60).optional().catch(undefined),
  roastLevel: z.enum(["LIGHT", "MEDIUM", "DARK"]).optional().catch(undefined),
  brewMethods: z.array(z.enum(BREW_METHODS)).max(5).catch([]),
});

export const productCreateSchema = productFieldsSchema.extend({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,100}$/, "Use lowercase letters, numbers and dashes for the address"),
});

// A9: categories.
export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(60),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/, "Use lowercase letters, numbers and dashes"),
});

// B3: an admin hides or shows a review.
export const reviewModerationSchema = z.object({
  hidden: z.boolean(),
});

// A9: order list filter.
export const ORDER_STATUSES = ["NEW", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

// A9: admin order status change.
export const orderStatusSchema = z.object({
  status: z.enum(["PAID", "SHIPPED", "DELIVERED", "CANCELLED"]),
});
