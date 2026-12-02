import { getAllCategories } from "./categories";

/** Drawer destinations come from the same catalog as the category pages. */
export function getNavigationCategories() {
  const categories = getAllCategories();
  return {
    translated: categories.filter((category) => category.group === "luganda"),
    vjs: categories.filter((category) => category.group === "vj"),
    genres: categories.filter((category) => category.group === "translated-genre"),
    nonTranslated: categories.filter((category) => category.slug === "non-translated-movies"),
  };
}