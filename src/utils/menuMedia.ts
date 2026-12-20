import fnbBannerAmbient from '../assets/images/fnb_banner_ambient_1797733051069.jpg';
import menuDimsumMentai from '../assets/images/menu_dimsum_mentai_1797733050464.jpg';
import menuGyozaCrispy from '../assets/images/menu_gyoza_crispy_1797733050355.jpg';
import menuIcedCoffee from '../assets/images/menu_iced_coffee_1797733052961.jpg';
import menuMatchaLatte from '../assets/images/menu_matcha_latte_1797733051966.jpg';
import menuRiceBowl from '../assets/images/menu_rice_bowl_1797733052700.jpg';

export const FNB_HERO_BACKDROP = fnbBannerAmbient;

export function getMenuImage(name: string, category?: string): string {
  const key = `${name} ${category || ''}`.toLowerCase();
  if (key.includes('matcha') || key.includes('teh') || key.includes('tea') || key.includes('green')) {
    return menuMatchaLatte;
  }
  if (key.includes('kopi') || key.includes('coffee') || key.includes('latte') || key.includes('aren') || key.includes('minum') || key.includes('es ') || key.includes('drink')) {
    return menuIcedCoffee;
  }
  if (key.includes('gyoza') || key.includes('goreng') || key.includes('crispy') || key.includes('wonton') || key.includes('pangsit') || key.includes('snack')) {
    return menuGyozaCrispy;
  }
  if (key.includes('rice') || key.includes('nasi') || key.includes('bowl') || key.includes('paket') || key.includes('kenyang') || key.includes('salmon') || key.includes('box')) {
    return menuRiceBowl;
  }
  return menuDimsumMentai;
}
