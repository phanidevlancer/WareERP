# ERP Design Guidelines: Modern Industrial Nexus

This document serves as the source of truth for the UI components and layout of the ERP platform. Adhering to these guidelines ensures a consistent, high-end "Corporate Modern" aesthetic across all dashboards and modules.

## 1. Brand & Style Philosophy
The design system adopts a **Corporate Modern** aesthetic tailored for high-stakes enterprise environments. It prioritizes clarity, systematic order, and rapid data ingestion while maintaining a sophisticated visual edge. The personality is authoritative yet accessible—moving away from the coldness of legacy ERPs toward the fluidity of modern SaaS.

## 2. Layout & Spacing
- **Fluid Grid**: Uses a 12-column layout for the main content area.
- **Sidebar**: Fixed at 260px wide. Must use a deep indigo vertical gradient (`from-[#0928bc] to-[#000d60]`) to create a strong structural anchor, isolating global navigation from the workspace.
- **Background/Canvas**: The main workspace background must be strictly `#F5F7FA` to act as a neutral canvas for white (`#FFFFFF`) component cards.
- **Baseline Grid**: A strict `4px` baseline grid governs all internal component spacing.
- **Gutter**: Use a `20px` gutter between cards.

## 3. Colors & Elevation
Hierarchy is established through low-contrast outlines and tonal layering rather than aggressive shadows.

- **Level 0 (Background)**: `#F5F7FA`
- **Level 1 (Cards/Containers)**: `#FFFFFF` with a `1px` solid border of `#E5E7EB` (`border-border`). **Do not use heavy drop shadows (`shadow-sm` or larger) for cards.**
- **Level 2 (Interactive)**: Floating elements (dropdowns, modals) use a subtle ambient shadow (`0px 4px 12px rgba(0,0,0,0.05)`).
- **Text Colors**: 
  - Primary Headers and Body: `#1a1b23` (On-Surface). Avoid 100% black.
  - Subdued Text/Labels: `#444655` (On-Surface-Variant).

## 4. Typography
The system utilizes **Inter** exclusively for exceptional legibility in data-heavy environments.
- **Tabular Figures**: Use the `.data-tabular` utility class (`font-variant-numeric: tabular-nums`) for all numeric data in tables and KPI cards so numbers align vertically.
- **Headers**: Kept tight and bold.
- **Label Caps**: Use the `.label-caps` utility class (11px, bold, 0.05em spacing, uppercase) for table column headers and category identification.

## 5. UI Components

### Shapes
- **Base Radius**: `10px` (`rounded-lg` in Tailwind configuration) for cards and main content blocks to soften the industrial feel.
- **Small Components**: `6px` radius (`rounded-[6px]`) for buttons and input fields.
- **Status Badges**: `100px` pill-shaped (`rounded-full`) to distinguish them from interactive buttons.

### Buttons & Inputs
- **Primary Buttons**: Solid `#3046D3` (`bg-primary`) with white text. Radius: `6px`.
- **Secondary Buttons**: Ghost style with `#E5E7EB` border and `#3046D3` text (`bg-transparent border border-border text-primary`). Radius: `6px`.
- **Inputs**: Height fixed at `36px` (`h-9`) or `40px`. Border-color transitions to `#3046D3` (`border-primary`) on focus with a 2px soft outer glow (`ring-2 ring-primary/20`).

### Data Tables
- **Padding**: Compact vertical padding (8px to 12px per row).
- **Dividers**: Thin horizontal dividers.
- **Zebra Striping**: **Not required**. Instead, use a subtle hover state (`#F9FAFB` or `hover:bg-muted`) to assist line tracking across wide screens.

### KPI Cards
- Standard `10px` radius and `1px` border.
- Must include a primary metric (H1), a trend indicator (Success or Danger small text), and a background-tinted icon in the top right for visual categorization.

### Status Badges
- Backgrounds use a light 10% opacity tint of the status color.
- **Borders**: Must include a 1px solid border matching the status color family (e.g. `border-blue-300`) to maintain high-contrast requirements.
- **Shape**: Fully pill-shaped (`rounded-full`).
