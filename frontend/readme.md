Build a production-grade Notification Control Dashboard using React (Vite), TypeScript, Tailwind CSS, and shadcn/ui.

---

## 🎯 Goal

Create a modern SaaS-style dashboard UI for managing notifications (email, SMS, push, DLQ) with real-time metrics and clean architecture.

---

## 🧱 Tech Stack

* React (Vite)
* TypeScript
* Tailwind CSS
* shadcn/ui
* React Query (@tanstack/react-query)
* Recharts (charts)
* Framer Motion (animations)
* WebSocket (real-time updates)

---

## 🎨 UI/UX Requirements

* Dark theme (#0B0F1A background)
* Modern SaaS UI (Stripe / Vercel inspired)
* Gradient KPI cards
* Smooth animations
* Clean spacing and typography
* Fully responsive

---

## 🧩 Layout Structure

### 1. Sidebar (collapsible)

* Dashboard
* Load Test
* Users & Preferences
* Dispatch & Trace
* Notifications
* Queue Config

---

### 2. Topbar

* Search input
* Environment dropdown
* WebSocket live status indicator (green/red dot)
* User avatar

---

### 3. Dashboard Content

#### 🔹 Row 1: KPI Cards

* Sent
* Pending
* Failed (DLQ)
* Accepted

Each card should include:

* Gradient background
* Animated counter
* Icon (Lucide)
* Small trend indicator

---

#### 🔹 Row 2: Charts

* Line Chart (notifications over time)
* Bar Chart (email vs sms vs push)

---

#### 🔹 Row 3: Queue Metrics Grid

Cards for:

* Email Queue
* SMS Queue
* Push Queue
* Dead Letter Queue

Each card must show:

* waiting
* active
* failed
* in-flight
* queued
* mini trend graph

---

#### 🔹 Row 4: Activity Feed

* Real-time logs via WebSocket
* Scrollable list
* Timestamp + status badges

---

## ⚡ Features

* Real-time updates (WebSocket)
* React Query for API state
* Loading skeletons
* Error handling UI
* Filter by time range (30s / 5m / 1h)
* Smooth animations (Framer Motion)

---

## 🧩 Folder Structure

src/
components/
ui/ (shadcn components)
dashboard/
KPIWidget.tsx
QueueCard.tsx
ChartCard.tsx
ActivityFeed.tsx
hooks/
useMetrics.ts
useWebSocket.ts
services/
api.ts
pages/
Dashboard.tsx
layout/
Sidebar.tsx
Topbar.tsx
App.tsx
main.tsx

---

## 🎨 Design Details

* Background: #0B0F1A
* Cards: dark gradient with subtle shadow
* Border radius: 12px–16px
* Use Lucide icons
* Hover effects + transitions

---

## 📡 Data

* Use mock JSON initially
* Structure code to easily replace with real APIs

---

## 🧠 Bonus Features

* Theme toggle (dark/light)
* WebSocket reconnect logic
* Reusable chart components

---

## 📦 Output Requirements

* Clean, modular, production-ready code
* No unnecessary boilerplate
* Reusable components
* Proper typing with TypeScript
* Maintainable folder structure

---

IMPORTANT:

* Follow best practices
* Avoid inline styles (use Tailwind)
* Keep components reusable
* Write clean and readable code
