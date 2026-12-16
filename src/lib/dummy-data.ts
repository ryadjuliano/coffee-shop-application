// Data dummy untuk halaman produk & kategori, sebelum terhubung ke database.

export type Category = "Kopi" | "Non-Kopi" | "Makanan";

export type Product = {
  id: string;
  name: string;
  category: Category;
  price: number;
  active: boolean;
};

export const CATEGORIES: Category[] = ["Kopi", "Non-Kopi", "Makanan"];

export const DUMMY_PRODUCTS: Product[] = [
  { id: "p1", name: "Espresso", category: "Kopi", price: 18000, active: true },
  { id: "p2", name: "Americano", category: "Kopi", price: 22000, active: true },
  { id: "p3", name: "Cafe Latte", category: "Kopi", price: 28000, active: true },
  { id: "p4", name: "Cappuccino", category: "Kopi", price: 28000, active: true },
  { id: "p5", name: "Kopi Susu Gula Aren", category: "Kopi", price: 25000, active: true },
  { id: "p6", name: "Matcha Latte", category: "Non-Kopi", price: 30000, active: true },
  { id: "p7", name: "Coklat Panas", category: "Non-Kopi", price: 26000, active: true },
  { id: "p8", name: "Croissant", category: "Makanan", price: 22000, active: true },
  { id: "p9", name: "Roti Bakar", category: "Makanan", price: 20000, active: false },
];
