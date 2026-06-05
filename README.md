# Badminton Court Reservation System

A full-stack reservation system with role-based access control, time-slot management, cashier module, and inventory tracking for badminton courts.

## ✨ Features
- **Role-based Access Control:** Secure routes and specific dashboards for Admin, Cashier, and Users.
- **Time-Slot Management:** Real-time checking and reservation of available courts.
- **Cashier & Inventory Module:** Dedicated POS system for cashiers to handle non-court shop orders and inventory tracking.
- **Payment Integration:** Integrated Midtrans payment gateway with webhook-based server-side validation and real-time order tracking.

## 🛠️ Tech Stack
- Next.js (App Router)
- TypeScript
- Prisma ORM
- PostgreSQL
- Tailwind CSS
- Midtrans Payment API

## 🚀 Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Setup `.env` file with your Database and Midtrans credentials.
4. Run Prisma migrations: `npx prisma db push`
5. Start development server: `npm run dev`

## 📝 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
