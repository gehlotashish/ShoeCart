export function searchProducts(products, query) {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
  );
}

export function filterProducts(products, filters) {
  let result = [...products];

  if (filters.category) {
    result = result.filter(
      (p) => p.category.toLowerCase() === filters.category.toLowerCase()
    );
  }

  if (filters.brand?.length) {
    result = result.filter((p) => filters.brand.includes(p.brand));
  }

  if (filters.minPrice != null && filters.minPrice !== '') {
    result = result.filter((p) => p.price >= Number(filters.minPrice));
  }

  if (filters.maxPrice != null && filters.maxPrice !== '') {
    result = result.filter((p) => p.price <= Number(filters.maxPrice));
  }

  if (filters.minRating) {
    result = result.filter((p) => p.rating >= Number(filters.minRating));
  }

  if (filters.size) {
    result = result.filter((p) => p.sizes.includes(Number(filters.size)));
  }

  if (filters.color) {
    result = result.filter((p) =>
      p.colors.some((c) => c.toLowerCase() === filters.color.toLowerCase())
    );
  }

  return result;
}

export function sortProducts(products, sortBy) {
  const list = [...products];
  switch (sortBy) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'rating':
      return list.sort((a, b) => b.rating - a.rating);
    case 'newest':
      return list.sort((a, b) => Number(b.newArrival) - Number(a.newArrival));
    case 'popular':
    default:
      return list.sort((a, b) => b.reviews - a.reviews);
  }
}
