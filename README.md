# Women’s Clothing Store – Local File-Based Web App Documentation

This project documents a small women’s clothing store website that runs locally on a single machine without any external database.

The website:
- Sells mainly women’s clothing (like sarees), with optional Men and Kids sections.
- Uses only files and folders (like a local S3/Drive) for all data: products, orders, themes, filters, and settings.
- Has two roles: **Admin** (controls products, categories, filters, themes, and UI) and **User** (browses, likes, adds to cart, and checks out).

Key concepts:
- **File-based storage**: Everything lives under a single `store/` root folder (no SQL/NoSQL databases).
- **Products**: Each product has its own folder with a details file and images.
- **Categories & filters**: Simple config files control which categories (Women/Men/Kids) and filters (color, fabric, size, price, occasion, etc.) are visible.
- **Themes**: There are 5 predefined visual themes; the admin can switch between them instantly, and only one theme is active at a time.
- **User features**: Users can like products (wishlist), add them to a cart, adjust quantities, and proceed to checkout.
- **Checkout**: Supports PhonePe and Google Pay as mock payment methods, with a strict payment ID format (`1234567890@ABCDEF`) and file-based order records.

This repository will evolve from this documentation into an implementation of the local, file-based clothing store web application.