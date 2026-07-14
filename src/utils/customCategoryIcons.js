import {
  FiHome, FiShoppingCart, FiTruck, FiHeart, FiBook, FiFilm, FiWifi, FiGift,
  FiCoffee, FiDollarSign, FiTrendingUp, FiBriefcase, FiAward, FiPercent,
  FiPackage, FiZap, FiDroplet, FiSmartphone, FiShield, FiStar, FiScissors,
  FiCreditCard, FiUsers, FiTool, FiMapPin, FiSend, FiPlusCircle, FiActivity,
  FiMusic, FiCamera, FiHeadphones, FiCloud, FiSun, FiMoon, FiAnchor, FiAirplay,
  FiKey, FiLock, FiTarget, FiCompass, FiFeather, FiCpu, FiHardDrive,
} from 'react-icons/fi';
import { LuCannabis, LuBeer, LuCigarette } from 'react-icons/lu';

export const iconMap = {
  FiHome, FiShoppingCart, FiTruck, FiHeart, FiBook, FiFilm, FiWifi, FiGift,
  FiCoffee, FiDollarSign, FiTrendingUp, FiBriefcase, FiAward, FiPercent,
  FiPackage, FiZap, FiDroplet, FiSmartphone, FiShield, FiStar, FiScissors,
  FiCreditCard, FiUsers, FiTool, FiMapPin, FiSend, FiPlusCircle, FiActivity,
  FiMusic, FiCamera, FiHeadphones, FiCloud, FiSun, FiMoon, FiAnchor, FiAirplay,
  FiKey, FiLock, FiTarget, FiCompass, FiFeather, FiCpu, FiHardDrive,
  LuCannabis, LuBeer, LuCigarette,
};

export const iconKeys = Object.keys(iconMap);

export const colorPalette = [
  '#ff6b6b', '#ffa726', '#ffd740', '#aed581', '#66bb6a', '#26c6da',
  '#42a5f5', '#7e57c2', '#ab47bc', '#ec407a', '#8d6e63', '#90a4ae',
  '#00ff88', '#00f0ff', '#a855f7', '#fdd835', '#4fc3f7', '#f06292',
  '#81c784', '#ffb74d', '#ce93d8', '#80cbc4', '#b39ddb', '#ffe082',
];

export const getIconComponent = (key) => iconMap[key] || FiStar;
