import {
  AlertTriangle,
  ArrowUpDown,
  Ban,
  BatteryCharging,
  Briefcase,
  CalendarCheck,
  Car,
  CheckCircle2,
  ChefHat,
  Cigarette,
  CigaretteOff,
  Clock,
  CookingPot,
  Droplets,
  Drumstick,
  Egg,
  Flame,
  Fuel,
  GlassWater,
  Home,
  IdCard,
  Info,
  Leaf,
  Luggage,
  MapPin,
  Milk,
  Music,
  Nut,
  PawPrint,
  Refrigerator,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Sun,
  Truck,
  Tv,
  UserCheck,
  Users,
  Utensils,
  Wallet,
  WashingMachine,
  Wheat,
  Wifi,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { FoodListing, RideListing, StayListing, SupportedLanguage } from '@/types/domain';
import type { FeatureEntry, RuleEntry } from '@/components/shared/ServiceFeatureBlocks';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';

export function buildFoodDetailSections(food: FoodListing) {
  const isVeg =
    food.dietary.includes('veg') ||
    food.dietary.includes('vegan') ||
    food.dietary.includes('jain');

  const fulfillmentLabel =
    food.fulfillmentOptions.includes('pickup') && food.fulfillmentOptions.includes('local_delivery')
      ? 'Pickup & delivery'
      : food.fulfillmentOptions.includes('local_delivery')
        ? 'Local delivery'
        : 'Pickup only';

  const details: FeatureEntry[] = [
    {
      id: 'dietary',
      label: isVeg ? 'Vegetarian' : 'Non-Vegetarian',
      icon: isVeg ? Leaf : Drumstick,
      tone: isVeg ? 'positive' : 'neutral',
    },
    ...(food.isHomemade !== false
      ? [{ id: 'homemade', label: 'Homemade', icon: Home }]
      : []),
    ...(food.isFreshlyCooked !== false
      ? [{ id: 'fresh', label: 'Freshly cooked', icon: Flame }]
      : []),
    {
      id: 'cuisine',
      label: food.cuisine,
      icon: ChefHat,
    },
    {
      id: 'serving',
      label: food.portionSize,
      icon: Utensils,
    },
    ...(food.fulfillmentOptions.includes('pickup')
      ? [{ id: 'takeaway', label: 'Takeaway', icon: ShoppingBag }]
      : []),
    ...(food.fulfillmentOptions.includes('local_delivery')
      ? [{ id: 'delivery', label: 'Delivery', icon: Truck }]
      : []),
  ];

  const allergens: RuleEntry[] =
    food.allergens.length > 0
      ? food.allergens.map((raw, idx) => {
          const lower = raw.toLowerCase();
          let icon: LucideIcon = AlertTriangle;
          if (lower.includes('peanut') || lower.includes('nut')) icon = Nut;
          else if (lower.includes('dairy') || lower.includes('milk') || lower.includes('ghee'))
            icon = Milk;
          else if (lower.includes('gluten') || lower.includes('wheat')) icon = Wheat;
          else if (lower.includes('egg')) icon = Egg;
          return {
            id: `allergen-${idx}`,
            label: raw,
            icon,
            tone: 'caution',
          };
        })
      : [
          {
            id: 'allergens-undeclared',
            label: 'Allergen details not provided by the cook',
            icon: Info,
            tone: 'neutral',
          },
        ];

  return { details, allergens, fulfillmentLabel };
}

export function buildRideDetailSections(ride: RideListing) {
  const luggageLabel =
    ride.luggagePolicy === 'medium_suitcase'
      ? 'Luggage space'
      : ride.luggagePolicy === 'small_bag'
        ? 'Small cabin bag'
        : 'No luggage';

  const vehicleTypeLabel: Record<RideListing['vehicle']['vehicleType'], string> = {
    sedan: 'Sedan',
    hatchback: 'Hatchback',
    suv: 'SUV',
    mpv: 'MPV',
    two_wheeler: 'Two-wheeler',
  };

  const fuelLabelMap: Record<NonNullable<RideListing['vehicle']['fuelType']>, string> = {
    petrol: 'Petrol',
    diesel: 'Diesel',
    cng: 'CNG',
    electric: 'Electric',
    hybrid: 'Hybrid',
  };

  const features: FeatureEntry[] = [
    {
      id: 'ac',
      label: ride.vehicle.acAvailable ? 'AC available' : 'Non-AC',
      icon: ride.vehicle.acAvailable ? Snowflake : Wind,
    },
    {
      id: 'luggage',
      label: luggageLabel,
      icon: Luggage,
    },
    ...(ride.vehicle.chargingPort
      ? [{ id: 'charging', label: 'Charging port', icon: BatteryCharging }]
      : []),
    ...(ride.vehicle.musicSystem
      ? [{ id: 'music', label: 'Music system', icon: Music }]
      : []),
    ...(ride.vehicle.fuelType
      ? [{ id: 'fuel', label: fuelLabelMap[ride.vehicle.fuelType], icon: Fuel }]
      : []),
  ];

  const preferences: RuleEntry[] = [];
  if (ride.smokingAllowed === true) {
    preferences.push({ id: 'smoke-ok', label: 'Smoking allowed', icon: Cigarette });
  } else if (ride.smokingAllowed === false) {
    preferences.push({
      id: 'no-smoke',
      label: 'No smoking',
      icon: CigaretteOff,
    });
  }

  if (ride.petsAllowed === true) {
    preferences.push({ id: 'pets-ok', label: 'Pets allowed', icon: PawPrint });
  } else if (ride.petsAllowed === false) {
    preferences.push({ id: 'no-pets', label: 'No pets allowed', icon: Ban });
  }

  if (ride.luggagePolicy !== 'no_luggage') {
    preferences.push({
      id: 'luggage-rule',
      label: 'Luggage allowed',
      icon: Luggage,
    });
  }

  if (ride.flexiblePickup) {
    preferences.push({
      id: 'flex-pickup',
      label: 'Flexible pickup',
      icon: MapPin,
    });
  }

  if (ride.womenOnlyPreferred) {
    preferences.push({
      id: 'women-pref',
      label: 'Women passengers preferred',
      icon: ShieldCheck,
    });
  }

  return {
    vehicleTypeName: vehicleTypeLabel[ride.vehicle.vehicleType],
    features,
    preferences,
  };
}

function mapAmenityIcon(amenity: string): LucideIcon {
  const lower = amenity.toLowerCase();
  if (lower.includes('wi-fi') || lower.includes('wifi')) return Wifi;
  if (lower === 'ac' || lower.includes('air con')) return Snowflake;
  if (lower.includes('tv')) return Tv;
  if (lower.includes('kitchen') || lower.includes('tiffin')) return CookingPot;
  if (lower.includes('fridge') || lower.includes('refrigerator')) return Refrigerator;
  if (lower.includes('washing')) return WashingMachine;
  if (lower.includes('balcony') || lower.includes('terrace')) return Sun;
  if (lower.includes('parking')) return Car;
  if (lower.includes('power') || lower.includes('backup')) return Zap;
  if (lower.includes('hot water') || lower.includes('geyser') || lower.includes('bath')) return Droplets;
  if (lower.includes('lift') || lower.includes('elevator')) return ArrowUpDown;
  if (lower.includes('ro') || lower.includes('water')) return GlassWater;
  return CheckCircle2;
}

export function buildStayDetailSections(stay: StayListing, language: SupportedLanguage) {
  const propertyDetails: Array<{
    label: string;
    value: string;
    icon: LucideIcon;
    tone?: 'neutral' | 'positive';
  }> = [
    {
      label: 'Move-in date',
      value: formatDateTime(stay.availableFrom, 'dd MMM yyyy', language),
      icon: CalendarCheck,
      tone: 'positive',
    },
    {
      label: 'Security deposit',
      value:
        stay.depositMinor > 0
          ? formatCurrencyMinor(stay.depositMinor, 'INR', language)
          : 'No deposit',
      icon: Wallet,
    },
    {
      label: 'Minimum stay',
      value: stay.minStayLabel,
      icon: Clock,
    },
  ];

  const amenities: FeatureEntry[] = stay.amenities.map((name, idx) => ({
    id: `amenity-${idx}`,
    label: name,
    icon: mapAmenityIcon(name),
  }));

  const rules: RuleEntry[] = [];

  if (stay.preferredTenants === 'families') {
    rules.push({ id: 'pref-families', label: 'Families preferred', icon: Users });
  } else if (stay.preferredTenants === 'working_professionals') {
    rules.push({
      id: 'pref-work',
      label: 'Working professionals preferred',
      icon: Briefcase,
    });
  } else if (stay.preferredTenants === 'students') {
    rules.push({ id: 'pref-students', label: 'Students preferred', icon: Users });
  }

  if (stay.petsAllowed === true) {
    rules.push({ id: 'stay-pets-ok', label: 'Pets allowed', icon: PawPrint });
  } else if (stay.petsAllowed === false) {
    rules.push({ id: 'stay-no-pets', label: 'No pets allowed', icon: Ban });
  }

  if (stay.smokingAllowed === true) {
    rules.push({ id: 'stay-smoke-ok', label: 'Smoking allowed', icon: Cigarette });
  } else if (stay.smokingAllowed === false) {
    rules.push({ id: 'stay-no-smoke', label: 'No smoking indoors', icon: CigaretteOff });
  }

  if (stay.guestsAllowed === true) {
    rules.push({ id: 'stay-guests-ok', label: 'Guests allowed', icon: UserCheck });
  } else if (stay.guestsAllowed === false) {
    rules.push({ id: 'stay-no-guests', label: 'Overnight guests not allowed', icon: Ban });
  }

  stay.houseRules.forEach((rule, idx) => {
    const lower = rule.toLowerCase();
    if (
      (lower.includes('no smoking') && stay.smokingAllowed === false) ||
      (lower.includes('no pet') && stay.petsAllowed === false)
    ) {
      return;
    }

    let icon: LucideIcon = Info;
    if (lower.includes('id')) {
      icon = IdCard;
    } else if (lower.includes('gate') || lower.includes('quiet') || lower.includes('hour')) {
      icon = Clock;
    } else if (lower.includes('smok')) {
      icon = CigaretteOff;
    } else if (lower.includes('pet')) {
      icon = PawPrint;
    } else if (lower.includes('family') || lower.includes('families') || lower.includes('tenant')) {
      icon = Users;
    } else if (lower.includes('no ') || lower.includes('not allowed')) {
      icon = Ban;
    }

    rules.push({
      id: `house-rule-${idx}`,
      label: rule,
      icon,
      tone: 'neutral',
    });
  });

  return { propertyDetails, amenities, rules };
}
