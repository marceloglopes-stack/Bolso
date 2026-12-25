import {
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Croissant,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  type LucideIcon,
  PawPrint,
  Pill,
  Plane,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import type { CategoryIconKey } from '../types/bolso';

const CATEGORY_ICON_MAP: Record<CategoryIconKey, LucideIcon> = {
  home: Home,
  restaurant: Utensils,
  directions_car: Car,
  fitness_center: Dumbbell,
  movie: Film,
  payments: Banknote,
  pets: PawPrint,
  school: GraduationCap,
  flight: Plane,
  local_cafe: Coffee,
  favorite: Heart,
  work: Briefcase,
  redeem: Gift,
  shopping_bag: ShoppingBag,
  shopping_basket: ShoppingBasket,
  bakery_dining: Croissant,
  lunch_dining: UtensilsCrossed,
  bolt: Zap,
  local_pharmacy: Pill,
  category: LayoutGrid,
};

interface CategoryIconProps {
  name: CategoryIconKey;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: CategoryIconProps) {
  const Icon = CATEGORY_ICON_MAP[name] ?? LayoutGrid;
  return <Icon className={className} aria-hidden="true" />;
}

export const PICKABLE_CATEGORY_ICONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'pets', label: 'Pets' },
  { key: 'school', label: 'Educação' },
  { key: 'fitness_center', label: 'Academia' },
  { key: 'flight', label: 'Viagens' },
  { key: 'local_cafe', label: 'Café' },
  { key: 'home', label: 'Casa' },
  { key: 'directions_car', label: 'Carro' },
  { key: 'favorite', label: 'Saúde' },
  { key: 'work', label: 'Trabalho' },
  { key: 'redeem', label: 'Presentes' },
];
