import { z } from 'zod';

export const phoneSignInSchema = z.object({
  countryCode: z.string().min(2),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
});

export const emailSignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  acceptTerms: z.boolean().refine((v) => v, 'Please accept the Terms and Privacy Policy'),
});

export const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileSetupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number')
    .optional()
    .or(z.literal('')),
});

export const foodListingSchema = z.object({
  title: z.string().trim().min(4, 'Add a descriptive meal title').max(80),
  cuisine: z.string().trim().min(2, 'Specify cuisine'),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snacks', 'tiffin']),
  description: z.string().trim().min(15, 'Describe ingredients, taste, and freshness').max(500),
  priceInRupees: z.coerce.number().min(20, 'Minimum price is ₹20').max(10000),
  portionSize: z.string().trim().min(2, 'Specify portion size (e.g. 1 full thali)'),
  availableServings: z.coerce.number().int().min(1).max(100),
  prepTimeMinutes: z.coerce.number().int().min(5).max(240),
  availableFrom: z.string().min(1),
  availableUntil: z.string().min(1),
  dietary: z.array(z.enum(['veg', 'vegan', 'jain', 'eggetarian', 'non_veg'])).min(1, 'Select at least one dietary tag'),
  allergens: z.string().optional(),
  fulfillmentOptions: z.array(z.enum(['pickup', 'local_delivery'])).min(1, 'Select pickup or local delivery'),
  areaLabel: z.string().trim().min(2, 'Specify approximate neighbourhood'),
  privateAddress: z.string().trim().min(5, 'Exact address stays hidden until unlocked'),
  declarationsAccepted: z.boolean().refine((v) => v, 'Accept hygiene and accuracy declaration'),
});

export const rideListingSchema = z.object({
  title: z.string().trim().min(4, 'Add route headline').max(80),
  originLabel: z.string().trim().min(2, 'Enter starting area'),
  destinationLabel: z.string().trim().min(2, 'Enter destination'),
  routeStops: z.string().optional(),
  departureDate: z.string().min(1, 'Choose travel date'),
  departureTime: z.string().min(1, 'Choose departure time'),
  estimatedDurationMinutes: z.coerce.number().int().min(10).max(1440),
  availableSeats: z.coerce.number().int().min(1).max(7),
  priceInRupees: z.coerce.number().min(20, 'Minimum contribution ₹20').max(15000),
  vehicleMakeModel: z.string().trim().min(2, 'Vehicle model required'),
  vehicleType: z.enum(['hatchback', 'sedan', 'suv', 'two_wheeler', 'mpv']),
  vehicleColor: z.string().trim().min(2),
  plateLastFour: z.string().trim().regex(/^\d{4}$/, 'Last 4 digits of plate'),
  pickupPoints: z.string().trim().min(3, 'List pickup points'),
  dropoffPoints: z.string().trim().min(3, 'List drop-off points'),
  luggagePolicy: z.enum(['small_bag', 'medium_suitcase', 'no_luggage']),
  description: z.string().trim().min(10, 'Add helpful ride details').max(400),
  safetyDeclared: z.boolean().refine((v) => v, 'Accept ride-sharing safety declaration'),
});

export const stayListingSchema = z.object({
  title: z.string().trim().min(5, 'Add property headline').max(90),
  propertyType: z.enum([
    'private_room',
    'entire_home',
    'homestay',
    'hotel',
    'hostel',
    'guest_house',
    'shared_room',
    'studio',
    '1bhk',
    '2bhk',
    'pg',
  ]),
  billingPeriod: z.enum(['night', 'month']),
  priceInRupees: z.coerce.number().min(200, 'Minimum ₹200').max(200000),
  depositInRupees: z.coerce.number().min(0).max(500000),
  furnishing: z.enum(['furnished', 'semi_furnished', 'unfurnished']),
  bedrooms: z.coerce.number().int().min(1).max(10),
  bathrooms: z.coerce.number().int().min(1).max(10),
  availableFrom: z.string().min(1),
  minStayLabel: z.string().trim().min(2),
  amenities: z.array(z.string()).min(1, 'Select at least one amenity'),
  preferredTenants: z.enum(['anyone', 'students', 'working_professionals', 'families']),
  houseRules: z.string().optional(),
  areaLabel: z.string().trim().min(2, 'Public neighbourhood required'),
  privateAddress: z.string().trim().min(5, 'Exact address stays hidden until unlocked'),
  description: z.string().trim().min(15, 'Describe the space and neighbourhood').max(600),
  ownershipDeclared: z.boolean().refine((v) => v, 'Confirm ownership or authorisation'),
});

export const reportSchema = z.object({
  reason: z.string().min(2, 'Select a reason'),
  details: z.string().trim().min(10, 'Provide brief details (at least 10 characters)').max(500),
});

export const supportRequestSchema = z.object({
  subject: z.string().trim().min(4, 'Subject is required').max(100),
  category: z.enum(['payment', 'safety', 'verification', 'technical', 'account']),
  message: z.string().trim().min(10, 'Describe how we can help').max(800),
});
