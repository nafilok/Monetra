import React from 'react';
import {
  BookOpen,
  Car,
  Coffee,
  Compass,
  Dumbbell,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Music,
  Package,
  PawPrint,
  Plane,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  TrainFront,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  Coffee,
  Sparkles,
  Shirt,
  Compass,
  Film,
  TrainFront,
  Zap,
  Gift,
  Package,
  ShoppingBag,
  Heart,
  BookOpen,
  Gamepad2,
  Home,
  Car,
  Plane,
  Smartphone,
  Music,
  Dumbbell,
  GraduationCap,
  PawPrint,
  Stethoscope,
  Wallet,
};

interface CategoryIconProps {
  name: string;
  className?: string;
  color?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, className = 'w-4 h-4', color }) => {
  const Icon = ICON_MAP[name] ?? Package;
  return <Icon className={className} style={color ? { color } : undefined} />;
};
