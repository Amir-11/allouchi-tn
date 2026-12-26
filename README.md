# 🐑 Allouchi TN — Smart Sheep Farm Management SaaS

<p align="center">
  <strong>Modern, bilingual (FR / AR) livestock management platform built for Tunisian agriculture.</strong><br/>
  Track the entire sheep lifecycle — from purchase and lineage to vaccines, pen capacity, feed budgets, and Aid El Idha profitability.
</p>

---

## 📸 Screenshots

<img width="1917" height="907" alt="Dashboard Overview" src="https://github.com/user-attachments/assets/662212dd-a6f0-4380-8a27-fe5e7d14afbf" />
<img width="1917" height="902" alt="Flock & Animal Profile" src="https://github.com/user-attachments/assets/3b51fe0e-ce63-4152-9bd5-3f7c43a89aa1" />
<img width="1917" height="917" alt="Spaces & Health Management" src="https://github.com/user-attachments/assets/8c22482d-2f7c-42f1-8b21-8b2c6ed60c41" />
<img width="1917" height="910" alt="Budgets & Analytics" src="https://github.com/user-attachments/assets/909d4496-f3ef-4822-838c-7e030ae24934" />

---

## ✨ Key Features

- **Bilingual AR / FR with Full RTL Support:** Instant toggle between French (`LTR`) and Arabic (`RTL`) with authentic Tunisian livestock terminology (*Barbarine / بربري*, *Queue Fine de l'Ouest / غربي*, *Noir de Thibar / أسود تيبار*, *Allouch / علوش*, *Orge / شعير*, *Foin / قرط*).
- **Individual Sheep Profiling & Digital Passport:** Track tag numbers, breed, origin (*Souk* vs. farm-born), sire/dam lineage, status, and purchase price (TND).
- **QR Codes & Printable A4 PDF Passports:** Generate unique QR codes per animal for fast mobile scanning and one-click printable A4 identity passports.
- **Weight & Growth Tracking:** Log periodic weights with automatic Average Daily Gain (ADG / GMQ) curves.
- **Reproduction & Breeding Seasons:** Manage mating seasons (*lutte*), automatic 150-day lambing countdowns, and lamb survival logs.
- **Health, Vaccines & Withdrawal Locks:** Single and batch vaccination/medication logs (*Fièvre aphteuse*, *Entérotoxémie*, *Clavelée*) with automatic meat withdrawal countdown badges (*Délai d'attente*).
- **Spaces, Barns & Density Management:** Monitor pens (*Parc*), barns (*Étable*), and quarantine zones with capacity progress bars and quick-move workflows.
- **Budgets, Feed & Profitability (TND):** Track expenses by category (Feed, Vet, Labor, Purchases, Sales), calculate automatic cost-per-head break-even prices, and simulate **Aid El Idha** profit margins.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage) & Drizzle ORM
- **Runtime / Package Manager:** Bun / npm
- **Testing:** Vitest

---

## 🚀 Local Development

```bash
# 1. Clone the repository
git clone [https://github.com/Amir-11/allouchi-tn.git](https://github.com/Amir-11/allouchi-tn.git)

# 2. Navigate into the project directory
cd allouchi-tn

# 3. Install dependencies
npm install
# or
bun install

# 4. Configure environment variables
cp .env.example .env

# 5. Start the development server
npm run dev
# or
bun run dev
