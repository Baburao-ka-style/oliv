// Transcribed from Oliv's printed menu (the Zomato listing and Google profile match).
// To update a price, change the number here. Nothing else needs editing.
const list = (text) =>
  text
    .trim()
    .split('\n')
    .map((line) => {
      const i = line.lastIndexOf(' ');
      return { name: line.slice(0, i).trim(), price: Number(line.slice(i + 1)) };
    });

export const MENU = [
  { id: 'pizza', name: 'Pizza', group: 'Food', items: list(`
Cheese Pizza 139
Corn Pizza 149
Margherita Pizza 149
Veg Cheese Pizza 179
Tandoori Paneer Pizza 199
Double Paneer Pizza 199
Pesto Pizza 249
Farm Fresh Pizza 249
Paneer Tikka Pizza 299
Paneer Makhani Pizza 299
China Town Pizza 349
Cheese Burst 349`) },
  { id: 'pasta', name: 'Pasta', group: 'Food', items: list(`
White Sauce Pasta 149
Red Sauce Pasta 149
Pink Sauce Pasta 169
Executive Pasta 199
Spaghetti Pasta 249
Peri Peri Pasta 249
Pesto Pasta 269
Veg Loaded Pasta 289`) },
  { id: 'burgers', name: 'Burgers', group: 'Food', items: list(`
Veg Cheese Burger 99
Aloo Tikki Burger 119
Paneer Tikki Burger 129
Corn Cheese Tikki Burger 129
Oliv Special Burger 149`) },
  { id: 'sandwich', name: 'Sandwich', group: 'Food', items: list(`
Cold Sandwich 79
Veg Sandwich 99
Veg Cheese Grilled 99
Cheese Grilled 99
Chocolate Sandwich 99
Veg Grilled 129
Tandoori Paneer Grilled 129
Bombay Masala 149
Paneer Peri Peri 149
Cheese Chilly 149
Club Sandwich 169`) },
  { id: 'fries', name: 'Fries', group: 'Food', items: list(`
French Fries 89
Peri Peri Fries 99
Cheese Fries 109
Tandoor Cheese Fries 129
Bombay Special Fries 149
Loaded Fries 179`) },
  { id: 'nachos', name: 'Nachos', group: 'Food', items: list(`
Veg Cheese Nachos 99
Pizza Nachos 139
Mexican Nachos 149
White Sauce Nachos 149
Italian Nachos 179`) },
  { id: 'maggie', name: 'Maggie', group: 'Food', items: list(`
Plain Maggie 59
Butter Maggie 69
Vegetable Maggie 79
Peri Peri Maggie 89
Schezwan Maggie 89
Cheese Garlic Chilly Maggie 99
Tandoori Maggie 99`) },
  { id: 'toast', name: 'Toast', group: 'Food', items: list(`
Butter Toast 69
Bun Maska Toast 69
Onion Garlic Bread 89
Cheese Garlic Bread 119
Cheese Chilly Toast 119
Schezwan Paneer Toast 149`) },
  { id: 'snacks', name: 'Snacks', group: 'Food', items: list(`
Bun Maska 39
Bun Jam 59
Bun Chocolate 69
Bun Cheese 69
Cheese Corn Ball 179
Spring Roll 199
Cheese Corn Rocket 229
Cheese Chilly Cigar 249`) },
  { id: 'starters', name: 'Starters', group: 'Food', items: list(`
Chinese Bhel 129
Soyabean Chilli 159
Manchurian Dry 169
Aloo Chilli 169
Honey Chilli Potato 179
Mushroom Chilli 179
Babycorn Chilli 189
Veg Crispy 199
Veg Shanghai 199
Paneer Crispy 199
Paneer Chilli 219
Paneer 65 229`) },
  { id: 'noodles', name: 'Noodles', group: 'Food', items: list(`
Hakka Noodles 149
Schezwan Noodles 169
Burnt Garlic Noodles 179
Manchurian Noodles 179
Singapore Noodles 199
Hongkong Noodles 199`) },
  { id: 'rice', name: 'Rice', group: 'Food', items: list(`
Fried Rice 149
Schezwan Rice 159
Triple Schezwan Fried Rice 179
Burnt Garlic Fried Rice 179
Manchurian Fried Rice 179
Hongkong Fried Rice 179
Singapore Fried Rice 189`) },
  { id: 'soups', name: 'Soups', group: 'Food', items: list(`
Veg Clear Soup 99
Tomato Soup 99
Sweet Corn Soup 109
Veg Manchow Soup 119
Hot & Sour Soup 169
Lemon Coriander Soup 179`) },
  { id: 'sizzlers', name: 'Sizzlers', group: 'Food', items: list(`
Veg Cutlet Sizzler 299
Paneer Sizzler 349
Chinese Sizzler 399`) },
  { id: 'brownie', name: 'Brownie', group: 'Food', items: list(`
Chocolate Brownie 89
Chocolate Brownie with Ice Cream 129
Sizzling Brownie 179`) },
  { id: 'cold-coffee', name: 'Cold Coffee', group: 'Drinks', items: list(`
Cold Coffee 79
Cold Coffee Frappe 79
Strong Coffee 89
Americano 99
Cold Coffee with Ice Cream 99
Cold Coffee with Crush 99
Chocolate Cold Coffee 109
Choco Chips with Ice Cream 129
Ice Latte 149`) },
  { id: 'hot', name: 'Hot Beverages', group: 'Drinks', items: list(`
Tea 25
Black Tea 30
Lemon Tea 39
Masala Chai 40
Black Coffee 40
Green Tea 40
Hot Coffee 59
Honey Ginger Lemon 59`) },
  { id: 'ice-tea', name: 'Ice Tea', group: 'Drinks', items: list(`
Mango Ice Tea 79
Lemon Ice Tea 89
Peach Ice Tea 89
Watermelon Ice Tea 89
Orange Ice Tea 89
Strawberry Ice Tea 99
Blueberry Ice Tea 99`) },
  { id: 'milkshakes', name: 'Milkshakes', group: 'Drinks', items: list(`
Mango 119
Pineapple 129
Chocolate 139
Strawberry 139
Butterscotch 139
Pina Colada 139
KitKat 149
Oreo 149
Brownie Shake 179`) },
  { id: 'mocktails', name: 'Mocktails', group: 'Drinks', items: list(`
Fresh Lime Water 59
Mint Mojito 89
Green Apple 89
Watermelon 89
Fresh Lime Mojito 89
Guava 89
Red Orange 99
Blue Lagoon 99
Mango Mania 99`) },
];

export const MENU_COUNT = MENU.reduce((n, c) => n + c.items.length, 0);

// Liquid colours for the mocktail bar, in menu order.
export const MOCKTAIL_COLOURS = [
  '#d7e394', '#8cc77b', '#79bd3a', '#ee4b5c', '#bcd545',
  '#f58d96', '#ef5a2a', '#1b8ed8', '#ffac1c',
];
