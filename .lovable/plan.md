# Improve product-faithful try-on

## What will change
- Strengthen the try-on instructions so the selected garment photo is the visual source of truth. The model will be told to preserve the product’s visible color, silhouette, neckline, straps or sleeves, length, pattern, trim, and construction, without redesigning or adding details.
- Pass the exact selected listing title and retailer into the prompt as identification context, while prioritizing the product image whenever text and image disagree.
- Expand the fitting-room selection summary to show the exact listing title, category, retailer, saved price when available, and a direct link to the retailer page. Uploaded and studio-capsule garments will be clearly distinguished from retailer listings.
- Add focused prompt tests and verify the fitting-room details in the preview.

## Technical notes
- Use the existing local wardrobe catalog and same-origin image-generation flow; do not add another service or expose credentials.
- Prices are the saved catalog values and may differ from a retailer’s current price. Generative try-on can improve fidelity but cannot guarantee a pixel-perfect reproduction.
