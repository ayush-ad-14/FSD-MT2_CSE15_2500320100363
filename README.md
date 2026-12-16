# E-Commerce Backend REST API (Node.js + Express + MongoDB)

## Setup & Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Update `.env` if you are using MongoDB Atlas (default uses local MongoDB at `mongodb://127.0.0.1:27017/ecommerce_mt2`).
3. Start the server:
   ```bash
   npm start
   ```

## API Endpoints

### Module 1: Products (`/api/products`)
- `POST /api/products` — Add a new product
- `GET /api/products` — Retrieve all products
- `GET /api/products/:id` — Retrieve product by ID
- `PUT /api/products/:id` — Update product details
- `DELETE /api/products/:id` — Delete a product

### Module 2: Shopping Cart (`/api/cart`)
- `POST /api/cart` — Add a product to cart
- `GET /api/cart/:userName` — Retrieve cart items of a user
- `PUT /api/cart/:id` — Update product quantity
- `DELETE /api/cart/:id` — Remove an item from cart

### Module 3: Orders (`/api/orders`)
- `POST /api/orders` — Place a new order (accepts explicit `products` array or automatically uses user's cart)
- `GET /api/orders` — Retrieve all orders
- `GET /api/orders/:id` — Retrieve order by ID
- `PUT /api/orders/:id/status` — Update order status (`Shipped` or `Delivered`)

## Testing with Postman
Import `postman_collection.json` directly into Postman to test all 13 endpoints.
