import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/lib/prisma.js";
import type { Category } from "../src/generated/prisma/enums.js";

/**
 * Seeds a demo account with realistic receipts so the app can be previewed with
 * real-looking data (home feed, history, analytics).
 *
 *   npm run db:seed
 *
 * Safe to run repeatedly: the demo user is upserted and its receipts are
 * regenerated each time.
 */

const DEMO_EMAIL = "demo@receiptflow.app";
const DEMO_PASSWORD = "Password123!";
const DEMO_NAME = "Demo User";
const CURRENCY = "USD";

// Weighted pool so the spending distribution looks like a real user's.
const CATEGORY_POOL: readonly Category[] = [
  "GROCERY",
  "GROCERY",
  "GROCERY",
  "RESTAURANT",
  "RESTAURANT",
  "RESTAURANT",
  "TRANSPORT",
  "TRANSPORT",
  "SHOPPING",
  "SHOPPING",
  "ENTERTAINMENT",
  "HEALTH",
  "UTILITY",
  "TRAVEL",
  "OTHER",
];

const MERCHANTS: Record<Category, readonly string[]> = {
  GROCERY: [
    "Whole Foods",
    "Trader Joe's",
    "Carrefour",
    "Marjane",
    "ALDI",
    "Costco",
  ],
  RESTAURANT: [
    "Starbucks",
    "Chipotle",
    "McDonald's",
    "Blue Bottle Coffee",
    "Pizza Hut",
    "Sushi Bar",
  ],
  TRANSPORT: ["Uber", "Lyft", "Shell", "BP", "Total Energies", "Metro Card"],
  ENTERTAINMENT: [
    "Netflix",
    "Spotify",
    "AMC Theatres",
    "Steam",
    "PlayStation Store",
  ],
  HEALTH: ["CVS Pharmacy", "Walgreens", "GNC", "City Pharmacy"],
  SHOPPING: ["Amazon", "Target", "Zara", "H&M", "Best Buy", "IKEA"],
  UTILITY: [
    "Electric Company",
    "Water Utility",
    "Fiber Internet",
    "Mobile Plan",
  ],
  TRAVEL: [
    "Delta Airlines",
    "Airbnb",
    "Booking.com",
    "Marriott",
    "Royal Air Maroc",
  ],
  OTHER: ["Gift Shop", "Bookstore", "Post Office"],
};

// [min, max] amount per category.
const AMOUNTS: Record<Category, readonly [number, number]> = {
  GROCERY: [12, 160],
  RESTAURANT: [6, 85],
  TRANSPORT: [3, 65],
  ENTERTAINMENT: [9, 45],
  HEALTH: [8, 140],
  SHOPPING: [10, 320],
  UTILITY: [35, 210],
  TRAVEL: [90, 950],
  OTHER: [5, 120],
};

// Deterministic RNG so repeated runs produce the same data.
function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261222);

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(rand() * items.length)];
  if (item === undefined) throw new Error("Cannot pick from an empty list");
  return item;
}

function amountFor(category: Category): number {
  const [min, max] = AMOUNTS[category];
  return Math.round((min + rand() * (max - min)) * 100) / 100;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

interface ReceiptSeed {
  userId: string;
  merchant: string;
  amount: number;
  receiptDate: Date;
  category: Category;
  currency: string;
}

function makeReceipt(
  userId: string,
  year: number,
  month: number,
  day: number,
): ReceiptSeed {
  const category = pick(CATEGORY_POOL);
  return {
    userId,
    merchant: pick(MERCHANTS[category]),
    amount: amountFor(category),
    receiptDate: new Date(Date.UTC(year, month, day)),
    category,
    currency: CURRENCY,
  };
}

async function main() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { name: DEMO_NAME, emailVerified: true },
    create: {
      id: randomUUID(),
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      emailVerified: true,
      image: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(DEMO_NAME)}`,
    },
  });

  // Credential account, so the demo user can sign in with a password.
  const existingAccount = await prisma.account.findFirst({
    where: { userId: user.id, providerId: "credential" },
  });
  if (existingAccount) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password: passwordHash },
    });
  } else {
    await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: passwordHash,
      },
    });
  }

  await prisma.userPreferences.upsert({
    where: { userId: user.id },
    update: { currency: CURRENCY },
    create: { userId: user.id, currency: CURRENCY },
  });

  await prisma.receipt.deleteMany({ where: { userId: user.id } });

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const today = now.getDate();

  const receipts: ReceiptSeed[] = [];

  // Spread receipts over the last 12 months so the analytics charts have data.
  for (let back = 0; back < 12; back++) {
    const firstOfMonth = new Date(
      Date.UTC(currentYear, currentMonth - back, 1),
    );
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const lastDay = back === 0 ? today : daysInMonth(year, month);

    if (back === 0) {
      // Guarantee recent activity so the home feed shows today / yesterday.
      for (const day of [today, today - 1, today - 1, today - 2, today - 3]) {
        if (day >= 1) receipts.push(makeReceipt(user.id, year, month, day));
      }
    }

    const count = back === 0 ? 26 : 5 + Math.floor(rand() * 9);
    for (let i = 0; i < count; i++) {
      const day = 1 + Math.floor(rand() * lastDay);
      receipts.push(makeReceipt(user.id, year, month, day));
    }
  }

  await prisma.receipt.createMany({ data: receipts });

  console.log(
    `Seeded ${receipts.length} receipts for ${DEMO_EMAIL} (password: ${DEMO_PASSWORD}).`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
