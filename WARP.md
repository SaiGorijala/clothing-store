# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Repository overview

- This repo currently contains only high-level documentation (`README.md`) for a future local, file-based womens clothing store web application.
- No application source code, package manifests, or tooling configuration (e.g. `package.json`, `pyproject.toml`, build scripts) exist yet.
- As the implementation is added, this file should be kept up to date with the actual stack, commands, and architecture.

## Commands and development workflows

This is now a Node.js + Express app rendered with EJS templates and a file-based `store/` data directory.

### Setup

- Install dependencies: `npm install`

### Running the app

- Start the dev server with auto-reload: `npm run dev`
- Start the app normally: `npm start`
- The app listens on `http://localhost:3000` by default.

### Tests

- Placeholder test command: `npm test` (currently runs Node’s built-in test runner; you can add real tests under a `tests/` folder).

### Filesystem data

- All data lives under `store/`:
  - `store/products/*/product.json` – product records.
  - `store/themes/themes.json` – the five themes and active theme ID.
  - `store/orders/*.json` – order records created at checkout.
  - `store/cart.json` – the single local cart.
  - `store/categories.json`, `store/filters.json` – category/filter configuration.

## Planned application architecture (from README)

The README describes the **intended design** of a local, file-based e-commerce web app. The key architectural ideas that future code should reflect are:

### 1. File-based data store

- All application data lives under a single root folder, conceptually `store/`.
- No SQL or NoSQL database is used; the filesystem is the primary data source.
- Data domains that should map cleanly to subfolders/files under `store/` include (based on the README):
  - **Products**: each product gets its own folder containing:
    - A product details file (metadata such as name, category, price, filters).
    - One or more product image files.
  - **Categories & filters**: simple configuration files that drive which top-level categories (Women/Men/Kids) and filters (color, fabric, size, price, occasion, etc.) are available and visible in the UI.
  - **Themes**: a small set (exactly five) of predefined visual themes, with a clear indication of which theme is currently active.
  - **Orders**: checkout flows should append or create order records as files under an orders-related subfolder (e.g. by date or by user), including basic payment metadata.

When implementing, prefer a small, well-defined abstraction layer for reading/writing this `store/` tree instead of scattering direct filesystem access throughout the codebase.

### 2. Roles and UI surfaces

The system is described as having two main roles:

- **Admin**
  - Manages products and their organization into categories (Women/Men/Kids).
  - Controls which filters are active and how they behave.
  - Manages themes (choosing one active theme from five predefined options).
  - Adjusts broader UI and store settings, all persisted through the file-based storage layer.

- **User**
  - Browses inventory via categories and filters.
  - Likes products (wishlist behavior).
  - Adds items to a cart, adjusts quantities, and proceeds through checkout.

In code, it will be useful to separate:
- Shared domain models (products, categories, filters, themes, orders).
- Admin-specific interfaces and operations (CRUD over file-backed data).
- User-facing storefront and cart/checkout flows.

### 3. Checkout and payment handling

- Checkout is designed to support **mock** payment methods: PhonePe and Google Pay.
- Payment IDs follow a strict format: `1234567890@ABCDEF`.
- Successful checkouts should create file-based order records capturing at least:
  - User details (as applicable),
  - Cart contents and quantities at the time of checkout,
  - Payment method and payment ID (validated against the expected format),
  - Timestamps and status.

Implementations should keep all payment ID validation and order creation logic centralized so future changes to formats or methods touch a single layer.

### 4. Themes and configurability

- There are exactly **five** predefined visual themes; theme data should be stored in files under the `store/` root.
- Only one theme can be active at a time; this should be represented clearly in the data model (e.g. a pointer/flag file or a designated active-theme record).
- Admin actions to switch themes should:
  - Update the active theme representation in the file store.
  - Trigger whatever mechanism the chosen stack uses to propagate the new theme to the UI (e.g. configuration reload, cache invalidation).

### 5. Evolution from docs to implementation

As this repository grows from documentation into a working application, prefer an architecture that mirrors the concepts in the README:
- A **file-backed data layer** that encapsulates all access to the `store/` tree.
- Clear **domain modules** for products, categories/filters, themes, orders, and users.
- A separation between **admin tooling** and the **customer storefront**, even if they share underlying components.

Once concrete technologies (framework, language, build tool, test framework) are chosen, extend this `WARP.md` with:
- Actual commands for dev server, build, lint, and tests.
- Any project-specific rules or constraints (e.g. how to structure new product types, how to extend filters, how to add a new theme).
