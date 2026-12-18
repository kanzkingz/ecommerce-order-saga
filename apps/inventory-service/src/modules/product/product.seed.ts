import type { CreateProductPayload } from '@shop/shared'

export const seedProducts = (): CreateProductPayload[] => [
  { name: 'Mechanical Keyboard', image: '⌨️', price: 2490, stock: 25, description: 'Hot-swappable 75% board with tactile switches.' },
  { name: 'Wireless Mouse', image: '🖱️', price: 890, stock: 40, description: 'Silent clicks, 70-day battery.' },
  { name: 'Noise-cancelling Headphones', image: '🎧', price: 5990, stock: 12, description: 'Over-ear, 30 h battery, USB-C.' },
  { name: '27" 4K Monitor', image: '🖥️', price: 11900, stock: 8, description: 'IPS panel, 99% sRGB, USB-C 90 W.' },
  { name: 'Laptop Stand', image: '💻', price: 1290, stock: 30, description: 'Aluminium, six height settings.' },
  { name: 'Coffee Mug', image: '☕', price: 290, stock: 100, description: 'Keeps coffee warm through long builds.' },
  { name: 'Desk Plant', image: '🪴', price: 450, stock: 15, description: 'Low-maintenance and hard to kill.' },
  { name: 'Limited Hoodie', image: '🧥', price: 1590, stock: 3, description: 'Only a few left: a good one to test sold out.' },
]
