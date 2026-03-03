# Pharmaceutical Supply Chain Optimization - Agentic AI Dashboard

## Design Guidelines

### Design References
- **Siemens Healthineers Dashboard**: Clean medical/pharma aesthetic
- **Palantir Foundry**: Data-heavy analytical dashboards
- **Style**: Dark Mode + Medical/Pharma + Data Analytics

### Color Palette
- Background: #0B0F1A (Deep Navy Black)
- Surface: #111827 (Dark Slate)
- Card: #1F2937 (Charcoal Blue)
- Primary Accent: #3B82F6 (Electric Blue)
- Secondary Accent: #10B981 (Emerald Green)
- Warning: #F59E0B (Amber)
- Critical: #EF4444 (Red)
- Info: #6366F1 (Indigo)
- Text Primary: #F9FAFB (Near White)
- Text Secondary: #9CA3AF (Cool Gray)
- Border: #374151 (Gray 700)

### Typography
- Font: Inter (clean, modern, highly readable)
- H1: 32px bold
- H2: 24px semibold
- H3: 18px semibold
- Body: 14px regular
- Caption: 12px regular

### Key Component Styles
- Cards: bg-gray-800/50 backdrop-blur, border border-gray-700/50, rounded-xl
- KPI Cards: Gradient left border accent color
- Buttons: Blue primary, rounded-lg, hover brightness
- Charts: Dark theme with blue/green/amber palette
- Tables: Striped dark rows, hover highlight
- Alerts: Left border color by severity
- Sidebar: Fixed dark sidebar with icon navigation

### Images to Generate
1. **hero-pharma-supply-chain.jpg** - Futuristic pharmaceutical warehouse with glowing blue logistics lines, dark atmosphere (photorealistic)
2. **ai-agent-network.jpg** - Abstract neural network visualization with connected nodes representing AI agents, dark blue theme (minimalist)
3. **pharma-delivery-truck.jpg** - Modern pharmaceutical delivery vehicle on highway at night with city lights (photorealistic)
4. **medicine-warehouse.jpg** - Organized pharmaceutical storage facility with shelves of medicine boxes, blue ambient lighting (photorealistic)

---

## Development Tasks

### Files to Create (8 files max)

1. **src/lib/data.ts** - All synthetic data generation, types, interfaces, mock API functions
   - 100K+ synthetic dataset logic
   - Medicine catalog, branch data, sales history
   - Forecast models (Prophet/LSTM/MA simulation)
   - Inventory levels with overstock/understock detection
   - Route optimization mock results
   - Alert generation
   - Agent workflow state

2. **src/components/Sidebar.tsx** - Navigation sidebar component
   - Icon-based navigation
   - Active state highlighting
   - Collapsible on mobile

3. **src/pages/Dashboard.tsx** - Dashboard Overview page
   - KPI cards (medicines, branches, alerts, efficiency)
   - Demand trend chart
   - Inventory health donut
   - Recent alerts feed
   - Agent workflow status

4. **src/pages/Forecast.tsx** - Demand Forecasting page
   - Model comparison chart (Prophet/LSTM/MA)
   - Confidence intervals
   - Metrics display (MAPE/RMSE/MAE)
   - Medicine/branch selectors

5. **src/pages/Inventory.tsx** - Inventory Management page
   - Inventory table with status indicators
   - Transfer recommendations
   - Stockout risk visualization
   - Branch comparison chart

6. **src/pages/RoutesPage.tsx** - Route Optimization page
   - Leaflet map with delivery routes
   - Vehicle assignments table
   - Distance/cost/carbon metrics
   - Route details

7. **src/pages/Alerts.tsx** - Alert Monitoring page
   - Alert feed with severity filtering
   - Alert trend chart
   - Mitigation recommendations
   - Alert statistics

8. **src/pages/Simulation.tsx** - AI Agent Workflow & Simulation
   - Agent pipeline visualization
   - Disruption simulation controls
   - Impact analysis
   - AI chatbot interface

### Integration
- Update App.tsx with routes
- Update index.html title
- Update index.css with dark theme